/* =========================================================
   NÚT PLAY (video demo, chưa có video thật): bấm thì đưa tới chỗ xem được, không để nút "chết"
   - Course, ảnh đầu trang ("Play the free lesson") → trang Free lesson.
   - Course, khối Lessons → trình phát bài học (lesson.html) đúng bài đang chọn trong danh sách.
   - Free lesson, ảnh bên phải → về form đăng ký, con trỏ vào ô đầu tiên;
     đã đăng ký xong (form ẩn) → trình phát bài học.
   - Kit detail, bài học trong bộ → cùng chỗ với link "Watch preview →" bên cạnh.
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

const go = (href) => location.assign(href);

export function initPlayButtons() {
  document.querySelector(".course-hero__play")?.addEventListener("click", () => go("free-lesson.html"));

  document.querySelector(".lessons__play")?.addEventListener("click", () => {
    const num = Number(document.querySelector(".lesson.is-active")?.dataset.num ?? 1);
    go(`lesson.html?lesson=${num}`);
  });

  const freeForm = document.querySelector("[data-free-form]");
  document.querySelector(".free-hero__media .play-btn")?.addEventListener("click", () => {
    if (!freeForm || freeForm.hidden) return go("lesson.html");
    const first = freeForm.querySelector("input");
    first.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    first.focus({ preventScroll: true });
  });

  document.querySelectorAll(".kit-lesson").forEach((lesson) => {
    const link = lesson.querySelector(".kit-lesson__link");
    lesson.querySelector(".play-btn")?.addEventListener("click", () => link && go(link.href));
  });
}
