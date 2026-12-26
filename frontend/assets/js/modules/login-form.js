/* ==========================================================
   TRANG LOG IN (login.html)
   - Form: đăng nhập chủ shop thật (server kiểm tra mật khẩu). Đúng thì vào trang admin
     (hoặc trang admin đang mở dở, ?next=...). Sai 5 lần trong 5 phút thì server khoá tạm 5 phút.
   - Chủ shop đã đăng nhập rồi (phiên còn nhớ) thì vào thẳng trang admin, không hỏi lại mật khẩu.
   - 2 nút xem thử: server tạo phiên xem thử rồi mới chuyển trang
     ("View as store owner" → admin chỉ đọc, "View as student" → khoá học).
   ========================================================== */
import { getSession, logIn, maybeSignedIn, startPreview } from "../services/api.js";
import { forgetNewOrders } from "../utils/admin.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Chỉ cho quay về trang admin của chính web (chặn ?next= trỏ ra trang lạ)
const SAFE_NEXT = /^admin(-[a-z]+)?\.html(\?[\w=&%.-]*)?$/;

export async function initLoginForm() {
  const form = document.getElementById("login-form");
  if (!form) return;

  const email = form.elements.email;
  const password = form.elements.password;
  const submit = form.querySelector(".login__submit");
  const message = form.querySelector(".login__message");

  const say = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle("is-error", isError);
  };

  const next = new URLSearchParams(location.search).get("next");
  const target = next && SAFE_NEXT.test(next) ? next : "admin.html";

  // Đã đăng nhập chủ shop: khỏi nhập lại (server tắt thì cứ hiện form như thường)
  if (maybeSignedIn()) {
    const session = await getSession().catch(() => null);
    if (session?.mode === "owner") {
      location.replace(target);
      return;
    }
  }

  // Gõ lại thì bỏ viền lỗi
  [email, password].forEach((input) =>
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"))
  );

  // Báo lỗi gọi server thành câu cho người xem
  const explain = (err) => {
    if (err.status === 0) return "Can't reach the server. Check your connection and try again.";
    return err.message;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (form.getAttribute("aria-busy") === "true") return;
    const badEmail = !EMAIL_RE.test(email.value.trim());
    const badPassword = password.value === "";
    // Ô sai: viền đỏ (form.css đọc aria-invalid="true")
    [[email, badEmail], [password, badPassword]].forEach(([input, bad]) => {
      if (bad) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    });

    if (badEmail || badPassword) {
      say(badEmail ? "Enter the email from your order." : "Enter your password.", true);
      (badEmail ? email : password).focus();
      return;
    }

    form.setAttribute("aria-busy", "true");
    submit.disabled = true;
    say("Logging in…");
    try {
      await logIn(email.value.trim(), password.value);
      forgetNewOrders(); // đổi tài khoản → số đơn mới đã nhớ không còn đúng
      location.assign(target);
    } catch (err) {
      say(explain(err), true);
      if (err.status === 401) {
        password.value = "";
        password.focus();
      }
      form.removeAttribute("aria-busy");
      submit.disabled = false;
    }
  });

  // Nút xem thử: vẫn là link thật (tắt JS vẫn đi được), có JS thì xin phiên xem thử trước
  document.querySelectorAll("[data-preview]").forEach((link) => {
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      try {
        const role = link.dataset.preview;
        forgetNewOrders();
        await startPreview(role);
        // Xem thử chủ shop: về đúng trang admin đang mở dở (nếu có ?next=)
        location.assign(role === "owner" ? target : link.getAttribute("href"));
      } catch (err) {
        say(explain(err), true);
      }
    });
  });
}
