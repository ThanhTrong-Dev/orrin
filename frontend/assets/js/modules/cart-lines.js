/* ==========================================================
   DANH SÁCH MÓN TRONG GIỎ (bảng giỏ hàng và trang checkout dùng chung)
   ========================================================== */

import { readCart, saveCart, MAX_QTY } from "../services/cart.js";
import { money } from "../utils/money.js";
import { el } from "../utils/dom.js";

function createCartLine(item, index) {
    const stepperBtn = (act, icon, label) =>
        el("button", { type: "button", "data-act": act, "aria-label": label, disabled: act === "minus" ? item.qty <= 1 : item.qty >= MAX_QTY },
            el("img", { src: `assets/images/icons/${icon}.svg`, alt: "", width: 12, height: 12 }));

    return el("li", { class: "cart-line", "data-index": index },
        el("div", { class: "cart-line__img" }, el("img", { alt: "", src: item.img })),
        el("div", { class: "cart-line__info" },
            el("div", { class: "cart-line__row" },
                el("p", { class: "cart-line__name" }, item.name),
                el("p", { class: "cart-line__price" }, money(item.price * item.qty))),
            el("p", { class: "cart-line__note" }, item.note),
            el("div", { class: "cart-line__row cart-line__row--actions" },
                el("div", { class: "stepper stepper--sm", role: "group", "aria-label": `Quantity of ${item.name}` },
                    stepperBtn("minus", "minus", `One less ${item.name}`),
                    el("span", { class: "stepper__value", "aria-live": "polite" }, item.qty),
                    stepperBtn("plus", "plus", `One more ${item.name}`)),
                el("button", { class: "text-link", type: "button", "data-act": "remove", "aria-label": `Remove ${item.name}` }, "Remove"))));
}

export function renderCartLines(list) {
    // Nhớ nút đang được chọn để vẽ lại xong vẫn đứng ở nút đó (cho người dùng bàn phím)
    const active = list.contains(document.activeElement) ? document.activeElement : null;
    const index = active && active.closest(".cart-line").dataset.index;
    const act = active && active.dataset.act;

    list.replaceChildren(...readCart().map(createCartLine));

    if (active) {
        const line = list.children[Math.min(index, list.children.length - 1)];
        const same = line && line.querySelector(`[data-act='${act}']`);
        const next = same && same.disabled ? line.querySelector("[data-act]:not(:disabled)") : same;
        if (next) next.focus();
    }
}

// Bấm − / + / Remove trong danh sách
export function listenCartLines(list) {
    list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn) return;
        const index = Number(btn.closest(".cart-line").dataset.index);
        const cart = readCart();
        if (!cart[index]) return;
        if (btn.dataset.act === "remove") cart.splice(index, 1);
        else cart[index].qty += btn.dataset.act === "plus" ? 1 : -1;
        saveCart(cart);
    });
}
