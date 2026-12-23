/* ==========================================================
   TRANG KHOÁ HỌC — LESSONS: bấm 1 bài → ô video đổi tên bài
   ========================================================== */

export function initLessons() {
    const lessons = document.querySelectorAll(".lesson");
    const nowNum = document.querySelector("[data-now-num]");
    const nowTitle = document.querySelector("[data-now-title]");

    lessons.forEach((lesson) => {
        lesson.addEventListener("click", () => {
            lessons.forEach((l) => {
                l.classList.toggle("is-active", l === lesson);
                l.setAttribute("aria-pressed", String(l === lesson));
            });

            // Tên bài = chữ trong .lesson__name, bỏ phần số "01"
            const name = lesson.querySelector(".lesson__name").lastChild.textContent.trim();
            if (nowNum) nowNum.textContent = "Now playing · Lesson " + lesson.dataset.num;
            if (nowTitle) nowTitle.textContent = name;
        });
    });
}
