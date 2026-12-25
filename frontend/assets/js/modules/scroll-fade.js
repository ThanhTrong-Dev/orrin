/* =========================================================
   HIỆU ỨNG: CÁC PHẦN TRONG TRANG HIỆN DẦN KHI CUỘN TỚI
   - Mỗi <section> nằm thẳng trong <main> (Home không có <main>: nằm thẳng trong <body>),
     trừ phần đầu trang, mờ + trượt nhẹ lên khi vào màn hình.
   - Phần đã thấy sẵn lúc mở trang thì không ẩn (khỏi nháy).
   - Bỏ qua phần có hiệu ứng cuộn riêng (Outcomes ghim khi cuộn, Process).
   - Người dùng bật "giảm chuyển động" hoặc trình duyệt cũ: không làm gì, trang hiện như cũ.
   - Gọi sau khi dữ liệu đã tải (trang Shaving Kits ẩn <main> lúc chờ).
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initScrollFade() {
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const sections = [...document.querySelectorAll("main > section, body > section")]
    .slice(1) // phần đầu trang (hero) luôn hiện ngay
    .filter((section) => !section.matches("[data-outcomes], .process"));
  if (!sections.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top < window.innerHeight) return; // đã thấy sẵn
    section.classList.add("fade-up");
    observer.observe(section);
  });
}
