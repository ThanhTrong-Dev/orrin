// SQL cho đơn hàng ở trang admin. Món trong đơn dùng tên + giá lúc mua (order_items),
// nên đổi giá sản phẩm sau này không làm đổi đơn cũ.
import { query } from "../config/db.js";

// Múi giờ của shop: "tháng này", biểu đồ theo tháng đều cắt ngày theo giờ này (không theo giờ UTC của database)
const SHOP_TZ = "Asia/Ho_Chi_Minh";

// Tháng mẫu: đơn mẫu (Figma) đều ở tháng 12/2026, xem thử luôn coi đó là "tháng này"
const SAMPLE_MONTH = "2026-12-01";

// "Tháng này" theo loại đơn: đơn thật lấy tháng hiện tại, đơn mẫu cố định 12/2026.
// m = ngày 1 lúc 0 giờ theo giờ shop (dạng giờ địa phương); start / end = mốc thời gian thật để lọc đơn
export async function currentPeriod(sample) {
  const { rows } = await query(`
    SELECT to_char(m, 'Mon') AS label, to_char(m, 'FMMonth') AS month, to_char(m, 'FMMonth YYYY') AS name,
           m AT TIME ZONE $3 AS start, (m + interval '1 month') AT TIME ZONE $3 AS end
    FROM (SELECT CASE WHEN $1 THEN $2::timestamp ELSE date_trunc('month', now() AT TIME ZONE $3) END AS m) t`,
  [sample, SAMPLE_MONTH, SHOP_TZ]);
  return rows[0];
}

// Đơn mẫu hoặc đơn thật (không bao giờ trộn), mới nhất trước, kèm món (slug / ảnh / loại lấy từ sản phẩm hiện tại)
export async function listOrders(sample) {
  const { rows } = await query(`
    SELECT o.id, o.status, o.customer_name, o.email, o.phone, o.address_line, o.city, o.region, o.zip, o.country,
           o.subtotal_cents, o.discount_cents, o.shipping_cents, o.total_cents, o.discount_code, o.created_at,
           COALESCE(json_agg(json_build_object(
             'slug', p.slug, 'category', p.category, 'imageUrl', p.image_url,
             'name', i.product_name, 'unitPriceCents', i.unit_price_cents, 'qty', i.qty, 'color', i.color
           ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
    FROM orders o
    LEFT JOIN order_items i ON i.order_id = o.id
    LEFT JOIN products p ON p.id = i.product_id
    WHERE o.is_sample = $1
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC`, [sample]);
  return rows;
}

// Chỉ tìm trong đúng loại đơn: chủ shop không đổi được đơn mẫu, xem thử không thấy đơn thật
export async function findOrderStatus(id, sample) {
  const { rows } = await query("SELECT id, status FROM orders WHERE id = $1 AND is_sample = $2", [id, sample]);
  return rows[0] ?? null;
}

// Ghi: chỉ gọi với client trong ownerTransaction. Điều kiện status cũ chặn 2 người đổi cùng lúc
export async function updateOrderStatus(client, id, from, to) {
  const { rowCount } = await client.query("UPDATE orders SET status = $3 WHERE id = $1 AND status = $2", [id, from, to]);
  if (rowCount !== 1) return false;
  // Huỷ đơn: trả số lượng đã đặt về kho (món đã ẩn cũng trả, để lỡ hiện lại thì kho vẫn đúng)
  if (to === "cancelled") {
    await client.query(`
      UPDATE products p SET stock = LEAST(p.stock + s.qty, 9999), updated_at = now()
      FROM (SELECT product_id, sum(qty)::int AS qty FROM order_items WHERE order_id = $1 GROUP BY product_id) s
      WHERE p.id = s.product_id`, [id]);
  }
  return true;
}

// Đơn mẫu: doanh thu 5 tháng trước tháng mẫu (biểu đồ Overview). Ngày đổi sang chữ ngay trong SQL để khỏi lệch múi giờ
export async function listMonthlySales() {
  const { rows } = await query(`
    SELECT to_char(month, 'Mon') AS label, to_char(month, 'FMMonth YYYY') AS name,
           kits_cents, tools_cents, orders, signups
    FROM monthly_sales ORDER BY month`);
  return rows;
}

// Đơn thật: 5 tháng trước tháng hiện tại (theo giờ shop), tháng không có đơn = 0.
// Giống trang Overview: số đơn tính cả đơn huỷ, doanh thu bỏ đơn huỷ
// Phần tiền khách thật sự trả cho mỗi món: mã giảm giá chia đều theo tỉ lệ giá các món trong đơn
const PAID_SHARE = "(o.subtotal_cents - o.discount_cents)::numeric / NULLIF(o.subtotal_cents, 0)";

export async function listRealMonthlySales() {
  const { rows } = await query(`
    WITH months AS (
      SELECT generate_series(date_trunc('month', now() AT TIME ZONE $1) - interval '5 months',
                             date_trunc('month', now() AT TIME ZONE $1) - interval '1 month', interval '1 month') AS month
    )
    SELECT to_char(m.month, 'Mon') AS label, to_char(m.month, 'FMMonth YYYY') AS name,
           COALESCE(round(sum(i.unit_price_cents * i.qty * ${PAID_SHARE}) FILTER (WHERE p.category = 'sets' AND o.status <> 'cancelled')), 0)::int AS kits_cents,
           COALESCE(round(sum(i.unit_price_cents * i.qty * ${PAID_SHARE}) FILTER (WHERE p.category <> 'sets' AND o.status <> 'cancelled')), 0)::int AS tools_cents,
           count(DISTINCT o.id)::int AS orders,
           (SELECT count(*)::int FROM free_lesson_signups f
             WHERE date_trunc('month', f.created_at AT TIME ZONE $1) = m.month) AS signups
    FROM months m
    LEFT JOIN orders o ON date_trunc('month', o.created_at AT TIME ZONE $1) = m.month AND NOT o.is_sample
    LEFT JOIN order_items i ON i.order_id = o.id
    LEFT JOIN products p ON p.id = i.product_id
    GROUP BY m.month
    ORDER BY m.month`, [SHOP_TZ]);
  return rows;
}

// Lượt đăng ký học thử thật trong tháng hiện tại (theo giờ shop)
export async function countSignupsThisMonth() {
  const { rows } = await query(
    "SELECT count(*)::int AS n FROM free_lesson_signups WHERE created_at >= date_trunc('month', now() AT TIME ZONE $1) AT TIME ZONE $1",
    [SHOP_TZ]);
  return rows[0].n;
}
