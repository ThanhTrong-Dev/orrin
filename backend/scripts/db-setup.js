// Tạo lại toàn bộ bảng rồi nạp dữ liệu mẫu: npm run db:setup
// CẢNH BÁO: xoá sạch dữ liệu hiện có. Chỉ dùng khi database còn là dữ liệu mẫu.
import { readFile } from "node:fs/promises";
import { pool } from "../src/config/db.js";

const read = (name) => readFile(new URL(`../../database/${name}`, import.meta.url), "utf8");

try {
  await pool.query(await read("schema.sql"));
  console.log("✓ Đã tạo bảng (schema.sql)");
  await pool.query(await read("seed.sql"));
  console.log("✓ Đã nạp dữ liệu mẫu (seed.sql)");
  const { rows } = await pool.query(`
    SELECT (SELECT count(*) FROM products) AS products, (SELECT count(*) FROM lessons) AS lessons,
           (SELECT count(*) FROM orders) AS orders, (SELECT count(*) FROM order_items) AS items`);
  console.log("  ", rows[0]);
} catch (err) {
  console.error("✗ Lỗi:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
