/* =========================================================
   HIỆU ỨNG: CHỮ SÁNG DẦN KHI CUỘN
   Áp dụng cho mọi phần tử có thuộc tính data-reveal
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initReveal() {
    const revealBlocks = document.querySelectorAll("[data-reveal]");
    if (!revealBlocks.length) return;

    // 1. Tách đoạn văn thành từng chữ, mỗi chữ bọc trong <span class="word">
    revealBlocks.forEach((block) => {
        const words = block.textContent.trim().split(/\s+/);

        block.textContent = ""; // xoá chữ cũ

        words.forEach((word, index) => {
            const span = document.createElement("span");
            span.className = "word";
            span.textContent = word;
            block.append(span);

            // thêm dấu cách giữa các chữ (trừ chữ cuối)
            if (index < words.length - 1) block.append(" ");
        });

        block.classList.add("is-split");
    });

    // 2. Tính xem đoạn văn đã được cuộn qua bao nhiêu phần trăm,
    //    rồi thắp sáng số chữ tương ứng
    function updateReveal() {
        const screenHeight = window.innerHeight;

        revealBlocks.forEach((block) => {
            const box = block.getBoundingClientRect();

            // Bắt đầu sáng khi đỉnh đoạn văn chạm 85% chiều cao màn hình,
            // sáng hết khi đáy đoạn văn lên tới 50% màn hình
            const start = screenHeight * 0.85;
            const end = screenHeight * 0.5;
            const distance = start - end + box.height;

            let progress = (start - box.top) / distance;
            progress = Math.min(Math.max(progress, 0), 1); // giữ trong khoảng 0 → 1

            const words = block.querySelectorAll(".word");
            const litCount = Math.round(progress * words.length);

            words.forEach((word, index) => {
                word.classList.toggle("is-lit", index < litCount);
            });
        });
    }

    if (reduceMotion) {
        document.querySelectorAll("[data-reveal] .word").forEach((word) => {
            word.classList.add("is-lit");
        });
    } else {
        // Chỉ tính lại tối đa 1 lần mỗi khung hình cho mượt
        let ticking = false;

        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                updateReveal();
                ticking = false;
            });
        }

        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        updateReveal(); // chạy 1 lần lúc tải trang
    }
}
