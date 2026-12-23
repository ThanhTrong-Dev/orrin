/* ==========================================================
   TRANG CHECKOUT
   Web demo: không thu tiền, không gửi và không lưu thông tin khách nhập.
   Điện thoại: chia 2 bước (thông tin → thanh toán). Máy tính: hiện hết 1 lần.
   ========================================================== */

import { readCart, saveCart, countItems, getTotals } from "../services/cart.js";
import { renderCartLines, listenCartLines } from "./cart-lines.js";
import { money } from "../utils/money.js";
import { reduceMotion } from "../utils/motion.js";

export function initCheckout() {
    const checkout = document.querySelector(".checkout");
    if (!checkout) return;

    const DISCOUNTS = { ORRIN10: 0.1 }; // mã giảm giá: ORRIN10 giảm 10%

    const form = checkout.querySelector(".checkout__form");
    const summary = checkout.querySelector(".order__details");
    const list = checkout.querySelector(".order__list");
    const emptyBox = document.querySelector(".checkout-empty");
    const doneBox = document.querySelector(".checkout-done");
    const phone = window.matchMedia("(max-width: 767px)");
    const desktop = window.matchMedia("(min-width: 1025px)");
    const slot = (name) => checkout.querySelector(`[data-order='${name}']`);
    let discount = 0;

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

    // Tóm tắt đơn: máy tính luôn mở, màn nhỏ gập lại cho form lên trên
    const fitSummary = () => { summary.open = desktop.matches; };
    desktop.addEventListener("change", fitSummary);
    fitSummary();

    /* --- Mã giảm giá --- */
    const codeForm = checkout.querySelector(".order__code");
    const codeInput = codeForm.querySelector("input");
    const codeMsg = codeForm.querySelector(".order__code-msg");
    codeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = codeInput.value.trim().toUpperCase();
        discount = DISCOUNTS[code] || 0;
        codeMsg.textContent = discount ? `${code} applied: ${discount * 100}% off.`
            : code ? "This code isn’t valid. Check the spelling and try again."
            : "Enter a code first.";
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

        // Đặt hàng xong: hiện lời cảm ơn, làm trống giỏ
        const cart = readCart();
        const { total } = getTotals(cart, discount);
        doneBox.querySelector("[data-done='name']").textContent = form.elements.first.value.trim();
        doneBox.querySelector("[data-done='number']").textContent = "#" + String(Date.now()).slice(-5);
        doneBox.querySelector("[data-done='items']").textContent = countItems(cart);
        doneBox.querySelector("[data-done='total']").textContent = money(total);
        doneBox.hidden = false;
        form.reset();
        saveCart([]);
        window.scrollTo(0, 0);
        doneBox.querySelector("h1").focus({ preventScroll: true });
    });
}
