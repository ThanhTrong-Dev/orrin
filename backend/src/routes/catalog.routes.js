// Đường API công khai: sản phẩm và khoá học (REFACTOR.md 3.1)
import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { productListQuery, slugParams } from "../validators/catalog.js";
import { getProductList, getProduct, getCourse } from "../controllers/catalog.controller.js";

export const catalogRouter = Router();

catalogRouter.get("/products", validate("query", productListQuery), getProductList);
catalogRouter.get("/products/:slug", validate("params", slugParams), getProduct);
catalogRouter.get("/courses/:slug", validate("params", slugParams), getCourse);
