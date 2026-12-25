/* Chạy ngay trong <head> (script thường, không phải module) ở trang lấy nội dung từ API
   theo đường dẫn: kit-detail.html?item=..., lesson.html?lesson=...
   Giấu <main> tới khi JS điền xong, khỏi chớp nội dung mặc định (Expert Set / bài 05).
   Để ở file riêng vì server chặn script viết thẳng trong HTML (CSP). */
if (location.search) document.documentElement.classList.add("page-loading");
