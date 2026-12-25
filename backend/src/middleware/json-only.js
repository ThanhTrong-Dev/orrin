// Lệnh ghi (POST / PATCH / PUT / DELETE) vào /api phải gửi Content-Type: application/json.
// Form HTML của trang lạ không gửi được kiểu này (trình duyệt sẽ hỏi CORS trước), nên chặn được
// việc trang lạ lén gửi lệnh thay người đang đăng nhập (CSRF), thêm một lớp ngoài cookie sameSite.
import { HttpError } from "../utils/http-error.js";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function jsonOnly(req, res, next) {
  if (READ_METHODS.has(req.method)) return next();
  const type = (req.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") {
    return next(new HttpError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request body as JSON (Content-Type: application/json)."));
  }
  next();
}
