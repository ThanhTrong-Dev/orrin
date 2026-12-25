// Phiên đăng nhập: cookie "orrin.sid" (httpOnly, JS không đọc được), dữ liệu phiên lưu ở bảng session.
// Nội dung phiên (server quyết, front-end không tự khai được):
//   mode   : "owner" (chủ shop đăng nhập thật) | "preview-owner" | "preview-student" (nút xem thử)
//   userId : chỉ có khi mode = "owner"
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db.js";

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error("Thiếu SESSION_SECRET (ít nhất 32 ký tự) trong backend/.env.");
}

const PgStore = connectPgSimple(session);
const isProduction = process.env.NODE_ENV === "production";

export const SESSION_COOKIE = "orrin.sid";
// Chủ shop đăng nhập thật: nhớ 30 ngày (còn dùng thì tự gia hạn). Phiên xem thử: 8 giờ
export const OWNER_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const PREVIEW_MAX_AGE = 8 * 60 * 60 * 1000;
export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",       // trang lạ gửi form / fetch sang thì trình duyệt không kèm cookie
  secure: isProduction,  // Render chạy https; ở máy là http nên tắt
  path: "/",
};

export const sessionMiddleware = session({
  name: SESSION_COOKIE,
  secret: process.env.SESSION_SECRET,
  store: new PgStore({ pool, tableName: "session", pruneSessionInterval: 15 * 60 }),
  resave: false,
  saveUninitialized: false,         // chưa đăng nhập thì không tạo phiên, không gửi cookie
  rolling: true,                    // còn dùng thì gia hạn
  cookie: { ...COOKIE_OPTIONS, maxAge: PREVIEW_MAX_AGE }, // mặc định 8 giờ; đăng nhập thật đổi thành 30 ngày
});
