/* ==========================================================
   TRANG SHAVING KITS — BỘ LỌC + PHÂN TRANG
   - Mỗi nhóm chỉ chọn được 1 ô; bấm lại ô đang chọn thì bỏ chọn (Category về All).
   - Khác nhóm: phải đúng cả hai (Razors và dưới $50).
   - "All" luôn được tick khi không chọn loại nào.
   - ?category=razors (link "Shop now" ở trang chủ) → mở trang đã chọn sẵn loại đó.
   ========================================================== */

import { reduceMotion } from "../utils/motion.js";

export function initFilterSort() {
  const filters = document.querySelector(".filters");

  if (!filters) return;

  const PER_PAGE = 9;  // số sản phẩm mỗi trang
  const MIN_PAGES = 3; // chưa đủ sản phẩm vẫn giữ 3 trang (trang trống hiện "coming soon")

  const tools = document.querySelector("#tools");
  const products = [...tools.querySelectorAll(".product")];
  const boxes = [...filters.querySelectorAll(".filters__box")];
  const allBox = boxes.find((box) => box.value === "all");
  const categoryBoxes = boxes.filter((box) => box.name === "category" && box !== allBox);
  const countText = tools.querySelector(".store-head__count");
  const emptyText = tools.querySelector(".products__empty");
  const pagination = tools.querySelector(".pagination");
  // HTML có sẵn nút trang 1–3; nhiều sản phẩm hơn (chủ shop thêm món) thì thêm nút 4, 5...
  const numbered = pagination.querySelectorAll(".pagination__page");
  for (let n = numbered.length + 1; n <= Math.ceil(products.length / PER_PAGE); n++) {
    const link = numbered[numbered.length - 1].cloneNode(true);
    link.dataset.page = String(n);
    link.textContent = String(n);
    link.classList.remove("is-current");
    link.removeAttribute("aria-current");
    pagination.querySelector('[data-page="next"]').before(link);
  }
  const pageLinks = [...pagination.querySelectorAll("[data-page]")];
  const showBtn = filters.querySelector(".filters__show .btn-lime__label"); // nút "Show N tools" (điện thoại)
  let page = 1;
  let pages = 1;

  // Sản phẩm có khớp với 1 ô lọc không
  function matches(product, box) {
    if (box.value === "all") return true;
    if (box.name === "price") {
      // Giá có thể lẻ (24.50) nên so bằng < / >, không dùng khoảng số nguyên
      const price = Number(product.dataset.price);
      if (box.value === "under-50") return price < 50;
      if (box.value === "over-100") return price > 100;
      return price >= 50 && price <= 100; // "50-100"
    }
    return product.dataset[box.name] === box.value; // data-category / data-stock
  }

  function render() {
    const ticked = boxes.filter((box) => box.checked);
    const filtering = ticked.some((box) => box !== allBox);

    const found = products.filter((product) =>
      ["category", "price", "stock"].every((group) => {
        const inGroup = ticked.filter((box) => box.name === group);
        return inGroup.length === 0 || inGroup.some((box) => matches(product, box));
      })
    );

    pages = Math.max(Math.ceil(found.length / PER_PAGE), filtering ? 1 : MIN_PAGES);
    page = Math.min(page, pages);

    // Chỉ hiện sản phẩm thuộc trang đang xem
    const visible = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    products.forEach((product) => { product.hidden = !visible.includes(product); });

    countText.textContent = found.length + (found.length === 1 ? " product" : " products");
    if (showBtn) showBtn.textContent = `Show ${found.length} ${found.length === 1 ? "tool" : "tools"}`;
    emptyText.hidden = visible.length > 0;
    emptyText.textContent = filtering ? "No products match these filters." : "More tools coming soon.";

    // Nút trang: ẩn trang thừa, đánh dấu trang đang xem, mờ Previous / Next khi hết đường
    pagination.hidden = pages === 1;
    pageLinks.forEach((link) => {
      const to = link.dataset.page;
      if (to === "prev" || to === "next") {
        link.setAttribute("aria-disabled", String(to === "prev" ? page === 1 : page === pages));
        return;
      }
      const current = Number(to) === page;
      link.hidden = Number(to) > pages;
      link.classList.toggle("is-current", current);
      if (current) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  // Số sau mỗi ô = số sản phẩm thật (chỉ nhóm Category có ô số, theo Figma)
  boxes.forEach((box) => {
    const total = products.filter((product) => matches(product, box)).length;
    const count = box.closest(".filters__option").querySelector(".filters__count");
    if (count) count.textContent = String(total);

    box.addEventListener("change", () => {
      // Mỗi nhóm chỉ chọn 1 ô: chọn ô mới thì bỏ ô cũ cùng nhóm
      if (box.checked) {
        boxes.forEach((other) => { if (other !== box && other.name === box.name) other.checked = false; });
      }
      allBox.checked = !categoryBoxes.some((other) => other.checked);
      page = 1;
      render();
    });
  });

  // 2 nút Clear all: đầu khung (máy tính) và đáy khung (điện thoại)
  filters.querySelectorAll(".filters__clear").forEach((btn) => {
    btn.addEventListener("click", () => {
      boxes.forEach((box) => { box.checked = box === allBox; });
      page = 1;
      render();
    });
  });

  // Mở / đóng từng nhóm lọc
  filters.querySelectorAll(".filters__name").forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".filters__sign").textContent = open ? "–" : "+";
      btn.closest(".filters__group").classList.toggle("filters__group--open", open);
      btn.nextElementSibling.hidden = !open;
    });
  });

  // Điện thoại: nút "Filters" mở khung lọc phủ kín màn hình (CSS ẩn khung khi chưa có .is-open).
  // Đóng bằng nút X, nút "Show N tools" hoặc phím Esc; lúc mở thì khoá cuộn trang.
  const toggle = tools.querySelector(".filters-toggle");
  const isSheetOpen = () => filters.classList.contains("is-open");

  // Khoá (inert) mọi thứ ngoài khung lọc để phím Tab không chạy ra sản phẩm phía sau
  function lockOutside(lock) {
    for (let node = filters; node.parentElement && node !== document.body; node = node.parentElement) {
      [...node.parentElement.children].forEach((sibling) => {
        if (sibling !== node && sibling.tagName !== "SCRIPT") sibling.inert = lock;
      });
    }
  }

  function setSheet(open) {
    if (!toggle) return;
    toggle.setAttribute("aria-expanded", String(open));
    filters.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    lockOutside(open);
    if (open) filters.querySelector(".filters__close").focus();
  }

  function closeSheet(scrollToGrid) {
    setSheet(false);
    toggle.focus({ preventScroll: true });
    if (scrollToGrid) tools.querySelector(".products").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (toggle) {
    toggle.addEventListener("click", () => setSheet(true));
    filters.querySelector(".filters__close").addEventListener("click", () => closeSheet(false));
    filters.querySelector(".filters__show").addEventListener("click", () => closeSheet(true));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isSheetOpen()) closeSheet(false);
    });
    // Xoay / phóng to lên màn lớn lúc đang mở → đóng để không kẹt khoá cuộn
    window.matchMedia("(min-width: 768px)").addEventListener("change", (e) => {
      if (e.matches && isSheetOpen()) setSheet(false);
    });
  }

  pageLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const to = link.dataset.page;
      const next = to === "prev" ? page - 1 : to === "next" ? page + 1 : Number(to);
      if (next < 1 || next > pages || next === page) return;
      page = next;
      render();
      tools.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  /* --- Sort by: bấm nút → hiện danh sách, chọn 1 cách sắp xếp --- */
  const sortBtn = tools.querySelector(".sort-btn");
  const sortMenu = tools.querySelector(".sort__menu");
  const sortValue = sortBtn.querySelector(".sort-btn__value");
  const grid = tools.querySelector(".products__grid");
  const popularOrder = [...products]; // thứ tự gốc trong HTML = "Most popular"
  const price = (product) => Number(product.dataset.price);

  function setSortMenu(open) {
    sortMenu.hidden = !open;
    sortBtn.setAttribute("aria-expanded", String(open));
  }

  sortBtn.addEventListener("click", () => setSortMenu(sortMenu.hidden));

  sortMenu.querySelectorAll("[data-sort]").forEach((option) => {
    option.addEventListener("click", () => {
      const how = option.dataset.sort;
      const sorted = [...popularOrder];
      if (how === "low") sorted.sort((a, b) => price(a) - price(b));
      if (how === "high") sorted.sort((a, b) => price(b) - price(a));

      products.splice(0, products.length, ...sorted); // bộ lọc + phân trang dùng thứ tự mới
      grid.append(...sorted);                           // đổi thứ tự thẻ trên trang

      sortMenu.querySelectorAll("[data-sort]").forEach((other) => {
        other.setAttribute("aria-pressed", String(other === option));
      });
      sortValue.textContent = option.textContent;
      setSortMenu(false);
      sortBtn.focus();
      page = 1;
      render();
    });
  });

  // Bấm ra ngoài hoặc nhấn Esc → đóng danh sách
  document.addEventListener("click", (e) => {
    if (!sortMenu.hidden && !e.target.closest(".sort")) setSortMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sortMenu.hidden) {
      setSortMenu(false);
      sortBtn.focus();
    }
  });

  // Mở từ link có ?category=... (vd "Shop now" ở trang chủ) → chọn sẵn loại đó
  const fromUrl = categoryBoxes.find((box) => box.value === new URLSearchParams(location.search).get("category"));
  if (fromUrl) {
    boxes.forEach((box) => { if (box.name === "category") box.checked = box === fromUrl; });
  }

  render();
  window.addEventListener("pageshow", render); // Back về trang: trình duyệt có thể nhớ các ô đã tick
}
