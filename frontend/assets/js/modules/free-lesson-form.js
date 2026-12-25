/* ==========================================================
   TRANG FREE LESSON: gửi tên + email lên server (POST /api/free-lesson),
   lưu vào database rồi đổi sang thẻ cảm ơn. Cùng email gửi lại thì chỉ cập nhật, không trùng.
   Chưa gửi email thật (cần dịch vụ gửi mail, xem REFACTOR.md Giai đoạn 12).
   ========================================================== */
import { signUpFreeLesson } from "../services/api.js";
import { el } from "../utils/dom.js";

export function initFreeLessonForm() {
  const freeForm = document.querySelector("[data-free-form]");
  const freeThanks = document.querySelector("[data-free-thanks]");

  if (!freeForm || !freeThanks) return;

  const form = freeForm.querySelector("form");
  const button = form.querySelector("button[type='submit']");
  const error = el("p", { class: "field__error", role: "alert" });
  button.after(error);

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); // không tải lại trang
    if (button.disabled) return;
    button.disabled = true;
    error.textContent = "";
    try {
      await signUpFreeLesson({
        name: form.elements.name.value,
        email: form.elements.email.value,
        tips: form.elements.agree.checked,
      });
      freeForm.hidden = true;
      freeThanks.hidden = false;
      freeThanks.focus(); // để trình đọc màn hình đọc thẻ cảm ơn
    } catch (err) {
      const fields = Object.values(err.fields ?? {});
      error.textContent = err.code === "NETWORK"
        ? "We couldn’t reach the server. Check your connection and try again."
        : fields[0] ?? err.message;
    } finally {
      button.disabled = false;
      if (error.textContent) button.focus(); // nút bị khoá lúc gửi làm mất con trỏ: trả lại
    }
  });
}
