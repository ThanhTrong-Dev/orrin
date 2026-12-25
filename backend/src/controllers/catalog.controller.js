// Nhận request đã kiểm tra, gọi repository, trả JSON (tiền: cent, tên trường: camelCase)
import { listProducts, findProductBySlug } from "../repositories/products.repository.js";
import { findCourseBySlug } from "../repositories/courses.repository.js";
import { notFound } from "../utils/http-error.js";

function toProduct(row) {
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

export async function getProductList(req, res) {
  const { page, limit } = req.valid.query;
  const { items, total } = await listProducts(req.valid.query);
  res.json({ items: items.map(toProduct), page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getProduct(req, res) {
  const row = await findProductBySlug(req.valid.params.slug);
  if (!row) throw notFound("This product does not exist.");
  res.json(toProduct(row));
}

export async function getCourse(req, res) {
  const found = await findCourseBySlug(req.valid.params.slug);
  if (!found) throw notFound("This course does not exist.");
  const { course, modules, lessons } = found;
  res.json({
    slug: course.slug,
    title: course.title,
    modules: modules.map((m) => ({
      name: m.name,
      lessons: lessons.filter((l) => l.module_id === m.id).map((l) => ({
        number: l.number,
        title: l.title,
        heading: l.heading,
        minutes: l.minutes,
        image: l.image_url,
        summary: l.summary,
        takeaways: l.takeaways,
        tools: l.tools,
        isFree: l.is_free,
        // Video chỉ trả cho bài miễn phí; bài khác cần quyền học (giai đoạn sau)
        videoUrl: l.is_free ? l.video_url : null,
      })),
    })),
  });
}
