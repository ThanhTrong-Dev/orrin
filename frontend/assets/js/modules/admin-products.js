/* ==========================================================
   ADMIN PRODUCTS (admin-products.html)
   - Bảng tất cả sản phẩm (đọc qua getProducts, giống trang cửa hàng)
   - Chip lọc theo loại (chỉ chọn 1), ô tìm theo tên / ghi chú
   - Edit → admin-product.html?item=<slug>. Delete: bản xem thử, không xoá thật
   ========================================================== */
import { getProducts } from "../services/api.js";
import { el } from "../utils/dom.js";
import { CATEGORIES, PREVIEW_NOTE, stockState, tag, toast, usd } from "../utils/admin.js";

export async function initAdminProducts() {
  const body = document.querySelector("[data-products-rows]");
  if (!body) return;

  const products = Object.entries(await getProducts());
  const chips = document.querySelector("[data-products-chips]");
  const search = document.querySelector("[data-products-search]");
  const empty = document.querySelector("[data-products-empty]");
  let category = "all";

  const low = products.filter(([, p]) => stockState(p).key === "low").length;
  document.querySelector("[data-products-sub]").textContent =
    `${products.length} products` + (low ? `, ${low} running low` : "");

  // Chip: All + từng loại, kèm số món
  const count = (key) => products.filter(([, p]) => key === "all" || p.category === key).length;
  const chipBtns = [["all", "All"], ...Object.entries(CATEGORIES)].map(([key, label]) =>
    el("button", { class: "admin-chip", type: "button", "aria-pressed": String(key === category), "data-category": key },
      `${label} (${count(key)})`));
  chips.replaceChildren(...chipBtns);

  chipBtns.forEach((btn) => btn.addEventListener("click", () => {
    category = btn.dataset.category;
    chipBtns.forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
    render();
  }));
  search.addEventListener("input", render);

  function render() {
    const words = search.value.trim().toLowerCase();
    const rows = products
      .filter(([, p]) => category === "all" || p.category === category)
      .filter(([, p]) => !words || `${p.name} ${p.note}`.toLowerCase().includes(words))
      .map(([slug, p]) => row(slug, p));
    body.replaceChildren(...rows);
    empty.hidden = rows.length > 0;
  }

  function row(slug, p) {
    const state = stockState(p);
    const edit = `admin-product.html?item=${slug}`;
    const del = el("button", { class: "admin-link", type: "button", "aria-label": `Delete ${p.name}` }, "Delete");
    del.addEventListener("click", () => toast(`${PREVIEW_NOTE} “${p.name}” was not deleted.`));
    return el("tr", {},
      el("td", {}, el("div", { class: "admin-product-cell" },
        el("img", { class: "admin-thumb", src: p.img, alt: "", width: 52, height: 52, loading: "lazy" }),
        el("div", { class: "admin-info" },
          el("a", { href: edit }, p.name),
          el("span", { class: "admin-info__sub" }, p.note)))),
      el("td", { class: "is-muted" }, CATEGORIES[p.category]),
      el("td", {}, usd(p.price)),
      el("td", {}, String(p.stock)),
      el("td", {}, tag(state.key, state.label)),
      el("td", {}, el("div", { class: "admin-actions" },
        el("a", { class: "admin-link", href: edit, "aria-label": `Edit ${p.name}` }, "Edit"),
        del)));
  }

  render();
}
