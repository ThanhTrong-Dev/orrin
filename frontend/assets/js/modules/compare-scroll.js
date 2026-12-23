/* ==========================================================
   COMPARE — thanh cuộn ngang tự làm cho bảng (mobile)
   Tay nắm dài theo tỉ lệ phần bảng đang thấy, chạy theo khi vuốt bảng.
   Kéo tay nắm (hoặc bấm vào rãnh) cũng cuộn được bảng.
   ========================================================== */

export function initCompareScroll() {
    document.querySelectorAll(".compare").forEach((section) => {
        const wrap = section.querySelector(".compare__wrap");
        const bar = section.querySelector(".compare__bar");
        const thumb = section.querySelector(".compare__thumb");
        if (!wrap || !bar || !thumb) return;

        // Cập nhật độ dài + vị trí tay nắm theo vị trí cuộn của bảng
        function update() {
            const barW = bar.clientWidth;
            const ratio = wrap.clientWidth / wrap.scrollWidth; // phần bảng đang thấy
            const thumbW = Math.max(ratio * barW, 32);
            const maxScroll = wrap.scrollWidth - wrap.clientWidth;
            const p = maxScroll > 0 ? wrap.scrollLeft / maxScroll : 0;
            thumb.style.width = thumbW + "px";
            thumb.style.transform = `translateX(${p * (barW - thumbW)}px)`;
            bar.style.visibility = maxScroll > 1 ? "visible" : "hidden"; // bảng vừa khít → khỏi hiện
        }

        // Kéo tay nắm / bấm vào rãnh → cuộn bảng tương ứng
        let dragging = false;
        let startX = 0;
        let startScroll = 0;

        function scrollPerPx() {
            const free = bar.clientWidth - thumb.offsetWidth; // quãng tay nắm chạy được
            return free > 0 ? (wrap.scrollWidth - wrap.clientWidth) / free : 0;
        }

        bar.addEventListener("pointerdown", (e) => {
            if (e.target !== thumb) {
                // Bấm vào rãnh: nhảy tay nắm tới chỗ bấm (giữa tay nắm)
                const rect = bar.getBoundingClientRect();
                const x = e.clientX - rect.left - thumb.offsetWidth / 2;
                wrap.scrollLeft = x * scrollPerPx();
            }
            dragging = true;
            startX = e.clientX;
            startScroll = wrap.scrollLeft;
            bar.setPointerCapture(e.pointerId);
            thumb.style.cursor = "grabbing";
        });

        bar.addEventListener("pointermove", (e) => {
            if (!dragging) return;
            wrap.scrollLeft = startScroll + (e.clientX - startX) * scrollPerPx();
        });

        function stopDrag() {
            dragging = false;
            thumb.style.cursor = "";
        }
        bar.addEventListener("pointerup", stopDrag);
        bar.addEventListener("pointercancel", stopDrag);

        wrap.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        update();
    });
}
