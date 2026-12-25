// Tạo (hoặc đổi mật khẩu) tài khoản chủ shop: npm run db:admin
// Đọc ADMIN_EMAIL và ADMIN_PASSWORD trong backend/.env. Mật khẩu chỉ lưu dạng đã băm (bcrypt).
// Chạy xong nên xoá ADMIN_PASSWORD khỏi .env.
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("✗ ADMIN_EMAIL trong .env chưa đúng dạng email.");
  process.exit(1);
}
if (password.length < 12) {
  console.error("✗ ADMIN_PASSWORD phải dài ít nhất 12 ký tự.");
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, 'Store owner', 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'
     RETURNING (xmax = 0) AS created`,
    [email, hash],
  );
  console.log(rows[0].created ? `✓ Đã tạo tài khoản chủ shop ${email}` : `✓ Đã đổi mật khẩu cho ${email}`);
  console.log("  Giờ có thể xoá dòng ADMIN_PASSWORD trong .env.");
} catch (err) {
  console.error("✗ Lỗi:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
