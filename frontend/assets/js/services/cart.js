/* ==========================================================
   DỮ LIỆU GIỎ HÀNG + TÍNH TIỀN (trang nào cũng dùng được)
   Giỏ nằm trong trình duyệt (localStorage): chuyển trang, đóng tab mở lại vẫn còn,
   mở nhiều tab thì tab nào cũng thấy cùng 1 giỏ.
   Mỗi món: { slug, color?, name, note, price, qty, img }. Giá ở đây chỉ để hiện:
   lúc đặt hàng server lấy giá thật từ database (POST /api/orders chỉ gửi slug + số lượng + màu).
   ========================================================== */
const CART_KEY = "orrin-cart-3";
const OLD_KEY = "orrin-cart-2"; // giỏ cũ (sessionStorage, chưa có slug): bỏ
export const MAX_QTY = 10;         // tối đa 10 cái mỗi món
export const FREE_SHIP_FROM = 150; // đơn từ $150 thì miễn phí ship
const SHIP_FEE = 9;                // đơn nhỏ hơn thì ship $9

try { sessionStorage.removeItem(OLD_KEY); } catch { /* trình duyệt chặn storage: bỏ qua */ }

export function readCart() {
  try {
    const cart = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(cart) ? cart.filter((item) => item && item.slug) : [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* hết chỗ / bị chặn */ }
  document.dispatchEvent(new Event("cart:change")); // báo cho icon giỏ, bảng giỏ, trang checkout vẽ lại
}

// Tab khác đổi giỏ → tab này vẽ lại
window.addEventListener("storage", (e) => {
  if (e.key === CART_KEY) document.dispatchEvent(new Event("cart:change"));
});

// Cùng món + cùng màu thì gộp 1 dòng
const sameLine = (a, b) => a.slug === b.slug && (a.color ?? "") === (b.color ?? "");

// Trả về false nếu món đó đã đủ 10 cái, không thêm được nữa
export function addToCart(item) {
  const cart = readCart();
  const same = cart.find((other) => sameLine(other, item));
  if (same && same.qty >= MAX_QTY) return false;
  if (same) same.qty = Math.min(same.qty + item.qty, MAX_QTY); // đã có món này → cộng thêm số lượng
  else cart.push(item);
  saveCart(cart);
  return true;
}

// "Buy now": đảm bảo giỏ có ít nhất ngần ấy cái, KHÔNG cộng dồn
// (bấm 2 lần hoặc quay lại bấm nữa vẫn chỉ là số lượng đã chọn)
export function putInCart(item) {
  const cart = readCart();
  const same = cart.find((other) => sameLine(other, item));
  if (same) same.qty = Math.max(same.qty, item.qty);
  else cart.push(item);
  saveCart(cart);
}

// Giữ tổng số cái của 1 món (mọi màu cộng lại) không quá kho: bớt dần từ dòng đầu, dòng về 0 thì bỏ
export function capToStock(cart, slug, stock) {
  let left = stock;
  return cart.flatMap((item) => {
    if (item.slug !== slug) return [item];
    const qty = Math.min(item.qty, left);
    left -= qty;
    return qty > 0 ? [{ ...item, qty }] : [];
  });
}

// Cập nhật tên / giá theo database (products = { slug: sản phẩm } từ getProducts).
// Món đã xoá hoặc hết hàng thì bỏ khỏi giỏ, nhiều hơn kho thì bớt lại.
// Trả về { removed, reduced }: tên các món bị bỏ / bị bớt, để báo cho khách.
export function refreshCart(products) {
  const cart = readCart();
  const before = JSON.stringify(cart);
  const removed = [];
  const reduced = [];
  let kept = cart.flatMap((item) => {
    const p = products[item.slug];
    if (!p || p.stock === 0) { removed.push(item.name); return []; }
    return [{ ...item, name: p.name, price: p.price, qty: Math.min(item.qty, MAX_QTY) }];
  });
  for (const slug of new Set(kept.map((item) => item.slug))) {
    const total = kept.filter((item) => item.slug === slug).reduce((sum, item) => sum + item.qty, 0);
    if (total > products[slug].stock) {
      reduced.push(products[slug].name);
      kept = capToStock(kept, slug, products[slug].stock);
    }
  }
  if (JSON.stringify(kept) !== before) saveCart(kept);
  return { removed, reduced };
}

export function removeFromCart(slug) {
  saveCart(readCart().filter((item) => item.slug !== slug));
}

export const countItems = (cart) => cart.reduce((sum, item) => sum + item.qty, 0);

// discount: 0.1 nghĩa là giảm 10%. Tính bằng cent, làm tròn giống hệt server (orders.controller.js)
export function getTotals(cart, discount = 0) {
  const subtotalCents = cart.reduce((sum, item) => sum + Math.round(item.price * 100) * item.qty, 0);
  const offCents = Math.round((subtotalCents * Math.round(discount * 100)) / 100);
  const shippingCents = subtotalCents === 0 || subtotalCents >= FREE_SHIP_FROM * 100 ? 0 : SHIP_FEE * 100;
  return {
    subtotal: subtotalCents / 100,
    off: offCents / 100,
    shipping: shippingCents / 100,
    total: (subtotalCents - offCents + shippingCents) / 100,
  };
}
