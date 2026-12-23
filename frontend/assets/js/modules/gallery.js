/* ==========================================================
   TRANG CHI TIẾT — ĐỔI ẢNH SẢN PHẨM
   Bấm mũi tên hoặc ảnh nhỏ → đổi ảnh lớn, số "02 / 04" và viền ảnh nhỏ.
   Ảnh nhỏ do product-detail.js tạo (data-alt là mô tả ảnh).
   ========================================================== */

import { reduceMotion } from "../utils/motion.js";

export function initGallery() {
    const gallery = document.querySelector(".kit__gallery");
    if (!gallery || !gallery.querySelector(".kit__thumbs")) return; // sản phẩm chỉ có 1 ảnh thì bỏ qua

    const mainImg = gallery.querySelector(".kit__main > img");
    const countText = gallery.querySelector(".kit__count");
    const thumbs = [...gallery.querySelectorAll(".kit__thumb")];
    const [prev, next] = gallery.querySelectorAll(".kit__arrows button");
    const twoDigits = (number) => String(number).padStart(2, "0"); // 2 → "02"
    let current = 0;

    function showPhoto(index) {
        const photo = (index + thumbs.length) % thumbs.length; // hết ảnh cuối thì quay về ảnh đầu
        if (photo === current) return;
        current = photo;

        const img = thumbs[current].querySelector("img");
        mainImg.src = img.getAttribute("src");
        mainImg.alt = img.dataset.alt;
        if (!reduceMotion) mainImg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });

        countText.textContent = `${twoDigits(current + 1)} / ${twoDigits(thumbs.length)}`;
        thumbs.forEach((thumb, i) => {
            thumb.classList.toggle("is-current", i === current);
            if (i === current) thumb.setAttribute("aria-current", "true");
            else thumb.removeAttribute("aria-current");
        });
    }

    prev.addEventListener("click", () => showPhoto(current - 1));
    next.addEventListener("click", () => showPhoto(current + 1));
    thumbs.forEach((thumb, i) => thumb.addEventListener("click", () => showPhoto(i)));
}
