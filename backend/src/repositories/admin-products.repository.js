// SQL cho trang admin: đọc để kiểm tra luật, và ghi (chỉ qua client của ownerTransaction).
import { query } from "../config/db.js";
import { COLUMNS } from "./products.repository.js";

// Mọi sản phẩm, kể cả đã ẩn (đơn hàng cũ vẫn cần tên / giá của món đã xoá)
export async function listAllProducts() {
  const { rows } = await query(`SELECT ${COLUMNS}, p.is_active FROM products p ORDER BY p.position`);
  return rows;
}

// Sản phẩm đang bán theo slug (để sửa / xoá)
export async function findActiveProduct(slug) {
  const { rows } = await query("SELECT id, slug, name, pill FROM products WHERE slug = $1 AND is_active", [slug]);
  return rows[0] ?? null;
}

// Có sản phẩm đang bán nào khác dùng tên này không (không phân biệt hoa thường)
export async function nameTaken(name, exceptSlug = null) {
  const { rows } = await query(
    "SELECT 1 FROM products WHERE is_active AND lower(name) = lower($1) AND slug IS DISTINCT FROM $2 LIMIT 1",
    [name, exceptSlug],
  );
  return rows.length > 0;
}

// Slug chưa ai dùng (kể cả sản phẩm đã ẩn, vì slug là duy nhất trong bảng): base, base-2, base-3...
export async function freeSlug(base) {
  const { rows } = await query("SELECT slug FROM products WHERE slug = $1 OR slug ~ ('^' || $1 || '-[0-9]+$')", [base]);
  const used = new Set(rows.map((r) => r.slug));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

// --- Ghi: chỉ gọi với client trong ownerTransaction ---

export async function insertUpload(client, { mime, width, height, buffer }) {
  const { rows } = await client.query(
    "INSERT INTO uploads (mime, width, height, bytes, data) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [mime, width, height, buffer.length, buffer],
  );
  return rows[0].id;
}

export async function insertProduct(client, p) {
  await client.query(
    `INSERT INTO products (slug, name, category, price_cents, stock, note, pill, description, image_url, image_alt, position)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, (SELECT COALESCE(max(position), 0) + 1 FROM products))`,
    [p.slug, p.name, p.category, p.priceCents, p.stock, p.note, p.pill, p.description, p.imageUrl, p.name],
  );
}

// imageUrl null = giữ ảnh cũ. Thay ảnh thì xoá ảnh tải lên cũ (ảnh gốc của shop là file, không đụng)
export async function updateProduct(client, slug, p) {
  const { rows: [old] } = await client.query("SELECT image_url FROM products WHERE slug = $1 AND is_active FOR UPDATE", [slug]);
  await client.query(
    `UPDATE products SET name = $2, category = $3, price_cents = $4, stock = $5, note = $6, pill = $7, description = $8,
       image_url = COALESCE($9, image_url), image_alt = CASE WHEN $9::text IS NULL THEN image_alt ELSE $2 END,
       updated_at = now()
     WHERE slug = $1 AND is_active`,
    [slug, p.name, p.category, p.priceCents, p.stock, p.note, p.pill, p.description, p.imageUrl],
  );
  const oldUpload = /^api\/images\/(\d+)$/.exec(old?.image_url ?? "")?.[1];
  if (p.imageUrl && oldUpload) await client.query("DELETE FROM uploads WHERE id = $1", [oldUpload]);
}

// "Xoá" = ẩn khỏi cửa hàng; đơn hàng cũ vẫn trỏ được tới sản phẩm
export async function hideProduct(client, slug) {
  await client.query("UPDATE products SET is_active = false, updated_at = now() WHERE slug = $1 AND is_active", [slug]);
}

// Ảnh đã tải lên (route công khai /api/images/:id)
export async function findUpload(id) {
  const { rows } = await query("SELECT mime, data FROM uploads WHERE id = $1", [id]);
  return rows[0] ?? null;
}
