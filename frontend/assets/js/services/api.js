/* ==========================================================
   CỔNG DỮ LIỆU: mọi module lấy dữ liệu qua đây, không tự gọi fetch.
   - Sản phẩm, khoá học: lấy từ server (/api/...), rồi đổi về đúng dạng các module
     đang dùng (giá theo đô, ảnh img / alt...), nên module không phải sửa.
   - Đơn hàng, số liệu admin: vẫn đọc data/orders.js. API admin cần đăng nhập,
     làm ở Giai đoạn 9 và 11.
   - Tài khoản: đăng nhập chủ shop, phiên xem thử, đăng xuất (cookie httpOnly do server giữ).
   Mở bằng Live Server (cổng 5500) thì gọi server cổng 3000 cùng tên máy (127.0.0.1 → 127.0.0.1:3000),
   để trình duyệt coi là cùng site và gửi kèm cookie đăng nhập.
   ========================================================== */
import { ORDERS, HISTORY } from "../data/orders.js";

const API = location.port === "5500" ? `${location.protocol}//${location.hostname}:3000/api` : "/api";

// Tiến độ học là của từng học viên (lưu theo tài khoản ở giai đoạn sau). Bản demo cố định:
const DEMO_PROGRESS = { completed: [1, 2, 3, 4], current: 5 };

// Lỗi khi gọi API: status = mã HTTP (0 = không kết nối được server), fields = lỗi từng ô
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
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
    throw new ApiError(res.status, err?.code ?? "HTTP_ERROR", err?.message ?? `Request failed (${res.status}).`, err?.fields);
  }
  return data;
}

// Bỏ trường rỗng (null) để module vẫn kiểm tra kiểu "if (product.pill)" như trước
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));
const pad = (n) => String(n).padStart(2, "0");

// Sản phẩm từ API → dạng cũ của data/products.js
function toProduct(p) {
  return compact({
    name: p.name,
    price: p.priceCents / 100,
    note: p.note,
    category: p.category,
    stock: p.stock,
    pill: p.pill,
    img: p.image.url,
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

// Đơn hàng (trang admin), mới nhất trước
export async function getOrders() {
  return ORDERS;
}

// Số liệu các tháng trước: biểu đồ doanh thu + so sánh với tháng 11
export async function getSalesHistory() {
  return HISTORY;
}

/* --- Tài khoản ---
   Phiên trả về: { mode: "owner" | "preview-owner" | "preview-student", canSave, user } */

// Phiên hiện tại; chưa đăng nhập thì trả null (không coi là lỗi)
export async function getSession() {
  try {
    return await request("/auth/me");
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

export function logIn(email, password) {
  return request("/auth/login", { method: "POST", body: { email, password } });
}

// role: "owner" | "student" (nút xem thử ở trang Log in)
export function startPreview(role) {
  return request("/auth/preview", { method: "POST", body: { role } });
}

export function logOut() {
  return request("/auth/logout", { method: "POST" });
}
