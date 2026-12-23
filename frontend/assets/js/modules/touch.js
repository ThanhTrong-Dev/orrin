/* Máy cảm ứng: đánh dấu <html class="is-touch"> để CSS bỏ hiệu ứng rê chuột
   (rê chuột trên điện thoại hay "dính", làm dòng bên cạnh mở nhầm) */

export function initTouchFlag() {
    document.addEventListener("touchstart", () => document.documentElement.classList.add("is-touch"), { once: true, passive: true });
}
