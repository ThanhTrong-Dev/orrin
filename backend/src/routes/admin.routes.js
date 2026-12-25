// /api/admin: chỉ chủ shop thật và phiên xem thử chủ shop (requireAdmin). Xem thử không bao giờ ghi.
import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { requireAdmin } from "../middleware/auth.js";
import { slugParams } from "../validators/catalog.js";
import { productBody } from "../validators/admin-products.js";
import { getOrders, getStats, changeOrderStatus } from "../controllers/admin-orders.controller.js";
import { orderParams, orderStatusBody } from "../validators/admin-orders.js";
import { getAdminProducts, createProduct, editProduct, deleteProduct, getImage } from "../controllers/admin-products.controller.js";

export const adminRouter = Router();
adminRouter.use(requireAdmin);
adminRouter.get("/products", getAdminProducts);
adminRouter.post("/products", validate("body", productBody), createProduct);
adminRouter.patch("/products/:slug", validate("params", slugParams), validate("body", productBody), editProduct);
adminRouter.delete("/products/:slug", validate("params", slugParams), deleteProduct);
adminRouter.get("/orders", getOrders);
adminRouter.patch("/orders/:id", validate("params", orderParams), validate("body", orderStatusBody), changeOrderStatus);
adminRouter.get("/stats", getStats);

// Ảnh sản phẩm đã tải lên: ai cũng xem được (trang cửa hàng dùng)
export const imagesRouter = Router();
imagesRouter.get("/:id", validate("params", z.object({ id: z.coerce.number().int().positive() })), getImage);
