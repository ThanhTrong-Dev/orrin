/* ==========================================================
   HÀM DÙNG CHUNG cho 4 trang admin: tiền, ngày, nhãn trạng thái,
   tính tiền đơn hàng, tình trạng kho, lời nhắn nổi.
   ========================================================== */
import { el } from "./dom.js";

// Bản xem thử ("View as store owner"): lưu / xoá đều không được ghi lại
export const PREVIEW_NOTE = "Preview mode: changes are not saved.";
// Lưu khi xem thử: server đã kiểm tra đủ luật, chỉ không ghi
export const PREVIEW_CHECKED = "Preview mode: everything checks out, but changes are not saved.";

// Đang là chủ shop thật (admin-shell gắn chế độ phiên lên <html>)
export const isOwner = () => document.documentElement.dataset.adminMode === "owner";

// Thông báo cho trang kế tiếp (vd thêm xong chuyển sang trang sửa rồi mới báo)
const FLASH_KEY = "orrin-admin-flash";
export const setFlash = (message) => sessionStorage.setItem(FLASH_KEY, message);
export function takeFlash() {
  const message = sessionStorage.getItem(FLASH_KEY);
  sessionStorage.removeItem(FLASH_KEY);
  return message;
}

export const CATEGORIES = {
  sets: "Sets", razors: "Razors", brushes: "Brushes", strops: "Strops", stones: "Stones", care: "Soaps & care",
};

export const ORDER_STATUS = { new: "New", shipping: "Shipping", delivered: "Delivered", cancelled: "Cancelled" };

const FREE_SHIPPING = 150; // giống giỏ hàng: từ $150 miễn phí, dưới thì $9
const SHIPPING_FEE = 9;
const LOW_STOCK = 5;       // còn ≤ 5 = "Low stock"

// 4812 → "$4,812", 36.5 → "$36.50"
export const usd = (n) => "$" + n.toLocaleString("en-US",
  Number.isInteger(n) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "2026-12-17T09:42" → "Dec 17" / "December 17, 2026, 9:42 AM"
export const shortDate = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const longDate = (iso) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return `${day}, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
};

// Nhãn trạng thái: <span class="admin-tag admin-tag--new">New</span>
export const tag = (key, label) => el("span", { class: `admin-tag admin-tag--${key}` }, label);

// Tình trạng kho của 1 sản phẩm
export function stockState(product) {
  if (product.stock === 0) return { key: "out", label: "Sold out" };
  if (product.stock <= LOW_STOCK) return { key: "low", label: "Low stock" };
  return { key: "in", label: "In stock" };
}

// Tiền 1 đơn: từng dòng, tiền hàng, phí ship, tổng
export function orderTotals(order, products) {
  const lines = order.items.map(([slug, qty]) => {
    const product = products[slug];
    return { slug, product, qty, amount: product.price * qty };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const shipping = subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

// Tên món trong đơn: "5/8" Straight Razor + 1 more" (gọn) hoặc nối hết bằng dấu phẩy
export function orderNames(order, products, short = true) {
  const names = order.items.map(([slug]) => products[slug].name);
  if (!short) return names.join(", ");
  return names.length > 1 ? `${names[0]} + ${names.length - 1} more` : names[0];
}

// Lời nhắn nổi ở đáy màn hình, tự tắt sau 3.5 giây
let toastTimer;
export function toast(message) {
  const box = document.querySelector("[data-admin-toast]");
  if (!box) return;
  clearTimeout(toastTimer);
  box.textContent = message;
  toastTimer = setTimeout(() => { box.textContent = ""; }, 3500);
}
