// Tạo app Express: phục vụ trang web trong ../frontend và API dưới /api
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import { healthRouter } from "./routes/health.routes.js";
import { catalogRouter } from "./routes/catalog.routes.js";
import { devCors } from "./middleware/dev-cors.js";
import { apiNotFound, errorHandler } from "./middleware/error-handler.js";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend");

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

  // Header bảo mật. Web chỉ tải file của chính nó, nên CSP mặc định của helmet là đủ;
  // riêng nút "Email customer" cần mailto:, không bị CSP chặn.
  app.use(helmet());

  // API (dữ liệu thay đổi theo database nên trình duyệt không được giữ bản cũ).
  // Đặt trước express.json để cả lỗi JSON hỏng cũng có header này.
  app.use("/api", devCors, (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/health", healthRouter);
  app.use("/api", catalogRouter);
  app.use("/api", apiNotFound);

  // Trang web tĩnh (giống Live Server). Trang không có thì trả 404 dạng chữ.
  app.use(express.static(FRONTEND, { extensions: ["html"] }));
  app.use((req, res) => res.status(404).type("text").send("Page not found."));

  app.use(errorHandler);
  return app;
}
