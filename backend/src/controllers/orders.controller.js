// Khách đặt hàng (demo, không thu tiền), kiểm tra mã giảm giá, đăng ký học thử (REFACTOR.md 3.3).
// Giá, phí ship, tiền giảm đều tính ở server từ database: sửa giá trong trình duyệt không có tác dụng.
import { withTransaction } from "../config/db.js";
import { FREE_SHIP_FROM_CENTS, MAX_QTY, SHIP_FEE_CENTS, STROP_COLORS } from "../config/shop.js";
import { findActiveBySlugs, findDiscount, insertOrder, upsertSignup } from "../repositories/orders.repository.js";
import { HttpError } from "../utils/http-error.js";

const invalidCode = () => new HttpError(400, "VALIDATION_ERROR", "This code isn’t valid. Check the spelling and try again.",
  { discountCode: "This code isn’t valid. Check the spelling and try again." });

// Lỗi về món trong giỏ: kèm slug để trang checkout biết món nào cần sửa
function cartError(code, message, slug, extra = {}) {
  const err = new HttpError(409, code, message, { items: message });
  err.extra = { slug, ...extra };
  return err;
}

export async function placeOrder(req, res) {
  const body = req.valid.body;

  const products = new Map((await findActiveBySlugs([...new Set(body.items.map((i) => i.slug))])).map((p) => [p.slug, p]));

  // Màu: món có chọn màu strop thì thiếu màu = màu đầu tiên; món không có màu thì bỏ màu.
  // Làm TRƯỚC khi gộp, để "không màu" và "Black" của cùng 1 món thành 1 dòng
  const merged = new Map();
  for (const item of body.items) {
    const p = products.get(item.slug);
    if (!p) throw cartError("ITEM_UNAVAILABLE", "One item in your cart is no longer sold. Remove it and try again.", item.slug);
    let color = null;
    if (p.details?.colors) {
      color = item.color ?? STROP_COLORS[0];
      if (!STROP_COLORS.includes(color)) throw new HttpError(400, "VALIDATION_ERROR", "Choose a strop color.", { items: "Choose a strop color." });
    }
    const key = `${item.slug}|${color ?? ""}`;
    const line = merged.get(key) ?? { slug: item.slug, color, qty: 0 };
    line.qty += item.qty;
    merged.set(key, line);
  }

  const items = [];
  const perProduct = new Map(); // tổng số cái mỗi món (mọi màu) để so với kho
  for (const line of merged.values()) {
    const p = products.get(line.slug);
    const color = line.color;
    items.push({ productId: p.id, name: p.name, unitPriceCents: p.price_cents, qty: line.qty, color });
    const total = perProduct.get(p.id) ?? { productId: p.id, name: p.name, stock: p.stock, slug: p.slug, totalQty: 0 };
    total.totalQty += line.qty;
    perProduct.set(p.id, total);
  }
  for (const t of perProduct.values()) {
    // Giới hạn 10 tính cho cả món (mọi màu cộng lại), không phải từng màu
    if (t.totalQty > MAX_QTY) throw cartError("TOO_MANY", `Max ${MAX_QTY} of ${t.name} per order.`, t.slug);
    if (t.totalQty > t.stock) {
      throw cartError("OUT_OF_STOCK", t.stock ? `Only ${t.stock} left of ${t.name}.` : `${t.name} is sold out.`, t.slug, { stock: t.stock });
    }
  }

  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);
  let discountCode = null;
  let discountCents = 0;
  if (body.discountCode) {
    const found = await findDiscount(body.discountCode);
    if (!found) throw invalidCode();
    discountCode = found.code;
    discountCents = Math.round((subtotalCents * found.percent) / 100);
  }
  const shippingCents = subtotalCents >= FREE_SHIP_FROM_CENTS ? 0 : SHIP_FEE_CENTS;
  const totalCents = subtotalCents - discountCents + shippingCents;

  const order = {
    name: `${body.firstName} ${body.lastName}`, email: body.email, phone: body.phone || null,
    address: body.address, city: body.city, zip: body.zip, country: body.country,
    subtotalCents, discountCents, shippingCents, totalCents, discountCode, items,
  };
  const saved = await withTransaction(async (client) => {
    const result = await insertOrder(client, order, [...perProduct.values()]);
    // Người khác vừa mua hết: huỷ cả đơn (throw → ROLLBACK)
    if (result.soldOut) throw cartError("OUT_OF_STOCK", `${result.soldOut} just sold out.`, null);
    return result;
  });

  res.status(201).json({
    id: saved.id,
    itemCount: items.reduce((sum, i) => sum + i.qty, 0),
    subtotalCents, discountCents, shippingCents, totalCents,
  });
}

export async function checkDiscount(req, res) {
  const found = await findDiscount(req.valid.body.code);
  if (!found) throw new HttpError(404, "NOT_FOUND", "This code isn’t valid. Check the spelling and try again.");
  res.json({ code: found.code, percent: found.percent });
}

export async function signUp(req, res) {
  const created = await upsertSignup(req.valid.body);
  res.status(created ? 201 : 200).json({ ok: true });
}
