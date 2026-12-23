/* ==========================================================
   TRANG FREE LESSON — gửi form xong thì đổi sang thẻ cảm ơn
   Bản tĩnh: CHƯA gửi dữ liệu đi đâu, chỉ đổi giao diện.
   ========================================================== */

export function initFreeLessonForm() {
    const freeForm = document.querySelector("[data-free-form]");
    const freeThanks = document.querySelector("[data-free-thanks]");

    if (!freeForm || !freeThanks) return;

    freeForm.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault(); // không tải lại trang
        freeForm.hidden = true;
        freeThanks.hidden = false;
        freeThanks.focus(); // để trình đọc màn hình đọc thẻ cảm ơn
    });
}
