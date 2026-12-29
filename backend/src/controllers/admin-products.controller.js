// Thêm / sửa / ẩn sản phẩm (REFACTOR.md 3.6.1). Thứ tự giống nhau cho chủ shop và xem thử:
//   1 phiên (requireAdmin) → 2 dữ liệu (zod) → 3 luật cần đọc database → 4 tính trước kết quả
//   → 5 xem thử: previewGuard trả 403 PREVIEW_READ_ONLY kèm wouldSave | chủ shop: ghi trong transaction
import { previewGuard } from "../middleware/auth.js";
import { ownerTransaction } from "../repositories/write-guard.js";
import {
  listAllProducts, findActiveProduct, nameTaken, freeSlug, insertUpload, insertProduct, updateProduct, hideProduct, findUpload,
} from "../repositories/admin-products.repository.js";
import { findProductBySlug } from "../repositories/products.repository.js";
import { MAX_IMAGE_BYTES, MAX_IMAGE_SIDE, MIN_IMAGE_SIDE } from "../validators/admin-products.js";
import { imageInfo } from "../utils/image-info.js";
import { HttpError, notFound } from "../utils/http-error.js";
import { toProduct } from "./product-json.js";

const invalid = (field, message) => new HttpError(400, "VALIDATION_ERROR", message, { [field]: message });

// "5/8\" Straight Razor" → "5-8-straight-razor"
function slugify(name) {
  const slug = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return slug || "product";
}

// Giải mã + kiểm tra ảnh từ nội dung file thật
function readImage(image) {
  const buffer = Buffer.from(image.data, "base64");
  if (buffer.length === 0) throw invalid("image", "Image file is empty.");
  if (buffer.length > MAX_IMAGE_BYTES) throw invalid("image", "Image is larger than 2 MB.");
  const info = imageInfo(buffer);
  if (!info || info.mime !== image.type) throw invalid("image", "This file isn't a valid JPG or PNG image.");
  if (info.width < MIN_IMAGE_SIDE || info.height < MIN_IMAGE_SIDE) {
    throw invalid("image", `Image is ${info.width} × ${info.height} px: use at least ${MIN_IMAGE_SIDE} × ${MIN_IMAGE_SIDE}.`);
  }
  // Ảnh quá lớn: trình duyệt khách phải giải nén rất nặng (và số quá lớn làm tràn cột width / height)
  if (info.width > MAX_IMAGE_SIDE || info.height > MAX_IMAGE_SIDE) {
    throw invalid("image", `Image is ${info.width} × ${info.height} px: use at most ${MAX_IMAGE_SIDE} × ${MAX_IMAGE_SIDE}.`);
  }
  return { ...info, buffer };
}

// Nhãn trên thẻ: bật "Best seller" thì đặt nhãn đó; tắt thì bỏ nhãn Best seller, giữ nhãn khác (New...)
const pillFor = (bestSeller, current) => (bestSeller ? "Best seller" : current === "Best seller" ? null : current ?? null);

// Dữ liệu đã kiểm tra → bản ghi sẽ lưu (bước 4)
function draft(body, { slug, currentPill, image }) {
  return {
    slug,
    name: body.name,
    category: body.category,
    priceCents: body.price,
    stock: body.stock,
    note: body.note || null,
    pill: pillFor(body.bestSeller, currentPill),
    description: body.description || null,
    image: image ? { type: image.mime, width: image.width, height: image.height, bytes: image.buffer.length } : "unchanged",
  };
}

// GET /api/admin/products: cả sản phẩm đã ẩn, đánh dấu hidden
export async function getAdminProducts(req, res) {
  const rows = await listAllProducts();
  res.json({ items: rows.map((row) => ({ ...toProduct(row), hidden: !row.is_active })) });
}

export async function createProduct(req, res) {
  const body = req.valid.body;
  if (!body.image) throw invalid("image", "Add a product image.");
  const image = readImage(body.image);
  if (await nameTaken(body.name)) throw new HttpError(409, "NAME_TAKEN", "Another product already uses this name.", { name: "Another product already uses this name." });
  const wouldSave = draft(body, { slug: await freeSlug(slugify(body.name)), currentPill: null, image });

  previewGuard(req, wouldSave);
  await ownerTransaction(req.session, async (client) => {
    const uploadId = await insertUpload(client, image);
    await insertProduct(client, { ...wouldSave, imageUrl: `api/images/${uploadId}` });
  });
  res.status(201).json(toProduct(await findProductBySlug(wouldSave.slug)));
}

export async function editProduct(req, res) {
  const { slug } = req.valid.params;
  const body = req.valid.body;
  const current = await findActiveProduct(slug);
  if (!current) throw notFound("This product does not exist.");
  const image = body.image ? readImage(body.image) : null;
  if (await nameTaken(body.name, slug)) throw new HttpError(409, "NAME_TAKEN", "Another product already uses this name.", { name: "Another product already uses this name." });
  const wouldSave = draft(body, { slug, currentPill: current.pill, image });

  previewGuard(req, wouldSave);
  await ownerTransaction(req.session, async (client) => {
    const imageUrl = image ? `api/images/${await insertUpload(client, image)}` : null;
    await updateProduct(client, slug, { ...wouldSave, imageUrl });
  });
  res.json(toProduct(await findProductBySlug(slug)));
}

export async function deleteProduct(req, res) {
  const { slug } = req.valid.params;
  const current = await findActiveProduct(slug);
  if (!current) throw notFound("This product does not exist.");

  previewGuard(req, { slug, name: current.name, isActive: false });
  await ownerTransaction(req.session, (client) => hideProduct(client, slug));
  res.json({ slug, name: current.name, deleted: true });
}

// GET /api/images/:id (công khai): ảnh không bao giờ đổi nội dung nên cho trình duyệt giữ lâu
export async function getImage(req, res) {
  const upload = await findUpload(req.valid.params.id);
  if (!upload) throw notFound("This image does not exist.");
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  // Ảnh sản phẩm là ảnh công khai: cho trang khác origin hiện được (vd Live Server cổng 5500 lấy ảnh
  // từ cổng 3000; Chrome coi 2 cổng của 127.0.0.1 là khác site nên "same-site" vẫn bị chặn)
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  res.type(upload.mime).send(upload.data);
}
