// Dòng sản phẩm trong database → JSON trả ra API (tiền: cent, tên trường: camelCase).
// API công khai và API admin dùng chung.
export function toProduct(row) {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    priceCents: row.price_cents,
    stock: row.stock,
    note: row.note,
    pill: row.pill,
    description: row.description,
    image: { url: row.image_url, alt: row.image_alt },
    details: row.details,
    lessons: row.lesson_numbers,
  };
}
