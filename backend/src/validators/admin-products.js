// Luật kiểm tra sản phẩm (thêm mới và sửa dùng chung), khớp form admin-product.html.
// Tên ô trả lỗi trùng tên ô trong form để giao diện hiện lỗi đúng chỗ.
import { z } from "zod";
import { CATEGORIES } from "./catalog.js";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MIN_IMAGE_SIDE = 800;
export const MAX_IMAGE_SIDE = 6000;

const text = (v) => (typeof v === "number" ? String(v) : v);

const price = z.preprocess(text, z.string({ error: "Enter a price like 119 or 24.50." }).trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Enter a price like 119 or 24.50.")
  .transform((v) => Math.round(Number(v) * 100))
  .pipe(z.number().min(1, "Price must be more than $0.").max(200_000, "Price can't be more than $2,000.")));

const stock = z.preprocess(text, z.string({ error: "Enter a whole number from 0 to 9999." }).trim()
  .regex(/^\d{1,4}$/, "Enter a whole number from 0 to 9999.")
  .transform(Number));

export const productBody = z.strictObject({
  name: z.string({ error: "Enter a product name (at least 2 characters)." }).trim()
    .min(2, "Enter a product name (at least 2 characters).").max(60, "Name can be at most 60 characters."),
  note: z.string().trim().max(40, "Short note can be at most 40 characters.").default(""),
  category: z.enum(CATEGORIES, { error: "Choose a category." }),
  description: z.string().trim().max(400, "Description can be at most 400 characters.").default(""),
  price,
  stock,
  availability: z.enum(["in", "out"], { error: "Choose In stock or Sold out." }),
  bestSeller: z.boolean({ error: "Best seller must be on or off." }).default(false),
  // Ảnh mới (không gửi = giữ ảnh cũ khi sửa). data: nội dung file mã hoá base64
  image: z.strictObject({
    type: z.enum(["image/jpeg", "image/png"], { error: "Use a JPG or PNG image." }),
    data: z.string().max(Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 4, "Image is larger than 2 MB.")
      .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Image data is damaged. Choose the file again."),
  }, { error: "Use a JPG or PNG image." }).optional(),
}).superRefine((v, ctx) => {
  // Kho và tình trạng phải khớp nhau
  if (v.stock === 0 && v.availability === "in") {
    ctx.addIssue({ code: "custom", path: ["stock"], message: "Stock is 0: set availability to Sold out, or add stock." });
  }
  if (v.stock > 0 && v.availability === "out") {
    ctx.addIssue({ code: "custom", path: ["stock"], message: "Sold out needs stock 0: set stock to 0, or choose In stock." });
  }
});
