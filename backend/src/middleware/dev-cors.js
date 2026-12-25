// Khi làm ở máy, cho trang mở bằng Live Server (cổng 5500) gọi API ở cổng 3000.
// Chỉ cho đọc (GET, HEAD) và chỉ khi không chạy production. Trên Render, web và API chung địa chỉ nên không cần.
const DEV_ORIGINS = new Set(["http://127.0.0.1:5500", "http://localhost:5500"]);

export function devCors(req, res, next) {
  const origin = req.get("origin");
  if (process.env.NODE_ENV !== "production" && DEV_ORIGINS.has(origin) && (req.method === "GET" || req.method === "HEAD")) {
    res.set("Access-Control-Allow-Origin", origin);
    res.vary("Origin");
  }
  next();
}
