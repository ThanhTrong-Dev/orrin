/* ==========================================================
   TRANG CHECKOUT
   Đặt hàng thật vào database (POST /api/orders): gửi thông tin giao hàng + slug / số lượng / màu.
   Server tự tính giá, giảm giá, phí ship. Không thu tiền: thông tin thẻ chỉ kiểm tra trên trang, KHÔNG gửi đi.
   Điện thoại: chia 2 bước (thông tin → thanh toán). Máy tính: hiện hết 1 lần.
   ========================================================== */

import { readCart, saveCart, countItems, getTotals, refreshCart, removeFromCart, capToStock } from "../services/cart.js";
import { checkDiscount, getProducts, placeOrder } from "../services/api.js";
import { el } from "../utils/dom.js";
import { renderCartLines, listenCartLines } from "./cart-lines.js";
import { money } from "../utils/money.js";
import { reduceMotion } from "../utils/motion.js";

export function initCheckout() {
  const checkout = document.querySelector(".checkout");
  if (!checkout) return;

  const form = checkout.querySelector(".checkout__form");
  const summary = checkout.querySelector(".order__details");
  const list = checkout.querySelector(".order__list");
  const emptyBox = document.querySelector(".checkout-empty");
  const doneBox = document.querySelector(".checkout-done");
  const phone = window.matchMedia("(max-width: 767px)");
  const desktop = window.matchMedia("(min-width: 1025px)");
  const slot = (name) => checkout.querySelector(`[data-order='${name}']`);
  let discount = 0;      // 0.1 = giảm 10%
  let discountCode = ""; // mã đã được server chấp nhận, gửi kèm đơn

  function renderOrder() {
    const cart = readCart();
    const count = countItems(cart);
    const { subtotal, off, shipping, total } = getTotals(cart, discount);

    checkout.hidden = count === 0;
    emptyBox.hidden = count > 0 || !doneBox.hidden;

    renderCartLines(list);
    slot("count").textContent = `${count} ${count === 1 ? "item" : "items"}`;
    slot("short-total").textContent = money(total);
    slot("subtotal").textContent = money(subtotal);
    slot("off").textContent = "−" + money(off);
    slot("off-row").hidden = off === 0;
    slot("shipping").textContent = shipping === 0 ? "Free" : money(shipping);
    slot("total").textContent = money(total);
    slot("submit").textContent = `Place order · ${money(total)}`;
  }

  listenCartLines(list);
  document.addEventListener("cart:change", renderOrder);
  window.addEventListener("pageshow", renderOrder);
  renderOrder();

  // Lỗi chung của đơn (món hết hàng, mất mạng...), hiện ngay dưới nút đặt hàng
  const formError = el("p", { class: "field__error checkout__error", role: "alert" });
  slot("submit").closest("button").after(formError);

  // Báo về giỏ: hiện dưới nút đặt hàng; giỏ đã trống (khung thanh toán bị ẩn) thì hiện trong khung "giỏ trống"
  const emptyNote = el("p", { role: "status" });
  emptyBox.querySelector("p").after(emptyNote);
  function cartNotice(text) {
    formError.textContent = text;
    emptyNote.textContent = text;
  }

  // Giá trong giỏ có thể cũ: lấy giá / tên mới nhất, bỏ món đã xoá / hết hàng, bớt món nhiều hơn kho
  getProducts().then((products) => {
    const { removed, reduced } = refreshCart(products);
    const notes = [];
    if (removed.length) notes.push(`${removed.join(", ")} ${removed.length === 1 ? "is" : "are"} no longer available and ${removed.length === 1 ? "was" : "were"} removed from your cart.`);
    if (reduced.length) notes.push(`Only a few ${reduced.join(", ")} left in stock, so the quantity was lowered.`);
    if (notes.length) cartNotice(notes.join(" "));
  }).catch(() => { /* server tắt: giữ giỏ như cũ, lúc đặt hàng sẽ báo */ });

  // Tóm tắt đơn: máy tính luôn mở, màn nhỏ gập lại cho form lên trên
  const fitSummary = () => { summary.open = desktop.matches; };
  desktop.addEventListener("change", fitSummary);
  fitSummary();

  /* --- Mã giảm giá --- */
  const codeForm = checkout.querySelector(".order__code");
  const codeInput = codeForm.querySelector("input");
  const codeMsg = codeForm.querySelector(".order__code-msg");
  codeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = codeInput.value.trim().toUpperCase();
    if (!code) {
      codeMsg.textContent = "Enter a code first.";
      return;
    }
    try {
      const found = await checkDiscount(code); // server kiểm tra mã
      discount = found.percent / 100;
      discountCode = found.code;
      codeMsg.textContent = `${found.code} applied: ${found.percent}% off.`;
    } catch (err) {
      discount = 0;
      discountCode = "";
      codeMsg.textContent = err.status === 404 ? "This code isn’t valid. Check the spelling and try again." : err.message;
    }
    renderOrder();
  });
  // Sửa / xoá mã sau khi đã áp dụng: bỏ giảm giá cũ, để đơn không lặng lẽ gửi mã khác với ô đang hiện
  codeInput.addEventListener("input", () => {
    if (!discountCode || codeInput.value.trim().toUpperCase() === discountCode) return;
    discount = 0;
    discountCode = "";
    codeMsg.textContent = codeInput.value.trim() ? "Press Apply to use this code." : "Code removed.";
    renderOrder();
  });

  /* --- Cách thanh toán: chỉ chọn "Card" mới hiện ô nhập thẻ --- */
  const cardFields = form.querySelector(".checkout__card");
  const payNote = form.querySelector(".checkout__pay-note");
  const payNotes = {
    paypal: "In a live store you would continue to PayPal after placing the order.",
    bank: "In a live store you would receive the bank details by email.",
  };
  function showPayment() {
    const method = form.elements.payment.value;
    cardFields.hidden = method !== "card";
    cardFields.disabled = method !== "card"; // ô bị khoá thì không bị kiểm tra
    payNote.hidden = method === "card";
    payNote.textContent = payNotes[method] || "";
  }
  form.querySelectorAll("[name='payment']").forEach((input) => input.addEventListener("change", showPayment));
  showPayment();

  // Tự thêm khoảng trắng / dấu gạch khi gõ số thẻ và ngày hết hạn
  const digits = (value, max) => value.replace(/\D/g, "").slice(0, max);
  form.elements.card.addEventListener("input", (e) => {
    e.target.value = digits(e.target.value, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  });
  form.elements.expiry.addEventListener("input", (e) => {
    e.target.value = digits(e.target.value, 4).replace(/^(\d{2})(?=\d)/, "$1 / ");
  });
  form.elements.cvc.addEventListener("input", (e) => {
    e.target.value = digits(e.target.value, 4);
  });

  /* --- Kiểm tra ô nhập, báo lỗi ngay dưới ô --- */
  const inputs = [...form.querySelectorAll(".field__input")];

  function checkInput(input) {
    const ok = input.checkValidity(); // ô bị khoá hoặc không bắt buộc thì luôn đúng
    const field = input.closest(".field");
    let error = field.querySelector(".field__error");
    if (!ok && !error) {
      error = document.createElement("span");
      error.className = "field__error";
      error.id = `error-${input.name}`;
      field.append(error);
      input.setAttribute("aria-describedby", error.id);
    }
    if (error) error.textContent = ok ? "" : input.dataset.error;
    if (ok) input.removeAttribute("aria-invalid");
    else input.setAttribute("aria-invalid", "true");
    return ok;
  }

  // Đã báo lỗi rồi thì gõ tới đâu kiểm tra lại tới đó
  inputs.forEach((input) => {
    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) checkInput(input);
    });
  });

  /* --- 2 bước trên điện thoại --- */
  function goToStep(step) {
    form.classList.toggle("is-step-2", step === 2);
    form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    form.querySelector(step === 2 ? "#pay-title" : "#contact-title").focus({ preventScroll: true });
  }
  form.querySelector(".checkout__edit button").addEventListener("click", () => goToStep(1));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const firstStep = phone.matches && !form.classList.contains("is-step-2");
    const toCheck = firstStep ? inputs.filter((input) => input.closest("[data-step='1']")) : inputs;
    const wrong = toCheck.filter((input) => !checkInput(input));

    if (wrong.length) {
      if (wrong[0].closest("[data-step='1']")) form.classList.remove("is-step-2");
      wrong[0].focus();
      return;
    }
    if (firstStep) {
      goToStep(2);
      return;
    }

    submitOrder();
  });

  // Tên ô trên server → tên ô trong form
  const FIELD = { firstName: "first", lastName: "last" };

  function showFieldError(name, message) {
    const input = form.elements[FIELD[name] ?? name];
    if (!input || !input.classList?.contains("field__input")) return false;
    const original = input.dataset.error;
    input.dataset.error = message;
    input.setCustomValidity(message);
    checkInput(input);
    // Gõ lại là kiểm tra theo luật và câu báo lỗi cũ của ô
    input.setCustomValidity("");
    input.dataset.error = original;
    return true;
  }

  let sending = false;
  let failed = false; // lỗi chung (không gắn ô nào): sau khi mở lại nút thì đưa con trỏ về nút
  async function submitOrder() {
    if (sending) return;
    const cart = readCart();
    if (!cart.length) return;
    const f = form.elements;
    const submitBtn = slot("submit").closest("button");
    sending = true;
    failed = false;
    submitBtn.disabled = true;
    cartNotice("");
    try {
      const order = await placeOrder({
        email: f.email.value, phone: f.phone.value, firstName: f.first.value, lastName: f.last.value,
        address: f.address.value, city: f.city.value, zip: f.zip.value, country: f.country.value,
        discountCode,
        items: cart.map(({ slug, qty, color }) => ({ slug, qty, ...(color && { color }) })),
      });
      // Đặt hàng xong: hiện lời cảm ơn với số đơn + tiền do server tính, làm trống giỏ
      doneBox.querySelector("[data-done='name']").textContent = f.first.value.trim();
      doneBox.querySelector("[data-done='number']").textContent = `#${order.id}`;
      doneBox.querySelector("[data-done='items']").textContent = order.itemCount;
      doneBox.querySelector("[data-done='total']").textContent = money(order.total);
      doneBox.hidden = false;
      form.reset();
      discount = 0;
      discountCode = "";
      saveCart([]);
      window.scrollTo(0, 0);
      doneBox.querySelector("h1").focus({ preventScroll: true });
    } catch (err) {
      handleOrderError(err);
    } finally {
      sending = false;
      submitBtn.disabled = false;
      if (failed && !checkout.hidden) submitBtn.focus(); // nút bị khoá lúc gửi làm mất con trỏ: trả lại
    }
  }

  function handleOrderError(err) {
    const slug = err.detail?.slug;
    // Món trong giỏ không còn / không đủ hàng: sửa giỏ cho khớp rồi báo
    if (slug && err.code === "ITEM_UNAVAILABLE") removeFromCart(slug);
    // Không đủ hàng: bớt tổng số cái của món đó (mọi màu cộng lại) xuống bằng kho
    if (slug && err.code === "OUT_OF_STOCK") saveCart(capToStock(readCart(), slug, err.detail.stock ?? 0));
    if (err.fields?.discountCode) {
      discount = 0;
      discountCode = "";
      codeMsg.textContent = err.fields.discountCode;
      renderOrder();
    }
    // Lỗi từng ô (server kiểm tra lại): báo ngay dưới ô, đưa con trỏ tới ô đầu tiên
    const shown = Object.entries(err.fields ?? {}).filter(([name, message]) => showFieldError(name, message));
    if (shown.length) {
      const first = form.elements[FIELD[shown[0][0]] ?? shown[0][0]];
      if (first.closest("[data-step='1']") && phone.matches) form.classList.remove("is-step-2");
      first.focus();
      return;
    }
    cartNotice(err.code === "NETWORK"
      ? "We couldn’t reach the store. Check your connection and try again."
      : err.message);
    failed = true;
  }
}
