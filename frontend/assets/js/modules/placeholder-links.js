/* =========================================================
   LINK CHƯA CÓ TRANG (Contact, mạng xã hội, Privacy, Terms...)
   - HTML đánh dấu bằng data-placeholder, vẫn là <a href="#"> để giữ đúng giao diện + hiệu ứng hover.
   - Bấm vào: không làm gì cả (không nhảy lên đầu trang, không đổi URL).
   - aria-disabled: trình đọc màn hình báo link chưa dùng được.
   ========================================================= */

export function initPlaceholderLinks() {
  const links = document.querySelectorAll("a[data-placeholder]");
  if (!links.length) return;
  links.forEach((link) => link.setAttribute("aria-disabled", "true"));
  links.forEach((link) => link.addEventListener("click", (event) => event.preventDefault()));
}
