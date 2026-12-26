/* =========================================================
   SLIDER BỘ KIT (Shaving Kits → Start With A Set)
   - Tối đa 3 bộ: giữ lưới 3 cột như Figma, không làm gì.
   - Hơn 3 bộ (chủ shop thêm bộ mới): lưới thành dải trượt ngang, mỗi lần thấy 3 thẻ
     Trượt bằng nút ← →, vuốt / trackpad, hoặc nắm kéo bằng chuột.
   - Điện thoại (≤767px): theo Figma, CSS xếp các bộ dọc như cũ, không trượt.
   - Dùng cuộn ngang có sẵn của trình duyệt + scroll-snap (thẻ luôn dừng ngay mép),
     nên vuốt trên điện thoại mượt như cuộn bình thường.
   - Gọi sau initCatalogSync (lúc đó lưới đã đủ mọi bộ trong database).
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initSetsSlider() {
  const grid = document.querySelector(".sets__grid");
  const arrows = document.querySelector(".sets__arrows");
  if (!grid || !arrows || grid.children.length <= 3) return;

  const prev = arrows.querySelector("[data-sets-prev]");
  const next = arrows.querySelector("[data-sets-next]");
  const behavior = reduceMotion ? "auto" : "smooth";

  grid.classList.add("is-slider");
  grid.setAttribute("role", "region");
  grid.setAttribute("aria-label", "Sets, scroll sideways for more");
  grid.tabIndex = 0; // dùng phím ← → để cuộn khi đang chọn dải thẻ
  arrows.hidden = false;

  // 1 bước = bề ngang 1 thẻ + khoảng cách giữa 2 thẻ
  const step = () => {
    const [a, b] = grid.children;
    return b.offsetLeft - a.offsetLeft;
  };

  // Mờ nút khi đã tới đầu / cuối dải
  const update = () => {
    const max = grid.scrollWidth - grid.clientWidth;
    prev.disabled = grid.scrollLeft <= 1;
    next.disabled = grid.scrollLeft >= max - 1;
  };

  prev.addEventListener("click", () => grid.scrollBy({ left: -step(), behavior }));
  next.addEventListener("click", () => grid.scrollBy({ left: step(), behavior }));
  grid.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();

  // Nắm kéo bằng chuột (cảm ứng / trackpad đã cuộn sẵn, không cần)
  let startX = 0;
  let startLeft = 0;
  let moved = 0;
  let dragging = false;

  grid.addEventListener("pointerdown", (event) => {
    moved = 0;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragging = true;
    startX = event.clientX;
    startLeft = grid.scrollLeft;
  });

  grid.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - startX;
    if (!moved && Math.abs(dx) < 5) return; // rung tay khi bấm thì vẫn là bấm
    if (!moved) {
      grid.classList.add("is-dragging"); // tắt snap lúc kéo để thẻ bám theo chuột
      grid.setPointerCapture(event.pointerId);
    }
    moved = Math.abs(dx);
    grid.scrollLeft = startLeft - dx;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    if (!moved) return;
    // Thả ra: trượt tới thẻ gần nhất theo hướng vừa kéo
    const s = step();
    const target = Math.round(grid.scrollLeft / s) * s;
    grid.classList.remove("is-dragging");
    grid.scrollLeft = grid.scrollLeft; // giữ chỗ trước khi bật lại snap
    grid.scrollTo({ left: target, behavior });
  };
  grid.addEventListener("pointerup", endDrag);
  grid.addEventListener("pointercancel", endDrag);

  // Vừa kéo xong thì không tính là bấm vào thẻ (khỏi mở trang chi tiết ngoài ý muốn)
  grid.addEventListener("click", (event) => {
    if (moved) {
      event.preventDefault();
      event.stopPropagation();
      moved = 0;
    }
  }, true);
  grid.addEventListener("dragstart", (event) => event.preventDefault());
}
