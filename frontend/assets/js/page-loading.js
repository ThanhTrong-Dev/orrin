/* Chạy ngay trong <head> (script thường, không phải module). Giấu <main> tới khi JS điền xong:
   - trang lấy nội dung theo đường dẫn (kit-detail.html?item=..., lesson.html?lesson=...):
     khỏi chớp nội dung mặc định (Expert Set / bài 05)
   - trang có data-always (admin): luôn giấu tới khi kiểm tra xong đăng nhập
   Để ở file riêng vì server chặn script viết thẳng trong HTML (CSP). */
if (location.search || document.currentScript?.hasAttribute("data-always")) {
  document.documentElement.classList.add("page-loading");
}
