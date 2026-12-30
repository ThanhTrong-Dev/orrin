// Tạo app Express: phục vụ trang web trong ../frontend và API dưới /api
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { securityHeaders } from "./config/security.js";
import { healthRouter } from "./routes/health.routes.js";
import { catalogRouter } from "./routes/catalog.routes.js";
import { ordersRouter } from "./routes/orders.routes.js";
import { seoRouter } from "./routes/seo.routes.js";
import { shareMeta } from "./middleware/share-meta.js";
import { webpImages } from "./middleware/webp.js";
import { authRouter } from "./routes/auth.routes.js";
import { adminRouter, imagesRouter } from "./routes/admin.routes.js";
import { sessionMiddleware } from "./config/session.js";
import { jsonOnly } from "./middleware/json-only.js";
import { devCors } from "./middleware/dev-cors.js";
import { sameOrigin } from "./middleware/same-origin.js";
import { apiNotFound, errorHandler } from "./middleware/error-handler.js";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend");

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Render đứng sau 1 lớp proxy: tin địa chỉ IP / https nó báo (cần cho cookie secure và giới hạn theo IP)
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

  // Header bảo mật (CSP...): config/security.js
  app.use(securityHeaders());

  // API (dữ liệu thay đổi theo database nên trình duyệt không được giữ bản cũ).
  // Đặt trước express.json để cả lỗi JSON hỏng cũng có header này.
  app.use("/api", devCors, (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", sameOrigin); // lệnh ghi phải đến từ chính trang web (middleware/same-origin.js)
  app.use("/api", jsonOnly);
  // Admin gửi kèm ảnh (base64, tối đa 2 MB file) nên cho body lớn hơn; chỗ khác giữ 100KB
  app.use("/api/admin", express.json({ limit: "3mb" }));
  app.use("/api", express.json({ limit: "100kb" }));
  app.use("/api/health", healthRouter);
  app.use("/api/images", imagesRouter);
  app.use("/api", catalogRouter);
  app.use("/api", ordersRouter);
  // Phiên đăng nhập chỉ cần cho tài khoản và admin, không cho file tĩnh
  app.use("/api/auth", sessionMiddleware, authRouter);
  app.use("/api/admin", sessionMiddleware, adminRouter);
  app.use("/api", apiNotFound);

  // robots.txt, sitemap.xml; trang có thẻ chia sẻ thì thêm tên miền vào og:image
  app.use(seoRouter);
  app.use(shareMeta(FRONTEND));
  // Ảnh .jpg / .png: trình duyệt nhận được WebP thì gửi bản .webp nhẹ hơn
  app.use(webpImages(FRONTEND));
  // Trang web tĩnh (giống Live Server). Trang không có thì trả 404 dạng chữ.
  app.use(express.static(FRONTEND, { extensions: ["html"] }));
  // Trang không có: trang 404 có giao diện (file khác như ảnh / css thì trả chữ ngắn)
  app.use((req, res) => {
    const ext = path.extname(req.path);
    if (req.method === "GET" && req.accepts("html") && (!ext || ext === ".html")) {
      return res.status(404).sendFile(path.join(FRONTEND, "404.html"));
    }
    res.status(404).type("text").send("Page not found.");
  });

  app.use(errorHandler);
  return app;
}
