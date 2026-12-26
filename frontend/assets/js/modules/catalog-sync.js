/* ==========================================================
   ĐỒNG BỘ THẺ SẢN PHẨM VỚI DATABASE (shaving-kits, kit-detail, index, course)
   HTML vẫn giữ thẻ viết sẵn theo Figma (ảnh thẻ riêng cho cửa hàng). Khi trang mở:
   - Thẻ có link kit-detail.html?item=<slug>: cập nhật tên, giá, ghi chú, nhãn, kho từ database;
     món đã xoá (ẩn) thì bỏ thẻ. Ảnh thẻ giữ ảnh Figma, trừ khi chủ shop đã tải ảnh mới lên.
   - Lưới Individual Tools (shaving-kits): thêm thẻ cho món mới, xếp theo thứ tự database
     (= "Most popular"), rồi filter-sort.js đếm, lọc, chia trang trên kết quả này.
   - Thẻ bộ kit (Start With A Set): đủ mọi bộ trong database (bộ mới tự thêm thẻ); hơn 3 bộ thì sets-slider.js biến thành slider.
   - Giá các bộ kit ở bảng giá Home / Course, "From $..." ở bảng so sánh.
   Chạy trước initCart (nút Add to cart đọc tên / giá / ảnh từ thẻ) và initFilterSort.
   ========================================================== */
import { getProducts } from "../services/api.js";
import { el } from "../utils/dom.js";
import { money } from "../utils/money.js";

const SETS = ["foundation-set", "expert-set", "master-set"];

// Slug từ link "kit-detail.html?item=..." (không có item = Expert Set, giống trang chi tiết)
function slugOf(link) {
  if (!link) return null;
  const url = new URL(link.getAttribute("href"), location.href);
  if (!url.pathname.endsWith("/kit-detail.html")) return null;
  return url.searchParams.get("item") || "expert-set";
}

// Ảnh chủ shop tải lên (server) thì dùng; ảnh gốc thì giữ ảnh thẻ theo Figma
const isUpload = (product) => /\/api\/images\/\d+$/.test(product.img);

// Thẻ cho món chưa có trong HTML (cùng cấu trúc với thẻ viết sẵn)
function newCard(slug, p) {
  return el("li", { class: "product" },
    el("a", { href: `kit-detail.html?item=${slug}`, class: "product__img", "aria-label": `View ${p.name}` },
      el("img", { src: p.img, alt: p.alt ?? "", loading: "lazy" })),
    el("div", { class: "product__info" },
      el("h3", { class: "product__name" }),
      el("p", { class: "product__price" }),
      el("p", { class: "product__note" })),
    el("button", { class: "btn-line product__btn", type: "button" }, "Add to cart"));
}

// Thẻ cho bộ kit mới (cùng cấu trúc với 3 thẻ viết sẵn).
// Dòng nhỏ = ghi chú (note), dòng mô tả = description của sản phẩm.
function newSetCard(slug, p) {
  const href = `kit-detail.html?item=${slug}`;
  return el("article", { class: "set-card" },
    el("a", { href, class: "set-card__img", "aria-label": `View ${p.name}` },
      el("img", { src: p.img, alt: p.alt ?? "", loading: "lazy" })),
    el("div", { class: "set-card__info" },
      el("div", { class: "set-card__row" },
        el("h3", { class: "set-card__name" }),
        el("p", { class: "set-card__price" })),
      el("p", { class: "set-card__tagline" }, p.note ?? ""),
      el("p", { class: "set-card__text" }, p.text ?? "")),
    el("a", { href, class: "btn-line set-card__btn" }, "View set"));
}

// Điền tên, giá, nhãn, ảnh tải lên vào 1 thẻ bộ kit
function fillSetCard(card, p) {
  const link = card.querySelector(".set-card__img");
  link.setAttribute("aria-label", `View ${p.name}`);
  const img = link.querySelector("img");
  if (isUpload(p) && img.getAttribute("src") !== p.img) {
    img.src = p.img;
    img.alt = p.alt ?? p.name;
  }
  let pill = link.querySelector(".pill");
  if (p.pill) {
    if (!pill) link.append(pill = el("span", { class: "pill" }));
    pill.textContent = p.pill;
  } else pill?.remove();
  card.querySelector(".set-card__name").textContent = p.name;
  card.querySelector(".set-card__price").textContent = money(p.price);
}

// Điền dữ liệu database vào 1 thẻ .product
function fillCard(card, slug, p) {
  card.dataset.slug = slug;
  card.dataset.category = p.category;
  card.dataset.price = String(p.price);
  card.dataset.stock = p.stock > 0 ? "in" : "out";
  const link = card.querySelector(".product__img");
  link.setAttribute("aria-label", `View ${p.name}`);
  const img = link.querySelector("img");
  if (isUpload(p) && img.getAttribute("src") !== p.img) {
    img.src = p.img;
    img.alt = p.alt ?? p.name;
  }
  // Nhãn trên ảnh: có trong database thì hiện đúng chữ, không có thì bỏ
  let pill = link.querySelector(".pill");
  if (p.pill) {
    if (!pill) link.append(pill = el("span", { class: "pill" }));
    pill.textContent = p.pill;
  } else pill?.remove();
  card.querySelector(".product__name").textContent = p.name;
  card.querySelector(".product__price").textContent = money(p.price);
  const note = card.querySelector(".product__note");
  if (note) note.textContent = p.note ?? "";
  // Hết hàng: nút không bấm được, ghi rõ "Sold out"
  const btn = card.querySelector(".product__btn");
  if (btn) {
    btn.disabled = p.stock === 0;
    btn.textContent = p.stock === 0 ? "Sold out" : "Add to cart";
  }
}

export async function initCatalogSync() {
  const cards = [...document.querySelectorAll(".product")].filter((card) => slugOf(card.querySelector(".product__img")));
  const setCards = [...document.querySelectorAll(".set-card")];
  const plans = [...document.querySelectorAll(".plan")];
  const comparePrice = document.querySelector(".compare__price");
  if (!cards.length && !setCards.length && !plans.length && !comparePrice) return;

  // Trang không cần server (Home, Course): server tắt thì giữ giá viết sẵn, không báo lỗi
  const needsServer = Boolean(document.querySelector("#tools .products__grid, .kit"));
  let products;
  try {
    products = await getProducts();
  } catch (err) {
    if (needsServer) throw err;
    return;
  }

  // Thẻ sản phẩm lẻ (lưới cửa hàng, "You may also like", giỏ hàng gợi ý...)
  cards.forEach((card) => {
    const slug = slugOf(card.querySelector(".product__img"));
    if (products[slug]) fillCard(card, slug, products[slug]);
    else card.remove(); // đã xoá
  });

  // Lưới Individual Tools: đủ mọi món lẻ, theo thứ tự database
  const grid = document.querySelector("#tools .products__grid");
  if (grid) {
    const existing = new Map([...grid.querySelectorAll(".product")].map((card) => [card.dataset.slug, card]));
    const ordered = Object.entries(products)
      .filter(([, p]) => p.category !== "sets")
      .map(([slug, p]) => {
        const card = existing.get(slug) ?? newCard(slug, p);
        fillCard(card, slug, p);
        return card;
      });
    grid.replaceChildren(...ordered);
    document.documentElement.classList.remove("page-loading"); // đã khớp database → hiện trang
  }

  // Thẻ bộ kit (Start With A Set): đủ mọi bộ trong database, theo thứ tự database.
  // 3 bộ gốc giữ thẻ viết sẵn (ảnh, dòng mô tả theo Figma); bộ mới thì tạo thẻ.
  const setGrid = document.querySelector(".sets__grid");
  if (setGrid) {
    const existing = new Map(setCards.map((card) => [slugOf(card.querySelector(".set-card__img")), card]));
    const ordered = Object.entries(products)
      .filter(([, p]) => p.category === "sets")
      .map(([slug, p]) => {
        const card = existing.get(slug) ?? newSetCard(slug, p);
        fillSetCard(card, p);
        return card;
      });
    setGrid.replaceChildren(...ordered);
  }

  // Bảng giá Home / Course: giá theo nút "Choose ..." của từng gói
  plans.forEach((plan) => {
    const p = products[slugOf(plan.querySelector(".plan__btn"))];
    if (p) plan.querySelector(".plan__amount").textContent = money(p.price);
  });

  // "(From $199)": giá bộ rẻ nhất (chỉ đổi phần chữ, giữ 2 dấu ngoặc)
  const setPrices = SETS.map((slug) => products[slug]?.price).filter((price) => price != null);
  if (comparePrice && setPrices.length) {
    const text = [...comparePrice.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.includes("From"));
    if (text) text.textContent = `From ${money(Math.min(...setPrices))}`;
  }
}
