// Báo không tải được dữ liệu từ server: khung dưới đáy màn hình + nút "Try again" (tải lại trang).
// Chỉ hiện 1 khung dù nhiều phần cùng lỗi.
import { el } from "./dom.js";

export function showLoadError() {
  if (document.querySelector(".load-error")) return;
  const retry = el("button", { class: "load-error__retry", type: "button" }, "Try again");
  retry.addEventListener("click", () => location.reload());
  document.body.append(
    el("div", { class: "load-error", role: "alert" },
      el("p", {}, "We couldn't load this page's content. Check your connection and try again."),
      retry),
  );
}
