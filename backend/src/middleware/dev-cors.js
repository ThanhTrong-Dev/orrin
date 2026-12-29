// Khi làm ở máy, cho trang mở bằng Live Server (cổng 5500) gọi API ở cổng 3000, kèm cookie đăng nhập.
// Front-end gọi đúng tên máy đang mở (127.0.0.1 → 127.0.0.1:3000) nên trình duyệt coi là cùng site
// và gửi cookie sameSite=lax. Tắt hẳn khi NODE_ENV=production (trên Render web và API chung địa chỉ).
export const DEV_ORIGINS = new Set(["http://127.0.0.1:5500", "http://localhost:5500"]);

export function devCors(req, res, next) {
  const origin = req.get("origin");
  if (process.env.NODE_ENV === "production" || !DEV_ORIGINS.has(origin)) return next();
  res.set("Access-Control-Allow-Origin", origin);
  res.set("Access-Control-Allow-Credentials", "true");
  res.vary("Origin");
  // Trình duyệt hỏi trước (preflight) khi gửi JSON bằng POST
  if (req.method === "OPTIONS") {
    res.set("Access-Control-Allow-Methods", "GET, HEAD, POST, PATCH, DELETE");
    res.set("Access-Control-Allow-Headers", "Content-Type");
    res.set("Access-Control-Max-Age", "600");
    return res.status(204).end();
  }
  next();
}
