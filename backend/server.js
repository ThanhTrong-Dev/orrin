// Khởi động server: npm run dev (tự chạy lại khi sửa code) hoặc npm start
import { createApp } from "./src/app.js";
import { pool } from "./src/config/db.js";

const PORT = Number(process.env.PORT) || 3000;
const server = createApp().listen(PORT, () => {
  console.log(`Orrin chạy ở http://localhost:${PORT}`);
});

// Tắt gọn gàng (Render gửi SIGTERM khi deploy bản mới)
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
  });
}
