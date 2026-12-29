// Cập nhật database đang chạy cho khớp database/schema.sql mà KHÔNG xoá dữ liệu (khác db:setup).
// Mỗi bước kiểm tra trước nên chạy lại bao nhiêu lần cũng được: npm run db:migrate
import { pool } from "../src/config/db.js";

const steps = [
  // 2026-12-26: đơn mẫu (23 đơn Figma) chỉ hiện ở chế độ xem thử
  ["orders.is_sample", "ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false"],
  ["đánh dấu 23 đơn mẫu", "UPDATE orders SET is_sample = true WHERE id BETWEEN 1026 AND 1048 AND created_at < '2026-12-18' AND NOT is_sample"],
  // 2026-12-26: form học thử lưu thật
  ["free_lesson_signups.tips", "ALTER TABLE free_lesson_signups ADD COLUMN IF NOT EXISTS tips BOOLEAN NOT NULL DEFAULT false"],
  ["email đăng ký viết thường", "UPDATE free_lesson_signups SET email = lower(email) WHERE email <> lower(email)"],
  ["email đăng ký không trùng", `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'free_lesson_signups_email_key') THEN
       ALTER TABLE free_lesson_signups ADD CONSTRAINT free_lesson_signups_email_key UNIQUE (email);
     END IF;
   END $$`],
  // 2026-12-29: ảnh Bismarck trùng mô tả với Foundation Set; chỉ đổi khi chủ shop chưa tự sửa
  ["mô tả ảnh Bismarck", "UPDATE products SET image_alt = 'Wide straight razor with a walnut handle and brass pins' WHERE slug = 'bismarck-razor' AND image_alt = 'Straight razor with a dark wooden handle'"],
];

try {
  for (const [label, sql] of steps) {
    const { rowCount } = await pool.query(sql);
    console.log(`✓ ${label}${rowCount ? ` (${rowCount} dòng)` : ""}`);
  }
} finally {
  await pool.end();
}
