/* =========================================================
   LỜI ĐÁNH GIÁ (trang kit-detail): 2 mũi tên đổi qua lại 6 lời đánh giá
   HTML có sẵn 6 <figure class="reviews__quote">, chỉ cái đầu không ẩn.
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initReviews() {
  const feature = document.querySelector(".reviews__feature");
  if (!feature) return;
  const quotes = Array.from(feature.querySelectorAll(".reviews__quote"));
  const prev = feature.querySelector(".arrow-btn--prev");
  const next = feature.querySelector(".arrow-btn:not(.arrow-btn--prev)");
  const index = feature.querySelector("[data-review-index]");
  if (quotes.length < 2 || !prev || !next) return;

  let current = 0;
  function show(i) {
    current = (i + quotes.length) % quotes.length; // vòng lặp: qua cái cuối thì về cái đầu
    quotes.forEach((q, n) => { q.hidden = n !== current; });
    const shown = quotes[current];
    if (!reduceMotion) {
      shown.classList.remove("is-entering");
      void shown.offsetWidth; // chạy lại hiệu ứng mỗi lần bấm
      shown.classList.add("is-entering");
    }
    if (index) index.textContent = String(current + 1).padStart(2, "0");
  }

  prev.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
}
