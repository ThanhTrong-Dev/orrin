/* ==========================================================
   TRANG CHI TIẾT — HIỆN ĐÚNG SẢN PHẨM ĐÃ BẤM + NÚT BACK
   Đọc ?item=... trên địa chỉ rồi lấy thông tin qua services/api.js.
   Phải chạy TRƯỚC giỏ hàng (cart.js) và gallery (gallery.js) vì 2 module đó
   đọc tên, giá, ảnh từ trang. Trả về sản phẩm đang xem để cart.js bỏ vào giỏ.
   ========================================================== */

import { money } from "../utils/money.js";
import { el } from "../utils/dom.js";
import { getProducts } from "../services/api.js";

// Không phải trang chi tiết thì trả về null
export async function initProductDetail() {
  const kitPage = document.querySelector(".kit");
  if (!kitPage) return null;

  const PRODUCTS = await getProducts();
  const findProduct = (slug) => (Object.hasOwn(PRODUCTS, slug) ? PRODUCTS[slug] : null);
  const asked = new URLSearchParams(location.search).get("item");
  // Không có ?item= → Expert Set (link "Expert Set" ở footer). Có mà không tìm thấy (gõ sai, đã xoá)
  // → về danh sách sản phẩm, trang vẫn đang ẩn nên không chớp
  const slug = asked ?? "expert-set";
  const product = findProduct(slug);
  if (!product) {
    location.replace("shaving-kits.html#tools");
    return null;
  }
  const isSet = product.category === "sets";

  const find = (selector) => document.querySelector(selector);

  // Form chọn màu / số lượng không gửi đi đâu: chặn Enter tải lại trang
  find(".kit__form")?.addEventListener("submit", (event) => event.preventDefault());
  const setText = (selector, text) => { find(selector).textContent = text; };

  // Tên, giá, mô tả
  document.title = `${product.name} – Orrin`;
  setText(".breadcrumb [aria-current]", product.name);
  // Món lẻ: mục giữa của đường dẫn là "Individual Tools" (lưới món lẻ), không phải khối bộ kit
  if (!isSet) {
    const middle = find(".breadcrumb li:nth-child(2) a");
    middle.textContent = "Individual Tools";
    middle.href = "shaving-kits.html#tools";
  }
  setText(".kit__title", product.name);
  setText(".kit__price", money(product.price));
  setText(".kit__text", product.text ?? "");
  find(".kit__text").hidden = !product.text; // món mới chưa có mô tả: không để đoạn trống
  setText(".kit__cart-price", " · " + money(product.price));
  setText(".kit__buy-price", " · " + money(product.price));
  if (product.materials) setText("#kit-materials .accordion__answer", product.materials);
  if (product.pill) setText(".kit__pill", product.pill);
  else find(".kit__pill").remove();
  if (!product.colors) find(".swatches").remove();

  // "Your set" (điện thoại): link sang các bộ khác, rẻ → đắt; bộ mới chủ shop thêm cũng tự có
  const sets = Object.values(PRODUCTS).filter((p) => p.category === "sets").sort((a, b) => a.price - b.price);
  const setPick = find(".set-pick");
  if (isSet && sets.length > 1) {
    const shortName = (p) => p.name.replace(/ Set$/, "");
    setText(".set-pick__label span", "— " + shortName(product));
    find(".set-pick__list").replaceChildren(...sets.map((p) =>
      el("a", { class: "set-pick__opt", href: `kit-detail.html?item=${encodeURIComponent(p.slug)}`, "aria-current": p.slug === slug ? "page" : null },
        el("span", { class: "set-pick__name" }, shortName(p)),
        el("span", { class: "set-pick__price" }, money(p.price)))));
    setPick.hidden = false;
  } else {
    setPick.remove();
  }

  // Menu chỉ sáng "Expert Set" khi đang xem đúng bộ đó
  if (slug !== "expert-set") find(".nav__link[aria-current]")?.removeAttribute("aria-current");

  // Ảnh: ảnh chính + ảnh các món trong bộ
  // Món trong bộ đã bị xoá thì bỏ ảnh đó
  const photos = [product, ...(product.more || []).map(findProduct).filter(Boolean)];
  const mainImg = find(".kit__main > img");
  mainImg.src = product.img;
  mainImg.alt = product.alt;

  if (photos.length > 1) {
    const list = find(".kit__thumbs");
    const sample = list.querySelector("li");
    list.replaceChildren(...photos.map((photo, i) => {
      const li = sample.cloneNode(true);
      const btn = li.querySelector("button");
      const img = li.querySelector("img");
      btn.setAttribute("aria-label", `Photo ${i + 1}: ${photo.alt}`);
      btn.classList.toggle("is-current", i === 0);
      if (i > 0) btn.removeAttribute("aria-current");
      img.src = photo.img;
      img.dataset.alt = photo.alt;
      return li;
    }));
    setText(".kit__count", `01 / 0${photos.length}`);
  } else {
    // Chỉ có 1 ảnh → bỏ mũi tên, số đếm và hàng ảnh nhỏ
    document.querySelectorAll(".kit__arrows, .kit__count, .kit__thumbs").forEach((el) => el.remove());
  }

  // "What's included": món lẻ không có → mở sẵn "Details & materials"
  const includedItem = find("#kit-included").closest(".accordion__item");
  if (product.included) {
    const list = includedItem.querySelector(".check-list");
    const sample = list.querySelector("li");
    list.replaceChildren(...product.included.map((text) => {
      const li = sample.cloneNode(true);
      li.lastChild.textContent = " " + text;
      return li;
    }));
  } else {
    includedItem.remove();
    find("#kit-materials").closest(".accordion__item").classList.add("is-open");
    find("#kit-materials-q").setAttribute("aria-expanded", "true");
  }
  // Chưa có chất liệu (món chủ shop mới thêm): bỏ mục "Details & materials" trống
  if (!product.materials) find("#kit-materials").closest(".accordion__item").remove();

  // Món lẻ không kèm khoá học
  if (!isSet) {
    setText(".kit__note", "Free shipping from $150 ($9 below) · 30-day returns");
    setText("#kit-returns .accordion__answer", "Try it for 30 days. Not for you? Send it back for a full refund.");
  }

  // In the box
  if (product.box) {
    document.querySelectorAll(".box-item").forEach((item, i) => {
      const [photoOf, name, text] = product.box[i];
      const photo = findProduct(photoOf); // món đã xoá: giữ ảnh có sẵn trong HTML
      if (photo) item.querySelector("img").src = photo.img;
      item.querySelector(".box-item__name").textContent = name;
      item.querySelector(".box-item__text").textContent = text;
    });
  } else {
    find(".in-box").remove();
  }

  // Lessons: chỉ giữ bài có dùng bộ này
  if (product.lessons) {
    document.querySelectorAll(".kit-lesson").forEach((lesson) => {
      const num = lesson.querySelector(".kit-lesson__tag").textContent.replace("Lesson ", "");
      if (!product.lessons.includes(num)) lesson.remove();
    });
  } else {
    find(".kit-lessons").remove();
  }

  // Đánh giá hiện có là của Expert Set
  if (!product.reviews) {
    find(".kit__rating").remove();
    find(".reviews").remove();
  }

  // You may also like: trùng sản phẩm đang xem → thay bằng Expert Set
  document.querySelectorAll(".related .product").forEach((card) => {
    const link = card.querySelector(".product__img");
    if (new URL(link.href).searchParams.get("item") !== slug) return;
    const other = PRODUCTS["expert-set"];
    link.href = "kit-detail.html?item=expert-set";
    link.setAttribute("aria-label", "View " + other.name);
    link.querySelector("img").src = other.img;
    card.querySelector(".product__name").textContent = other.name;
    card.querySelector(".product__price").textContent = money(other.price);
    card.querySelector(".product__note").textContent = other.note;
  });

  document.documentElement.classList.remove("page-loading"); // điền xong → hiện trang

  /* --- Nút "‹ Back": về đúng trang, đúng chỗ vừa bấm --- */
  const back = find(".breadcrumb__back");
  const fromOrrin = document.referrer.startsWith(location.origin + "/");
  if (fromOrrin) back.href = document.referrer;
  else if (!isSet) back.href = "shaving-kits.html#tools"; // vào thẳng bằng link → về danh sách sản phẩm

  back.addEventListener("click", (e) => {
    if (!fromOrrin || history.length < 2 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.back(); // trình duyệt tự nhớ vị trí cuộn của trang trước
  });

  // Link nhảy trong trang (vd "312 reviews") không tính là 1 bước, để Back không bị hụt
  document.querySelectorAll("main a[href^='#']:not([data-placeholder])").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      location.replace(link.hash);
    });
  });

  return product;
}
