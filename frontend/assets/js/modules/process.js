/* =========================================================
   PROCESS: video chỉ chạy khi rê chuột / chọn vào dòng
   (không chạy cả 4 video cùng lúc → nhẹ máy, đỡ tốn mạng)
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initProcess() {
  const processItems = document.querySelectorAll(".process-item");
  if (!processItems.length) return;

  // Điện thoại (≤ 767px): accordion như Figma mobile, dòng đầu mở sẵn
  const mobile = window.matchMedia("(max-width: 767px)");
  const isTouch = () => document.documentElement.classList.contains("is-touch");

  // Mở đúng 1 dòng (hoặc đóng hết nếu target = null)
  const openOnly = (target) => {
    processItems.forEach((other) => {
      const open = other === target;
      other.classList.toggle("is-open", open);
      if (!open) other.querySelector("video")?.pause();
    });
  };

  const syncMobile = () => {
    if (mobile.matches) openOnly(processItems[0]);
    else openOnly(null); // rời điện thoại → đóng hết, desktop dùng hover
  };
  syncMobile();
  mobile.addEventListener("change", syncMobile);

  processItems.forEach((item) => {
    // Chạm / bấm 1 dòng → mở dòng đó, đóng dòng khác; bấm lại → đóng
    const toggle = () => {
      if (!isTouch() && !mobile.matches) return;
      const open = !item.classList.contains("is-open");
      openOnly(open ? item : null);
      if (open && !reduceMotion) item.querySelector("video")?.play()?.catch(() => {});
    };

    item.addEventListener("click", toggle);
    // Bàn phím: Enter / Space mở dòng như khi bấm (chỉ ở chế độ accordion)
    item.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (!isTouch() && !mobile.matches) return;
      event.preventDefault();
      toggle();
    });

    const video = item.querySelector("video");
    if (!video) return;

    const play = () => {
      if (reduceMotion) return; // người dùng tắt chuyển động → chỉ hiện ảnh tĩnh
      video.play().catch(() => {}); // chưa có file video → bỏ qua, vẫn hiện ảnh poster
    };
    const pause = () => video.pause();

    item.addEventListener("mouseenter", play);
    item.addEventListener("mouseleave", pause);
    item.addEventListener("focus", play);
    item.addEventListener("blur", pause);
  });
}
