/* =========================================================
   PROCESS: video chỉ chạy khi rê chuột / chọn vào dòng
   (không chạy cả 4 video cùng lúc → nhẹ máy, đỡ tốn mạng)
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initProcess() {
    const processItems = document.querySelectorAll(".process-item");
    if (!processItems.length) return;

    processItems.forEach((item) => {
        // Chạm 1 dòng → mở dòng đó, đóng dòng khác; chạm lại → đóng
        item.addEventListener("click", () => {
            if (!document.documentElement.classList.contains("is-touch")) return;
            const open = !item.classList.contains("is-open");
            processItems.forEach((other) => {
                other.classList.toggle("is-open", other === item && open);
                other.querySelector("video")?.[other === item && open ? "play" : "pause"]()?.catch(() => {});
            });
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
