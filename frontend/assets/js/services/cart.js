/* ==========================================================
   DỮ LIỆU GIỎ HÀNG + TÍNH TIỀN (trang nào cũng dùng được)
   Giỏ được nhớ khi chuyển trang, đóng tab thì về 0 (sessionStorage).
   Mỗi món trong giỏ: { name, note, price, qty, img }
   Giai đoạn 7 chuyển giỏ lên server, chỉ cần sửa trong file này.
   ========================================================== */
const CART_KEY = "orrin-cart-2";
export const MAX_QTY = 10;         // tối đa 10 cái mỗi món
export const FREE_SHIP_FROM = 150; // đơn từ $150 thì miễn phí ship
const SHIP_FEE = 9;                // đơn nhỏ hơn thì ship $9

export function readCart() {
    try {
        return JSON.parse(sessionStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
}

export function saveCart(cart) {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
    document.dispatchEvent(new Event("cart:change")); // báo cho icon giỏ, bảng giỏ, trang checkout vẽ lại
}

// Trả về false nếu món đó đã đủ 10 cái, không thêm được nữa
export function addToCart(item) {
    const cart = readCart();
    const same = cart.find((other) => other.name === item.name && other.note === item.note);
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
    const same = cart.find((other) => other.name === item.name && other.note === item.note);
    if (same) same.qty = Math.max(same.qty, item.qty);
    else cart.push(item);
    saveCart(cart);
}

export const countItems = (cart) => cart.reduce((sum, item) => sum + item.qty, 0);

// discount: 0.1 nghĩa là giảm 10%
export function getTotals(cart, discount = 0) {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const off = Math.round(subtotal * discount * 100) / 100;
    const shipping = subtotal === 0 || subtotal >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
    return { subtotal, off, shipping, total: subtotal - off + shipping };
}
