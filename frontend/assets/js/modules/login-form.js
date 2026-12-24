/* ==========================================================
   FORM LOG IN (login.html): bản demo chưa có tài khoản thật.
   Kiểm tra email + mật khẩu, rồi báo lời nhắn chỉ sang bản demo.
   ========================================================== */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function initLoginForm() {
  const form = document.getElementById("login-form");
  if (!form) return;

  const email = form.elements.email;
  const password = form.elements.password;
  const message = form.querySelector(".login__message");

  const say = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle("is-error", isError);
  };

  // Gõ lại thì bỏ viền lỗi
  [email, password].forEach((input) =>
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"))
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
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
    say("Accounts aren't live in this demo store. Use \"View as student\" below to open the course.");
  });
}
