/* ==========================================================
   GIỎ HÀNG: icon trên nav, bảng giỏ trượt từ bên phải, các nút "Add to cart"
   Dữ liệu và cách tính tiền nằm ở services/cart.js.
   ========================================================== */

import { readCart, addToCart, putInCart, countItems, getTotals, refreshCart, MAX_QTY, FREE_SHIP_FROM } from "../services/cart.js";
import { renderCartLines, listenCartLines } from "./cart-lines.js";
import { money } from "../utils/money.js";
import { el } from "../utils/dom.js";
import { getProducts } from "../services/api.js";
import { reduceMotion } from "../utils/motion.js";

// pageProduct: sản phẩm đang xem ở trang chi tiết (null ở các trang khác)
export function initCart(pageProduct) {
  const cartBtn = document.querySelector(".nav__cart");
  if (!cartBtn) return;

  const cartCount = cartBtn.querySelector(".nav__cart-count");
  cartBtn.setAttribute("aria-haspopup", "dialog");

  // Bảng giỏ hàng tạo bằng code để các trang khỏi phải chép lại HTML
  const drawer = buildDrawer();
  document.body.append(drawer);

  const list = drawer.querySelector(".cart__list");
  const title = drawer.querySelector(".cart__title");
  const slot = (name) => drawer.querySelector(`[data-cart='${name}']`);

  // 2 món gợi ý khi giỏ trống. Giá viết sẵn chỉ để hiện ngay; mở giỏ thì lấy tên / giá thật
  // từ database (món đã xoá hoặc hết hàng thì ẩn gợi ý đó)
  const popular = [
    { slug: "expert-set", color: "Black", name: "Expert Set", note: "Black strop", price: 289, qty: 1, img: "assets/images/shop/master-set-large.png" },
    { slug: "straight-razor", name: "5/8\" Straight Razor", note: "Carbon steel", price: 119, qty: 1, img: "assets/images/shop/razor-small.jpg" },
  ];
  const popularRows = popular.map((item) => {
    const add = el("button", { class: "text-link", type: "button", "aria-label": `Add ${item.name} to cart` }, "Add");
    const li = el("li", { class: "cart-line cart-line--small" },
      el("div", { class: "cart-line__img" }, el("img", { alt: "", src: item.img })),
      el("div", { class: "cart-line__info" },
        el("p", { class: "cart-line__name" }, item.name),
        el("p", { class: "cart-line__note" }, money(item.price))),
      add);
    add.addEventListener("click", () => {
      addToCart({ ...item });
      title.focus(); // nút "Add" vừa biến mất → đưa con trỏ lên tiêu đề
    });
    drawer.querySelector(".cart__popular").append(li);
    return li;
  });

  let popularSynced = false;
  async function syncPopular() {
    if (popularSynced) return;
    popularSynced = true;
    try {
      const products = await getProducts();
      refreshCart(products); // món trong giỏ: giá / tên mới nhất, bỏ món đã xoá hoặc hết hàng
      popular.forEach((item, i) => {
        const p = products[item.slug];
        popularRows[i].hidden = !p || p.stock === 0;
        if (!p) return;
        item.name = p.name;
        item.price = p.price;
        popularRows[i].querySelector(".cart-line__name").textContent = p.name;
        popularRows[i].querySelector(".cart-line__note").textContent = money(p.price);
      });
    } catch {
      popularSynced = false; // server tắt: giữ gợi ý viết sẵn, lần mở sau thử lại
    }
  }

  function renderCart() {
    const cart = readCart();
    const count = countItems(cart);
    const { subtotal, shipping } = getTotals(cart);

    cartCount.textContent = count > 99 ? "99+" : count;
    cartCount.hidden = count === 0; // giỏ trống: chỉ hiện icon như Figma
    cartBtn.setAttribute("aria-label", `Cart, ${count} ${count === 1 ? "item" : "items"}`);

    title.textContent = `Cart (${count})`;
    drawer.querySelector(".cart__filled").hidden = count === 0;
    drawer.querySelector(".cart__empty").hidden = count > 0;
    renderCartLines(list);
    if (count === 0 && drawer.open && document.activeElement === document.body) title.focus();

    slot("shipping").textContent = shipping === 0 ? "Free" : `${money(shipping)} · free from ${money(FREE_SHIP_FROM)}`;
    slot("subtotal").textContent = money(subtotal);
    slot("checkout").textContent = `Checkout · ${money(subtotal + shipping)}`;
  }

  function openCart() {
    // Khoá cuộn trang phía sau; bù đúng bề rộng thanh cuộn để trang không bị giật ngang
    document.body.style.paddingRight = window.innerWidth - document.documentElement.clientWidth + "px";
    document.body.classList.add("menu-open");
    drawer.showModal(); // <dialog> tự giữ phím Tab ở trong bảng
    syncPopular();
    title.focus();
  }

  function closeCart() {
    if (!drawer.open || drawer.classList.contains("is-closing")) return;
    drawer.classList.add("is-closing"); // CSS trượt bảng ra ngoài rồi mới đóng thật
    setTimeout(() => drawer.close(), reduceMotion ? 0 : 280);
  }

  drawer.addEventListener("close", () => {
    drawer.classList.remove("is-closing");
    document.body.classList.remove("menu-open");
    document.body.style.paddingRight = "";
  });
  drawer.addEventListener("cancel", (e) => { // phím Esc
    e.preventDefault();
    closeCart();
  });
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) closeCart(); // bấm ra vùng tối bên ngoài
  });
  drawer.querySelector(".cart__close").addEventListener("click", closeCart);
  drawer.querySelector(".cart__browse").addEventListener("click", closeCart);
  cartBtn.addEventListener("click", openCart);

  listenCartLines(list);
  document.addEventListener("cart:change", renderCart);
  window.addEventListener("pageshow", renderCart); // bấm nút Back của trình duyệt → cập nhật lại
  renderCart();

  // Từ checkout bấm "Back to cart" (…#cart) → mở sẵn bảng giỏ hàng
  if (location.hash === "#cart") {
    history.replaceState(null, "", location.pathname);
    openCart();
  }

  /* --- Các nút "Add to cart" --- */

  // Cho người dùng thấy số vừa tăng: nav đang nấp thì trượt xuống, số nảy nhẹ
  function showAdded() {
    document.querySelector(".nav")?.classList.remove("is-hidden");
    if (reduceMotion) return;
    cartCount.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }],
      { duration: 300, easing: "ease-out" }
    );
  }

  // Nút đổi thành "Added" trong 1.2 giây rồi trở lại chữ cũ (đủ 10 cái thì báo "Max 10")
  function flashAdded(btn, label, added = true) {
    clearTimeout(btn.addedTimer);
    btn.textContent = added ? "Added ✓" : `Max ${MAX_QTY} in cart`;
    btn.addedTimer = setTimeout(() => { btn.replaceChildren(label()); }, 1200);
  }

  // Thẻ sản phẩm (trang Shaving Kits + mục "You may also like")
  document.querySelectorAll(".product__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const product = btn.closest(".product");
      const text = (selector) => product.querySelector(selector).textContent;
      // slug: catalog-sync gắn data-slug; thẻ "You may also like" thì lấy từ link ?item=
      const link = product.querySelector("a[href*='item=']");
      const slug = product.dataset.slug || (link && new URL(link.href).searchParams.get("item"));
      if (!slug) return;
      const added = addToCart({
        slug,
        name: text(".product__name"),
        note: text(".product__note"),
        price: Number(text(".product__price").replace("$", "")),
        qty: 1,
        img: product.querySelector(".product__img img").getAttribute("src"),
      });
      if (added) showAdded();
      flashAdded(btn, () => "Add to cart", added);
    });
  });

  // Trang chi tiết: nút − / +, màu strop, "Add to cart" và "Buy now"
  const kitCart = document.querySelector(".kit__cart");
  if (kitCart && pageProduct) {
    const qtyText = document.querySelector(".kit__actions .stepper__value");
    const [minus, plus] = document.querySelectorAll(".kit__actions .stepper button");
    const colorText = document.querySelector(".swatches__label span");
    const photo = document.querySelector(".kit__main > img").getAttribute("src"); // ảnh chính, lấy trước khi gallery đổi ảnh
    const price = pageProduct.price;
    let qty = 1;

    const buyPrice = document.querySelector(".kit__buy-price");
    const total = () => money(Math.round(price * qty * 100) / 100);
    // Giá nằm trong span riêng: điện thoại ẩn giá ở nút này và hiện ở nút Buy now (Figma)
    const label = () => el("span", {}, "Add to cart", el("span", { class: "kit__cart-price" }, ` · ${total()}`));
    const currentColor = () => document.querySelector("input[name='strop']:checked").getAttribute("aria-label");

    // Ghi chú trong giỏ: có chọn màu thì ghi màu, không thì ghi như thẻ sản phẩm
    function cartNote() {
      if (!pageProduct.colors) return pageProduct.note;
      return pageProduct.category === "sets" ? `${currentColor()} strop` : currentColor();
    }

    // Không chọn quá kho (món sắp hết chỉ còn vài cái) và không quá 10
    const maxQty = Math.max(1, Math.min(MAX_QTY, pageProduct.stock));
    function setQty(value) {
      qty = Math.min(Math.max(value, 1), maxQty);
      qtyText.textContent = qty;
      plus.disabled = qty >= maxQty;
      kitCart.replaceChildren(label());
      if (buyPrice) buyPrice.textContent = ` · ${total()}`;
    }

    const kitItem = () => ({
        slug: pageProduct.slug,
        ...(pageProduct.colors && { color: currentColor() }),
        name: document.querySelector(".kit__title").textContent,
        note: cartNote(),
        price,
        qty,
        img: photo,
      });

    // Hết hàng: không cho bỏ vào giỏ / mua ngay
    if (pageProduct.stock === 0) {
      kitCart.disabled = true;
      kitCart.textContent = "Sold out";
      document.querySelector(".kit__buy").disabled = true;
      minus.disabled = true;
      plus.disabled = true;
      return;
    }

    setQty(1); // còn đúng 1 cái thì khoá nút + ngay từ đầu
    minus.addEventListener("click", () => setQty(qty - 1));
    plus.addEventListener("click", () => setQty(qty + 1));

    document.querySelectorAll("input[name='strop']").forEach((input) => {
      input.addEventListener("change", () => { colorText.textContent = "— " + currentColor(); });
    });

    kitCart.addEventListener("click", () => {
      const added = addToCart(kitItem());
      if (added) showAdded();
      flashAdded(kitCart, label, added);
    });

    // Buy now: bỏ vào giỏ rồi đi thẳng tới trang thanh toán
    document.querySelector(".kit__buy").addEventListener("click", () => {
      putInCart(kitItem());
      location.href = "checkout.html";
    });
  }
}

// Bảng giỏ hàng (thẻ <dialog>), gắn vào cuối <body>
function buildDrawer() {
  const totalsRow = (label, slot, big) =>
    el("div", { class: big ? "totals__row totals__row--big" : "totals__row" }, el("dt", {}, label), el("dd", { "data-cart": slot }));

  return el("dialog", { class: "cart", "aria-labelledby": "cart-title" },
    el("div", { class: "cart__head" },
      el("h2", { class: "cart__title", id: "cart-title", tabindex: "-1" }),
      el("button", { class: "cart__close", type: "button" }, "Close")),
    el("div", { class: "cart__filled" },
      el("ul", { class: "cart__list" }),
      el("div", { class: "cart__foot" },
        el("dl", { class: "totals" }, totalsRow("Shipping", "shipping"), totalsRow("Subtotal", "subtotal", true)),
        el("a", { href: "checkout.html", class: "btn-lime cart__btn" }, el("span", { class: "btn-lime__label", "data-cart": "checkout" })))),
    el("div", { class: "cart__empty" },
      el("div", { class: "cart__empty-text" },
        el("p", { class: "cart__empty-title" }, "Your cart is empty"),
        el("p", {}, "Not sure where to begin? ", el("br"), "Every set includes the full 10-part course."),
        el("a", { href: "shaving-kits.html#sets", class: "btn-lime cart__browse" }, el("span", { class: "btn-lime__label" }, "Browse the kits"))),
      el("p", { class: "section-label cart__label" }, "[popular right now]"),
      el("ul", { class: "cart__popular" })));
}
