/* ==========================================================
   MENU TRÊN TABLET / ĐIỆN THOẠI (nút 2 gạch)
   Bấm nút → thêm class "is-open" cho header → CSS hiện menu phủ kín.
   Đóng khi: bấm lại nút, bấm 1 link trong menu, nhấn phím Esc,
   hoặc khi màn hình nới rộng về desktop.
   ========================================================== */

export function initNavMenu() {
    const nav = document.querySelector(".nav");
    const navToggle = document.querySelector(".nav__toggle");

    if (!nav || !navToggle) return;

    // Khoá (inert) mọi thứ ngoài header để phím Tab không chạy ra trang phía sau
    function lockOutside(lock) {
        for (let el = nav; el && el !== document.body; el = el.parentElement) {
            [...el.parentElement.children].forEach((sibling) => {
                if (sibling !== el && sibling.tagName !== "SCRIPT") sibling.inert = lock;
            });
        }
    }

    function setMenu(open) {
        lockOutside(open);
        nav.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-open", open); // khoá cuộn trang
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    navToggle.addEventListener("click", () => {
        setMenu(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll(".nav__link").forEach((link) => {
        link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
            setMenu(false);
            navToggle.focus();
        }
    });

    // Xoay ngang / kéo rộng cửa sổ lên desktop thì tự đóng menu
    window.matchMedia("(min-width: 1025px)").addEventListener("change", (e) => {
        if (e.matches) setMenu(false);
    });
}
