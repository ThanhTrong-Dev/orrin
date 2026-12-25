<<<<<<< Updated upstream
// Chạy 1 lần trên database đang có (không xoá gì): thêm cột is_sample, đánh dấu 23 đơn mẫu.
// Database tạo mới bằng db:setup đã có sẵn cột này trong schema.sql.
import { pool } from "../src/config/db.js";

await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false");
const { rowCount } = await pool.query("UPDATE orders SET is_sample = true WHERE id BETWEEN 1026 AND 1048 AND NOT is_sample");
const { rows } = await pool.query("SELECT is_sample, count(*)::int AS n FROM orders GROUP BY is_sample ORDER BY is_sample");
console.log(`Đã đánh dấu ${rowCount} đơn mẫu.`, rows);
await pool.end();
=======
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
];

try {
  for (const [label, sql] of steps) {
    const { rowCount } = await pool.query(sql);
    console.log(`✓ ${label}${rowCount ? ` (${rowCount} dòng)` : ""}`);
  }
} finally {
  await pool.end();
}
>>>>>>> Stashed changes
