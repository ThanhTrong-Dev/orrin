// SQL cho khoá học: khoá → chương → bài
import { query } from "../config/db.js";

export async function findCourseBySlug(slug) {
  const { rows: [course] } = await query("SELECT id, slug, title FROM courses WHERE slug = $1", [slug]);
  if (!course) return null;
  const [{ rows: modules }, { rows: lessons }] = await Promise.all([
    query("SELECT id, position, name FROM course_modules WHERE course_id = $1 ORDER BY position", [course.id]),
    query(`SELECT module_id, number, title, heading, minutes, image_url, summary, takeaways, tools, video_url, is_free
           FROM lessons WHERE course_id = $1 ORDER BY number`, [course.id]),
  ]);
  return { course, modules, lessons };
}
