/* ==========================================================
   NAV DÍNH (giống hiệu ứng "scroll animation" của Framer)
   - Đầu trang: nav nằm yên, cuộn đi cùng trang như bình thường.
   - Nav đã ra khỏi khung hình → chuyển sang "dính" nhưng nấp sẵn phía trên.
   - Lăn lên → nav trượt xuống; lăn xuống → trượt lên giấu đi.
   - Về tận đầu trang → nav trở lại nằm yên như ban đầu.
   ========================================================== */

export function initStickyNav() {
    const nav = document.querySelector(".nav");
    if (!nav) return;

    let lastY = Math.max(window.scrollY, 0);
    let ticking = false;

    const isSticky = () => nav.classList.contains("is-sticky");
    const isHidden = () => nav.classList.contains("is-hidden");

    // Đổi class mà không chạy hiệu ứng trượt (dùng khi nav đang khuất, người xem không thấy)
    function switchInstantly(change) {
        nav.classList.add("no-anim");
        change();
        void nav.offsetHeight; // ép trình duyệt vẽ xong trước khi bật lại hiệu ứng
        nav.classList.remove("no-anim");
    }

    // Trả nav dính về nav gốc (nằm yên trong trang). Ở đầu trang 2 vị trí trùng nhau nên
    // không thấy nhảy; nền nâu thì mờ dần nhờ transition trong CSS.
    // Nếu nav còn đang trượt xuống dở thì đợi trượt xong mới đổi, tránh bị giật.
    let unstickTimer = null;
    function unstickWhenSettled() {
        clearTimeout(unstickTimer);
        const sliding = getComputedStyle(nav).transform !== "none";
        unstickTimer = setTimeout(() => {
            if (window.scrollY <= 0 && !isHidden()) nav.classList.remove("is-sticky");
        }, sliding ? 460 : 0); // 460ms ≈ thời gian trượt 0.45s trong CSS
    }

    function updateNav() {
        ticking = false;
        const y = Math.max(window.scrollY, 0); // iPhone kéo quá đầu trang → y âm, coi như 0
        const delta = y - lastY;
        const navH = nav.offsetHeight;

        if (Math.abs(delta) < 4 && y > 0) return; // bỏ qua rung nhỏ để nav không nhấp nháy
        lastY = y;

        if (nav.classList.contains("is-open")) return; // menu điện thoại đang mở → giữ nguyên

        if (!isSticky()) {
            // Nav đang nằm yên trong trang: đợi nó cuộn khuất hẳn rồi mới "dính" (nấp sẵn phía trên)
            if (y > navH) {
                switchInstantly(() => nav.classList.add("is-sticky", "is-hidden"));
            }
            return;
        }

        if (y <= 0) {
            // Về tận đầu trang: hiện nav (nếu đang nấp) rồi trả về nav gốc
            nav.classList.remove("is-hidden");
            unstickWhenSettled();
        } else if (delta > 0) {
            nav.classList.add("is-hidden");    // đang lăn xuống → trượt lên giấu đi
        } else {
            nav.classList.remove("is-hidden"); // vừa lăn lên → trượt xuống
        }
    }

    // Gom các lần cuộn vào 1 khung hình để đỡ nặng máy
    window.addEventListener("scroll", () => {
        if (!ticking) {
            requestAnimationFrame(updateNav);
            ticking = true;
        }
    }, { passive: true });

    // Bấm Tab tới link trong nav khi nav đang nấp → hiện ra cho thấy
    nav.addEventListener("focusin", () => nav.classList.remove("is-hidden"));

    updateNav();
}
