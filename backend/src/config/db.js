// Kết nối PostgreSQL (Neon). Chuỗi kết nối nằm trong biến môi trường DATABASE_URL.
// Chỉ repository mới viết SQL; luôn dùng tham số $1, $2... không ghép chuỗi.
import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu DATABASE_URL. Chép backend/.env.example thành backend/.env rồi điền vào.");
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
});

// Neon tắt máy khi rảnh; lỗi ở kết nối đang chờ không được làm sập server
pool.on("error", (err) => console.error("Lỗi kết nối database:", err.message));

export const query = (text, params) => pool.query(text, params);

// Chạy fn(client) trong 1 transaction: lỗi ở bất kỳ bước nào thì huỷ hết, không lưu nửa chừng
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
