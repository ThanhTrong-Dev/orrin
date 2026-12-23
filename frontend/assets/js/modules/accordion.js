/* ==========================================================
   ACCORDION (FAQ trang Course, chi tiết sản phẩm): accordion, mỗi lần chỉ mở 1 câu
   Bấm câu đang mở → đóng lại.
   ========================================================== */

export function initAccordion() {
    document.querySelectorAll("[data-accordion]").forEach((accordion) => {
        const items = accordion.querySelectorAll(".accordion__item");

        items.forEach((item) => {
            const btn = item.querySelector(".accordion__btn");

            btn.addEventListener("click", () => {
                const willOpen = !item.classList.contains("is-open");

                items.forEach((other) => {
                    const open = other === item && willOpen;
                    other.classList.toggle("is-open", open);
                    other.querySelector(".accordion__btn").setAttribute("aria-expanded", String(open));
                });
            });
        });
    });
}
