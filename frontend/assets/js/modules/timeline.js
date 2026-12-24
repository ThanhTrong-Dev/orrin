/* ==========================================================
   TRANG KHOÁ HỌC — OUTCOMES: 5 bước trượt ngang theo cuộn trang
   (Figma: "pin the section and drive the steps with scroll")
   - Desktop / tablet (≥ 768px): section được ghim lại. Người xem cuộn xuống
     thì băng 5 bước trượt sang trái, vạch sáng chạy dần từ chấm 01 tới chấm 05;
     vạch chạm chấm nào thì bước đó sáng lên. Cuộn hết quãng → section đi tiếp.
   - Bấm 1 bước (hoặc Tab tới): trang tự cuộn tới đúng chỗ bước đó sáng.
   - Điện thoại: danh sách dọc (CSS), JS không làm gì.
   ========================================================== */

import { reduceMotion } from "../utils/motion.js";

export function initTimeline() {
  const section = document.querySelector("[data-outcomes]");
  const timeline = document.querySelector("[data-timeline]");
  if (!section || !timeline) return;

  const pin = section.querySelector(".outcomes__pin");
  const track = timeline.querySelector("[data-timeline-track]");
  const steps = [...track.children];
  const LAST = steps.length - 1;
  const wide = window.matchMedia("(min-width: 768px)");

  let length = 0;  // quãng cuộn trong lúc ghim (px) = quãng vạch sáng chạy
  let pinTop = 0;  // khung ghim dính cách mép trên bao nhiêu (âm nếu màn hình thấp)
  let active = -1;
  let ticking = false;

  // Mép phải chấm vuông (11px) của bước i, tính từ đầu băng
  const dotX = (i) => steps[i].offsetLeft + 11;
  // Băng trượt tối đa: bước 05 nằm trọn ở mép phải khung nhìn
  const maxShift = () => Math.max(0, track.offsetWidth - timeline.clientWidth);

  // Làm sáng bước i
  function highlight(i) {
    if (i === active) return;
    active = i;
    steps.forEach((step, n) => {
      step.classList.toggle("is-active", n === i);
      const btn = step.querySelector("button");
      if (n === i) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
  }

  // Đo lại kích thước, đặt chiều cao section để có quãng cuộn
  function layout() {
    if (!wide.matches) {
      section.classList.remove("is-pinned");
      section.style.height = "";
      track.style.removeProperty("--shift");
      track.style.removeProperty("--progress");
      return;
    }

    section.classList.add("is-pinned");
    length = dotX(LAST) - dotX(0);
    // Khung ghim cao hơn màn hình (màn hình thấp) → dính lùi lên để thấy được đáy
    pinTop = Math.min(0, window.innerHeight - pin.offsetHeight);
    section.style.setProperty("--pin-top", pinTop + "px");
    section.style.height = pin.offsetHeight + length + "px";
    update();
  }

  // Vị trí cuộn → tiến độ 0..1 → trượt băng, vạch sáng, bước sáng
  function update() {
    ticking = false;
    if (!wide.matches) return;

    const passed = pinTop - section.getBoundingClientRect().top;
    const p = Math.min(Math.max(passed / length, 0), 1);
    const progress = dotX(0) + p * length;

    track.style.setProperty("--shift", p * maxShift() + "px");
    track.style.setProperty("--progress", progress + "px");

    let reached = 0;
    steps.forEach((step, n) => {
      if (dotX(n) <= progress + 0.5) reached = n;
    });
    highlight(reached);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  // Cuộn trang tới chỗ bước i vừa sáng
  function goTo(i) {
    if (!wide.matches) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    const top = sectionTop - pinTop + (dotX(i) - dotX(0));
    window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
  }

  steps.forEach((step, i) => {
    const btn = step.querySelector("button");
    btn.addEventListener("click", () => goTo(i));
    // Tab tới bước bị che: trình duyệt tự cuộn khung nhìn → trả về 0, cuộn trang thay thế
    btn.addEventListener("focus", () => {
      timeline.scrollLeft = 0;
      if (btn.matches(":focus-visible")) goTo(i);
    });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", layout);
  wide.addEventListener("change", layout);
  // Font tải xong làm chữ đổi cỡ → đo lại cho đúng
  document.fonts?.ready.then(layout);

  highlight(0);
  layout();
}
