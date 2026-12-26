/* =========================================================
   HIỆU ỨNG: CÁC ITEM TRONG SECTION TRƯỢT LÊN KHI CUỘN TỚI
   - Chỉ trượt các item bên trong (nhãn, heading, đoạn văn, nút, thẻ...), không trượt cả section.
   - Section: thẳng trong <main> (Home không có <main>: thẳng trong <body>), bỏ phần đầu trang
     và phần có hiệu ứng cuộn riêng (Outcomes ghim khi cuộn, Process).
   - Tìm item: đi xuống tối đa 3 tầng; khối bọc nhiều con thì tách ra từng con,
     còn heading / đoạn văn / ảnh / thẻ / khối đặc biệt (carousel, bảng, bộ lọc...) giữ nguyên một item.
     Khối có con nằm "absolute" (vd nút play đè lên ảnh) cũng giữ nguyên, để không trượt lệch nhau.
   - Các item vào màn hình cùng lúc thì lần lượt trượt theo thứ tự trong trang, cách nhau STEP ms.
   - Item đã thấy sẵn lúc mở trang thì không ẩn (khỏi nháy).
   - Trượt xong thì gỡ class, để hiệu ứng hover / transition riêng của item chạy lại như cũ.
   - "Giảm chuyển động" hoặc trình duyệt cũ: không làm gì.
   - Gọi sau khi dữ liệu đã tải (trang Shaving Kits ẩn <main> lúc chờ).
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

const STEP = 90; // ms giữa 2 item vào cùng lúc
const MAX_STEPS = 5; // nhiều item hơn thì các item sau dùng chung độ trễ cuối, khỏi chờ lâu
const DURATION = 800; // ms, khớp với scroll-fade.css
const MAX_DEPTH = 3;

// Giữ nguyên là một item, không tách vào trong
const WHOLE = "h1, h2, h3, h4, h5, h6, p, img, picture, video, a, button, article, li, figure, blockquote, table, form, aside, nav, dl > div, .carousel, .accordion__item, .mentors__cell";

const isPlaced = (el) => {
  const pos = getComputedStyle(el).position;
  return pos === "absolute" || pos === "fixed" || pos === "sticky";
};

// Gom item của một khối (đệ quy)
function collect(parent, depth, items) {
  [...parent.children].forEach((child) => {
    if (isPlaced(child)) return; // ảnh nền, nút đè... không trượt
    const rect = child.getBoundingClientRect();
    if (!rect.width || !rect.height) return; // đang ẩn
    const kids = [...child.children];
    const split = depth < MAX_DEPTH && !child.matches(WHOLE) && kids.length > 1 && !kids.some(isPlaced);
    if (split) collect(child, depth + 1, items);
    else items.push(child);
  });
}

function finish(el) {
  el.classList.remove("reveal");
  el.style.removeProperty("transition-delay");
}

export function initScrollFade() {
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const sections = [...document.querySelectorAll("main > section, body > section")]
    .slice(1) // phần đầu trang (hero) luôn hiện ngay
    .filter((section) => !section.matches("[data-outcomes], .process"));

  const items = [];
  sections.forEach((section) => collect(section, 1, items));
  const hidden = items.filter((el) => el.getBoundingClientRect().top >= window.innerHeight);
  if (!hidden.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries
      .filter((entry) => entry.isIntersecting)
      .map((entry) => entry.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .forEach((el, i) => {
        observer.unobserve(el);
        const delay = Math.min(i, MAX_STEPS) * STEP;
        el.style.transitionDelay = `${delay}ms`;
        el.classList.remove("reveal--wait");
        // transitionend có thể không tới (tab ẩn...), nên hẹn giờ dự phòng
        const done = () => finish(el);
        el.addEventListener("transitionend", (e) => { if (e.target === el) done(); }, { once: true });
        setTimeout(done, delay + DURATION + 100);
      });
  }, { rootMargin: "0px 0px -8% 0px" });

  hidden.forEach((el) => {
    el.classList.add("reveal", "reveal--wait");
    observer.observe(el);
  });
}
