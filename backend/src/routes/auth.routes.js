// /api/auth: đăng nhập chủ shop, xem thử, đăng xuất, phiên hiện tại (REFACTOR.md 3.4)
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { loginBody, previewBody } from "../validators/auth.js";
import { login, startPreview, logout, me } from "../controllers/auth.controller.js";
import { HttpError } from "../utils/http-error.js";

const tooMany = (message) => (req, res, next) => next(new HttpError(429, "TOO_MANY_REQUESTS", message));

// Sai 5 lần trong 15 phút (mỗi IP) thì lần thứ 6 bị chặn. Đăng nhập đúng không bị tính.
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooMany("Too many attempts. Please wait 15 minutes and try again."),
});

// Nút xem thử: chặn bấm liên tục để tạo hàng loạt phiên
const previewLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: tooMany("Too many requests. Please wait a few minutes and try again."),
});

export const authRouter = Router();

authRouter.post("/login", loginLimit, validate("body", loginBody), login);
authRouter.post("/preview", previewLimit, validate("body", previewBody), startPreview);
authRouter.post("/logout", logout);
authRouter.get("/me", me);
