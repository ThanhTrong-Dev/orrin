// Chạy 1 lần trên database đang có (không xoá gì): thêm cột is_sample, đánh dấu 23 đơn mẫu.
// Database tạo mới bằng db:setup đã có sẵn cột này trong schema.sql.
import { pool } from "../src/config/db.js";

await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_sample BOOLEAN NOT NULL DEFAULT false");
const { rowCount } = await pool.query("UPDATE orders SET is_sample = true WHERE id BETWEEN 1026 AND 1048 AND NOT is_sample");
const { rows } = await pool.query("SELECT is_sample, count(*)::int AS n FROM orders GROUP BY is_sample ORDER BY is_sample");
console.log(`Đã đánh dấu ${rowCount} đơn mẫu.`, rows);
await pool.end();
