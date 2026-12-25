// SQL cho sản phẩm. Chỉ trả sản phẩm đang bán (is_active).
import { query } from "../config/db.js";

const ORDER_BY = {
  popular: "position",
  price_asc: "price_cents, position",
  price_desc: "price_cents DESC, position",
};

// Cột trả ra ngoài (không có created_at / is_active)
export const COLUMNS = `p.id, p.slug, p.name, p.category, p.price_cents, p.stock, p.note, p.pill,
  p.description, p.image_url, p.image_alt, p.details, p.position,
  COALESCE((SELECT array_agg(l.number ORDER BY l.number) FROM product_lessons pl
            JOIN lessons l ON l.id = pl.lesson_id WHERE pl.product_id = p.id), '{}') AS lesson_numbers`;

export async function listProducts({ category, sort, page, limit }) {
  // ORDER_BY chỉ lấy từ danh sách cố định ở trên (đã qua zod), không ghép chuỗi người dùng gửi
  const where = "p.is_active AND ($1::text IS NULL OR p.category = $1)";
  const params = [category ?? null];
  const [{ rows: items }, { rows: [{ total }] }] = await Promise.all([
    query(`SELECT ${COLUMNS} FROM products p WHERE ${where} ORDER BY ${ORDER_BY[sort]} LIMIT $2 OFFSET $3`,
      [...params, limit, (page - 1) * limit]),
    query(`SELECT count(*)::int AS total FROM products p WHERE ${where}`, params),
  ]);
  return { items, total };
}

export async function findProductBySlug(slug) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM products p WHERE p.is_active AND p.slug = $1`, [slug]);
  return rows[0] ?? null;
}
