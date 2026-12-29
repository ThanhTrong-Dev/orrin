// Chống CSRF lớp thứ 2 (lớp 1: cookie sameSite=lax + chỉ nhận JSON): lệnh ghi (POST / PATCH / DELETE)
// gửi từ trình duyệt phải đến từ chính trang này. Trình duyệt luôn gửi header Origin với các lệnh này;
// công cụ không phải trình duyệt (curl, test) không gửi thì cho qua, vì chúng không mang cookie của khách.
import { HttpError } from "../utils/http-error.js";
import { DEV_ORIGINS } from "./dev-cors.js";

const READ_ONLY = new Set(["GET", "HEAD", "OPTIONS"]);

export function sameOrigin(req, res, next) {
  if (READ_ONLY.has(req.method)) return next();
  const origin = req.get("origin");
  const site = req.get("sec-fetch-site");
  const own = `${req.protocol}://${req.get("host")}`;
  const allowed = !origin
    ? site !== "cross-site" // không có Origin: chỉ chặn khi trình duyệt báo rõ là từ site khác
    : origin === own || (process.env.NODE_ENV !== "production" && DEV_ORIGINS.has(origin));
  if (allowed) return next();
  next(new HttpError(403, "FORBIDDEN_ORIGIN", "This request must come from the Orrin site."));
}
