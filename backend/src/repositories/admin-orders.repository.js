// SQL cho đơn hàng ở trang admin. Món trong đơn dùng tên + giá lúc mua (order_items),
// nên đổi giá sản phẩm sau này không làm đổi đơn cũ.
import { query } from "../config/db.js";

// Mọi đơn, mới nhất trước, kèm món (slug / ảnh / loại lấy từ sản phẩm hiện tại)
export async function listOrders() {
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
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC`);
  return rows;
}

export async function findOrderStatus(id) {
  const { rows } = await query("SELECT id, status FROM orders WHERE id = $1", [id]);
  return rows[0] ?? null;
}

// Ghi: chỉ gọi với client trong ownerTransaction. Điều kiện status cũ chặn 2 người đổi cùng lúc
export async function updateOrderStatus(client, id, from, to) {
  const { rowCount } = await client.query("UPDATE orders SET status = $3 WHERE id = $1 AND status = $2", [id, from, to]);
  return rowCount === 1;
}

// Doanh thu các tháng trước (biểu đồ Overview). Ngày đổi sang chữ ngay trong SQL để khỏi lệch múi giờ
export async function listMonthlySales() {
  const { rows } = await query(`
    SELECT to_char(month, 'Mon') AS label, to_char(month, 'FMMonth YYYY') AS name,
           kits_cents, tools_cents, orders, signups
    FROM monthly_sales ORDER BY month`);
  return rows;
}
