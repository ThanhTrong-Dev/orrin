// Xử lý lỗi chung: mọi lỗi đều trả { error: { code, message, fields? } }
import { HttpError } from "../utils/http-error.js";

// Đường /api/... không tồn tại
export function apiNotFound(req, res, next) {
  next(new HttpError(404, "NOT_FOUND", "This API route does not exist."));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Lỗi khi đọc body (express.json): JSON hỏng, quá lớn, kiểu nội dung lạ...
  if (err.type === "entity.parse.failed") {
    err = new HttpError(400, "BAD_JSON", "Request body is not valid JSON.");
  } else if (err.type === "entity.too.large") {
    err = new HttpError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  } else if (!(err instanceof HttpError) && err.expose && err.status >= 400 && err.status < 500) {
    err = new HttpError(err.status, "BAD_REQUEST", err.message);
  }
  if (err instanceof HttpError) {
    const body = { code: err.code, message: err.message };
    if (err.fields) body.fields = err.fields;
    if (err.extra) Object.assign(body, err.extra);
    return res.status(err.status).json({ error: body });
  }
  // Lỗi không lường trước: ghi log ở server, không lộ chi tiết ra ngoài
  console.error(err);
  res.status(500).json({ error: { code: "SERVER_ERROR", message: "Something went wrong. Please try again." } });
}
