/* =========================================================
   HIỆU ỨNG: CÁC ITEM TRONG SECTION TRƯỢT LÊN KHI CUỘN TỚI
   - Chỉ trượt các item bên trong (nhãn, heading, đoạn văn, nút, thẻ...), không trượt cả section.
   - Section: thẳng trong <main> (Home không có <main>: thẳng trong <body>), bỏ phần đầu trang
     và phần có hiệu ứng cuộn riêng (Outcomes ghim khi cuộn, Process).
   - Tìm item: đi xuống tối đa 3 tầng; khối bọc nhiều con thì tách ra từng con,
     còn heading / đoạn văn / ảnh / thẻ / khối đặc biệt (carousel, bảng, bộ lọc...) giữ nguyên một item.
     Khối có con nằm "absolute" (vd nút play đè lên ảnh) cũng giữ nguyên, để không trượt lệch nhau.
   - Trong mỗi section, item lần lượt trượt theo thứ tự, cách nhau STEP ms. Hàng chờ nối tiếp giữa các đợt
     (vd heading vào trước, thẻ vào sau một chút vẫn chờ tới lượt), không đếm lại từ 0 mỗi đợt.
   - Item đã thấy sẵn lúc mở trang thì không ẩn (khỏi nháy). Item dưới màn hình ẩn ngay lập tức,
     khung hình sau mới bật hiệu ứng (nếu bật cùng lúc, item sẽ mờ dần từ hiện → ẩn lúc mở trang).
   - Trượt xong thì gỡ class, để hiệu ứng hover / transition riêng của item chạy lại như cũ.
   - "Giảm chuyển động" hoặc trình duyệt cũ: không làm gì.
   - Gọi sau khi dữ liệu đã tải (trang Shaving Kits ẩn <main> lúc chờ).
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

const STEP = 90; // ms giữa 2 item liền nhau
const DURATION = 700; // ms, khớp với scroll-fade.css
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

const MAX_DELAY = 700; // ms, item không bao giờ phải chờ lâu hơn
const MIN_STEP = 30; // đợt dài thì nén nhịp lại, nhưng không để 2 item trùng giờ
const nextSlot = new Map(); // section → thời điểm (performance.now) item kế tiếp của section được bắt đầu

// Độ trễ cho các item của 1 section vừa vào màn hình (đã xếp theo thứ tự trong trang):
// nối sau item trước của cùng section; đợt dài thì nén nhịp để cả đợt xong trong MAX_DELAY.
// Mỗi section một hàng chờ: cuộn nhanh qua nhiều section không làm section sau phải chờ.
function delaysFor(section, count) {
  const now = performance.now();
  const base = Math.min(Math.max((nextSlot.get(section) ?? 0) - now, 0), MAX_DELAY - STEP);
  const step = count > 1 ? Math.max(MIN_STEP, Math.min(STEP, (MAX_DELAY - base) / (count - 1))) : STEP;
  const delays = Array.from({ length: count }, (_, i) => Math.round(base + i * step));
  nextSlot.set(section, now + delays.at(-1) + step);
  return delays;
}

function finish(el) {
  if (el.classList.contains("reveal--wait")) return; // chưa tới lượt hiện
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
    const batch = entries
      .filter((entry) => entry.isIntersecting)
      .map((entry) => entry.target)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const bySection = new Map(); // không dùng Map.groupBy: Safari < 17.4 chưa có
    batch.forEach((el) => {
      const section = el.closest("section");
      bySection.set(section, [...(bySection.get(section) ?? []), el]);
    });
    const delayOf = new Map();
    bySection.forEach((els, section) => {
      delaysFor(section, els.length).forEach((delay, i) => delayOf.set(els[i], delay));
    });
    batch.forEach((el) => {
      observer.unobserve(el);
      const delay = delayOf.get(el);
      if (!el.classList.contains("reveal")) {
        el.classList.add("reveal");
        void el.offsetWidth; // áp trạng thái ẩn trước, rồi mới trượt
      }
      el.style.transitionDelay = `${delay}ms`;
      el.classList.remove("reveal--wait");
      // transitionend có thể không tới (tab ẩn...), nên hẹn giờ dự phòng
      const done = () => finish(el);
      el.addEventListener("transitionend", (e) => { if (e.target === el) done(); }, { once: true });
      setTimeout(done, delay + DURATION + 100);
    });
  }, { rootMargin: "0px 0px -4% 0px" });

  // Ẩn ngay (chưa có transition), khung hình sau mới gắn transition
  hidden.forEach((el) => el.classList.add("reveal--wait"));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    hidden.forEach((el) => {
      if (el.classList.contains("reveal--wait")) el.classList.add("reveal");
    });
  }));
  hidden.forEach((el) => observer.observe(el));
}
