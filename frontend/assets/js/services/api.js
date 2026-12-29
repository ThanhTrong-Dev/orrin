/* ==========================================================
   CỔNG DỮ LIỆU: mọi module lấy dữ liệu qua đây, không tự gọi fetch.
   - Sản phẩm, khoá học: lấy từ server (/api/...), rồi đổi về đúng dạng các module
     đang dùng (giá theo đô, ảnh img / alt...), nên module không phải sửa.
   - Admin sản phẩm: đọc (gồm cả món đã ẩn), thêm, sửa, xoá qua /api/admin (cần phiên admin).
     Phiên xem thử: server kiểm tra đủ luật rồi trả lỗi PREVIEW_READ_ONLY, không lưu.
   - Đơn hàng, số liệu admin: /api/admin/orders, /api/admin/stats (cần phiên admin). Tiền trong đơn
     là giá lúc mua (server lưu), đổi giá sản phẩm sau này không làm đổi đơn cũ.
   - Tài khoản: đăng nhập chủ shop, phiên xem thử, đăng xuất (cookie httpOnly do server giữ).
   Mở bằng Live Server (cổng 5500) thì gọi server cổng 3000 cùng tên máy (127.0.0.1 → 127.0.0.1:3000),
   để trình duyệt coi là cùng site và gửi kèm cookie đăng nhập.
   ========================================================== */

const API = location.port === "5500" ? `${location.protocol}//${location.hostname}:3000/api` : "/api";

// Tiến độ học là của từng học viên (lưu theo tài khoản ở giai đoạn sau). Bản demo cố định:
const DEMO_PROGRESS = { completed: [1, 2, 3, 4], current: 5 };

// Lỗi khi gọi API: status = mã HTTP (0 = không kết nối được server), fields = lỗi từng ô
export class ApiError extends Error {
  constructor(status, code, message, fields, detail = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.detail = detail; // phần thêm của lỗi, vd { slug, stock } khi món trong giỏ hết hàng
  }
}

// Gửi kèm cookie phiên; lệnh ghi luôn gửi JSON (server chặn kiểu khác)
async function request(path, { method = "GET", body } = {}) {
  const init = { method, credentials: "include", headers: { Accept: "application/json" } };
  if (method !== "GET") {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body ?? {});
  }
  let res;
  try {
    res = await fetch(API + path, init);
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach the server.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(res.status, err?.code ?? "HTTP_ERROR", err?.message ?? (res.status >= 500 ? "Something went wrong on our side. Please try again in a moment." : `Request failed (${res.status}).`), err?.fields, err ?? {});
  }
  return data;
}

// Ảnh chủ shop tải lên nằm trên server ("api/images/5"); ảnh gốc là file của front-end
const imageSrc = (url) => (url.startsWith("api/") ? API + url.slice(3) : url);

// Bỏ trường rỗng (null) để module vẫn kiểm tra kiểu "if (product.pill)" như trước
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));
const pad = (n) => String(n).padStart(2, "0");

// Sản phẩm từ API → dạng cũ của data/products.js
function toProduct(p) {
  return compact({
    slug: p.slug,
    name: p.name,
    price: p.priceCents / 100,
    note: p.note,
    category: p.category,
    stock: p.stock,
    pill: p.pill,
    img: imageSrc(p.image.url),
    alt: p.image.alt,
    text: p.description,
    ...p.details, // more, colors, included, materials, box, reviews
    lessons: p.lessons.length ? p.lessons.map(pad) : null, // [3, 6] → ["03", "06"]
  });
}

// Mỗi trang chỉ gọi 1 lần dù nhiều module cùng cần
let productsPromise;

// Toàn bộ sản phẩm đang bán, dạng { slug: sản phẩm }, theo thứ tự cửa hàng
export function getProducts() {
  productsPromise ??= request("/products?limit=100").then(({ items }) =>
    Object.fromEntries(items.map((p) => [p.slug, toProduct(p)])));
  return productsPromise;
}

// Khoá học (chương, bài), dạng cũ của data/lessons.js, cho trang lesson.html
export async function getCourse() {
  const course = await request("/courses/orrin-course");
  const lessons = {};
  for (const m of course.modules) {
    for (const l of m.lessons) {
      lessons[l.number] = {
        title: l.title,
        heading: l.heading,
        minutes: l.minutes,
        img: l.image,
        text: l.summary,
        takeaways: l.takeaways,
        tools: l.tools,
      };
    }
  }
  return {
    title: course.title,
    ...DEMO_PROGRESS,
    modules: course.modules.map((m) => ({ name: m.name, lessons: m.lessons.map((l) => l.number) })),
    lessons,
  };
}

const dollars = (cents) => cents / 100;

// Đơn hàng (trang admin), mới nhất trước. items: tên + giá lúc mua.
// Chủ shop: đơn khách đặt thật; xem thử: đơn mẫu. Kèm "tháng này" (period) để Overview / Orders đếm đơn trong tháng.
// Mỗi trang chỉ gọi 1 lần (khung admin đếm đơn mới + trang Orders / Overview dùng chung)
let ordersPromise;
function loadOrders() {
  ordersPromise ??= request("/admin/orders").then(({ items, period }) => ({
    orders: items.map(toOrder),
    period: { ...period, start: new Date(period.start), end: new Date(period.end) },
  }));
  return ordersPromise;
}

export async function getOrders() {
  return (await loadOrders()).orders;
}

// { label: "Dec", month: "December", name: "December 2026", start, end }
export async function getOrderPeriod() {
  return (await loadOrders()).period;
}

function toOrder(o) {
  return {
    id: o.id,
    date: o.createdAt,
    status: o.status,
    name: o.customer.name,
    email: o.customer.email,
    phone: o.customer.phone,
    address: o.customer.address,
    discountCode: o.discountCode,
    items: o.items.map((i) => ({
      slug: i.slug,
      name: i.name,
      category: i.category,
      img: imageSrc(i.imageUrl),
      qty: i.qty,
      price: dollars(i.unitPriceCents),
      amount: dollars(i.unitPriceCents * i.qty),
    })),
    subtotal: dollars(o.subtotalCents),
    discount: dollars(o.discountCents),
    shipping: dollars(o.shippingCents),
    total: dollars(o.totalCents),
  };
}

// 5 tháng trước "tháng này" + số đăng ký học thử tháng này.
// previous = tháng ngay trước, để so sánh ("+13% vs November")
export async function getSalesHistory() {
  const { months, signups } = await request("/admin/stats");
  const last = months.at(-1);
  return {
    months: months.map((m) => ({ label: m.label, name: m.name, kits: dollars(m.kitsCents), tools: dollars(m.toolsCents) })),
    previous: {
      month: last.name.split(" ")[0],
      revenue: dollars(last.kitsCents + last.toolsCents),
      orders: last.orders,
      signups: last.signups,
    },
    signups,
  };
}

// Đổi trạng thái đơn: "shipping" | "delivered" | "cancelled"
export function setOrderStatus(id, status) {
  return request(`/admin/orders/${id}`, { method: "PATCH", body: { status } });
}

/* --- Admin sản phẩm ---
   body: { name, note, category, description, price, stock, availability, bestSeller, image? }
   image = { type: "image/png", data: base64 }; không gửi image khi sửa = giữ ảnh cũ */

// Mọi sản phẩm kể cả đã ẩn (đơn cũ vẫn cần tên / giá), dạng { slug: sản phẩm }; món ẩn có hidden: true.
// Không nhớ đệm: trang admin luôn thấy dữ liệu mới nhất
export async function getAdminProducts() {
  const { items } = await request("/admin/products");
  return Object.fromEntries(items.map((p) => [p.slug, { ...toProduct(p), ...(p.hidden && { hidden: true }) }]));
}

export function createProduct(body) {
  return request("/admin/products", { method: "POST", body });
}

export function updateProduct(slug, body) {
  return request(`/admin/products/${encodeURIComponent(slug)}`, { method: "PATCH", body });
}

export function deleteProduct(slug) {
  return request(`/admin/products/${encodeURIComponent(slug)}`, { method: "DELETE" });
}

/* --- Tài khoản ---
   Phiên trả về: { mode: "owner" | "preview-owner" | "preview-student", canSave, user }
   Cookie phiên là httpOnly (JS không đọc được), nên giữ thêm 1 dấu "đã đăng nhập" trong localStorage:
   trang thường chỉ hỏi server khi có dấu này, khách lạ không tốn thêm request nào. */
const SIGNED_IN_KEY = "orrin-signed-in";
const markSignedIn = (on) => (on ? localStorage.setItem(SIGNED_IN_KEY, "1") : localStorage.removeItem(SIGNED_IN_KEY));
export const maybeSignedIn = () => localStorage.getItem(SIGNED_IN_KEY) === "1";

// Phiên hiện tại; chưa đăng nhập thì trả null (không coi là lỗi)
export async function getSession() {
  try {
    const session = await request("/auth/me");
    markSignedIn(session.mode === "owner");
    return session;
  } catch (err) {
    if (err.status === 401) {
      markSignedIn(false);
      return null;
    }
    throw err;
  }
}

export async function logIn(email, password) {
  const session = await request("/auth/login", { method: "POST", body: { email, password } });
  markSignedIn(true);
  return session;
}

// role: "owner" | "student" (nút xem thử ở trang Log in)
export function startPreview(role) {
  markSignedIn(false); // xem thử thay cho phiên cũ (server tạo phiên mới)
  return request("/auth/preview", { method: "POST", body: { role } });
}

export function logOut() {
  markSignedIn(false);
  return request("/auth/logout", { method: "POST" });
}

/* --- Khách: đặt hàng, mã giảm giá, đăng ký học thử ---
   Giá do server tính từ database; gửi lên chỉ slug + số lượng + màu. Thông tin thẻ không gửi. */

// order: { email, phone, firstName, lastName, address, city, zip, country, discountCode, items: [{ slug, qty, color? }] }
// Trả về { id, itemCount, subtotal, discount, shipping, total } (đô la)
export async function placeOrder(order) {
  const o = await request("/orders", { method: "POST", body: order });
  return {
    id: o.id, itemCount: o.itemCount,
    subtotal: dollars(o.subtotalCents), discount: dollars(o.discountCents),
    shipping: dollars(o.shippingCents), total: dollars(o.totalCents),
  };
}

// Mã đúng → { code, percent }; sai → lỗi 404
export function checkDiscount(code) {
  return request("/discounts/validate", { method: "POST", body: { code } });
}

export function signUpFreeLesson({ name, email, tips }) {
  return request("/free-lesson", { method: "POST", body: { name, email, tips } });
}
