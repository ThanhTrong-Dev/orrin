// Đường API công khai cho khách: đặt hàng, mã giảm giá, đăng ký học thử (REFACTOR.md 3.3)
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { orderBody, discountBody, signupBody } from "../validators/orders.js";
import { placeOrder, checkDiscount, signUp } from "../controllers/orders.controller.js";
import { HttpError } from "../utils/http-error.js";

const limit = (windowMinutes, max, { countFailed = false } = {}) => rateLimit({
  windowMs: windowMinutes * 60 * 1000,
  limit: max,
  skipFailedRequests: !countFailed, // mặc định: gõ sai form không bị tính, chỉ tính đơn / đăng ký thành công
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res, next) => next(new HttpError(429, "TOO_MANY_REQUESTS", "Too many requests. Please wait a few minutes and try again.")),
});

export const ordersRouter = Router();

// Web công khai: chặn spam đơn / đăng ký hàng loạt (mỗi IP)
ordersRouter.post("/orders", limit(15, 10), validate("body", orderBody), placeOrder);
// Mã giảm giá: tính cả lần đoán sai, để không dò mã được
ordersRouter.post("/discounts/validate", limit(10, 30, { countFailed: true }), validate("body", discountBody), checkDiscount);
ordersRouter.post("/free-lesson", limit(15, 10), validate("body", signupBody), signUp);
