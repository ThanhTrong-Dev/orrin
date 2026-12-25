// SQL cho khách đặt hàng và đăng ký học thử
import { query } from "../config/db.js";

// Món đang bán theo slug (bỏ món đã ẩn)
export async function findActiveBySlugs(slugs) {
  const { rows } = await query(
    "SELECT id, slug, name, category, price_cents, stock, details FROM products WHERE slug = ANY($1) AND is_active",
    [slugs]);
  return rows;
}

export async function findDiscount(code) {
  const { rows } = await query("SELECT code, percent FROM discount_codes WHERE code = $1 AND is_active", [code]);
  return rows[0] ?? null;
}

// Ghi đơn trong 1 transaction (client từ withTransaction): trừ kho có điều kiện trước,
// thiếu hàng (2 người mua cùng lúc món cuối) thì trả tên món, transaction bị huỷ ở controller
export async function insertOrder(client, order, lines) {
  // Khoá các dòng sản phẩm theo cùng 1 thứ tự (id tăng dần): 2 đơn cùng món, khác thứ tự trong giỏ
  // không khoá chéo nhau (deadlock)
  for (const line of [...lines].sort((a, b) => a.productId - b.productId)) {
    const { rowCount } = await client.query(
      "UPDATE products SET stock = stock - $2, updated_at = now() WHERE id = $1 AND is_active AND stock >= $2",
      [line.productId, line.totalQty]);
    if (rowCount !== 1) return { soldOut: line.name };
  }
  const { rows: [row] } = await client.query(`
    INSERT INTO orders (customer_name, email, phone, address_line, city, zip, country,
                        subtotal_cents, discount_cents, shipping_cents, total_cents, discount_code)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING id, created_at`,
  [order.name, order.email, order.phone, order.address, order.city, order.zip, order.country,
    order.subtotalCents, order.discountCents, order.shippingCents, order.totalCents, order.discountCode]);
  for (const item of order.items) {
    await client.query(
      "INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, qty, color) VALUES ($1, $2, $3, $4, $5, $6)",
      [row.id, item.productId, item.name, item.unitPriceCents, item.qty, item.color]);
  }
  return { id: row.id, createdAt: row.created_at };
}

// Đăng ký học thử: email đã có thì chỉ cập nhật tên / đồng ý nhận tin (không tạo dòng trùng)
export async function upsertSignup({ name, email, tips }) {
  const { rows } = await query(`
    INSERT INTO free_lesson_signups (name, email, tips) VALUES ($1, $2, $3)
    ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, tips = free_lesson_signups.tips OR EXCLUDED.tips
    RETURNING (xmax = 0) AS created`, [name, email, tips]);
  return rows[0].created;
}
