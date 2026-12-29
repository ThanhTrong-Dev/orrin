/* ==========================================================
   ADMIN ORDERS (admin-orders.html)
   - Chip lọc theo trạng thái (chỉ chọn 1), kèm số đơn
   - Bấm 1 dòng: hiện chi tiết bên phải, đường dẫn thành ?order=<số>
   - Nút theo trạng thái: New → "Mark as shipping", Shipping → "Mark as delivered", Cancel order.
     Chủ shop thật: lưu vào database (huỷ đơn hỏi xác nhận). Xem thử: server kiểm tra luật rồi báo không lưu
   ========================================================== */
import { getOrderPeriod, getOrders, setOrderStatus } from "../services/api.js";
import { el } from "../utils/dom.js";
import { ORDER_STATUS, PREVIEW_NOTE, isOwner, longDate, orderNames, orderTotals, shortDate, showNewOrders, tag, toast, usd } from "../utils/admin.js";

const NEXT_STEP = { new: "Mark as shipping", shipping: "Mark as delivered" };
const NEXT_STATUS = { new: "shipping", shipping: "delivered" };

export async function initAdminOrders() {
  const body = document.querySelector("[data-orders-rows]");
  if (!body) return;

  const [orders, period] = await Promise.all([getOrders(), getOrderPeriod()]);
  const chips = document.querySelector("[data-orders-chips]");
  const empty = document.querySelector("[data-orders-empty]");
  const panel = document.querySelector("[data-order]");
  const q = (sel) => panel.querySelector(sel);
  let status = "all";

  const fromUrl = Number(new URLSearchParams(location.search).get("order"));
  let selected = orders.find((order) => order.id === fromUrl) ?? orders[0];
  // ?order= sai hoặc không có trong danh sách: báo rồi mở đơn đầu tiên, sửa lại đường dẫn
  const asked = new URLSearchParams(location.search).get("order");
  if (asked !== null && selected?.id !== fromUrl) {
    toast(`Order #${asked} was not found. Showing the latest order.`);
    history.replaceState(null, "", selected ? `?order=${selected.id}` : location.pathname);
  }

  // Dòng tóm tắt, số trên chip, số đơn mới ở menu (vẽ lại sau khi đổi trạng thái)
  function renderCounts() {
    const fresh = orders.filter((order) => order.status === "new").length;
    const inMonth = orders.filter((order) => { const d = new Date(order.date); return d >= period.start && d < period.end; }).length;
    document.querySelector("[data-orders-sub]").textContent = orders.length
      ? `${inMonth} ${inMonth === 1 ? "order" : "orders"} in ${period.month}, ${fresh} waiting to be shipped`
      : "No orders yet. Orders placed in the shop show up here.";
    const count = (key) => orders.filter((order) => key === "all" || order.status === key).length;
    chipBtns.forEach((btn) => { btn.textContent = `${btn.dataset.label} (${count(btn.dataset.status)})`; });
    showNewOrders(fresh);
  }

  // Chip: All + từng trạng thái, kèm số đơn
  const chipBtns = [["all", "All"], ...Object.entries(ORDER_STATUS)].map(([key, label]) =>
    el("button", { class: "admin-chip", type: "button", "aria-pressed": String(key === status), "data-status": key, "data-label": label }));
  chips.replaceChildren(...chipBtns);
  renderCounts();
  chipBtns.forEach((btn) => btn.addEventListener("click", () => {
    status = btn.dataset.status;
    chipBtns.forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
    renderList();
    // Đơn đang mở không thuộc trạng thái vừa lọc: mở đơn đầu tiên của danh sách mới (hoặc ẩn khung nếu trống)
    const visible = orders.filter((order) => status === "all" || order.status === status);
    if (selected && !visible.includes(selected)) {
      panel.hidden = !visible.length;
      if (visible.length) select(visible[0]);
    } else if (selected) panel.hidden = false;
  }));

  function renderList() {
    const rows = orders
      .filter((order) => status === "all" || order.status === status)
      .map((order) => {
        const open = el("button", { class: "admin-order-open", type: "button", "aria-label": `Order ${order.id}, ${order.name}` }, `#${order.id}`);
        open.addEventListener("click", () => select(order, true));
        return el("tr", { class: order === selected ? "is-selected" : false, "data-order-row": order.id },
          el("td", {}, open),
          el("td", {}, el("div", { class: "admin-info" },
            el("span", {}, order.name),
            el("span", { class: "admin-info__sub" }, orderNames(order)))),
          el("td", { class: "is-muted" }, shortDate(order.date)),
          el("td", {}, usd(orderTotals(order).total)),
          el("td", {}, tag(order.status, ORDER_STATUS[order.status])));
      });
    body.replaceChildren(...rows);
    empty.hidden = rows.length > 0;
    empty.textContent = orders.length ? "No orders with this status." : "No orders yet.";
  }

  function select(order, fromClick = false) {
    selected = order;
    body.querySelectorAll("tr").forEach((row) =>
      row.classList.toggle("is-selected", Number(row.dataset.orderRow) === order.id));

    const totals = orderTotals(order);
    q("[data-order-id]").textContent = `Order #${order.id}`;
    q("[data-order-status]").replaceChildren(tag(order.status, ORDER_STATUS[order.status]));
    q("[data-order-date]").textContent = longDate(order.date);
    q("[data-order-customer]").textContent = [order.name, order.email, order.phone, order.address].filter(Boolean).join("\n");
    q("[data-order-items]").replaceChildren(...totals.lines.map(({ product, qty, amount }) =>
      el("li", { class: "admin-order__item" },
        el("img", { class: "admin-thumb", src: product.img, alt: "", width: 56, height: 56 }),
        el("div", { class: "admin-info" },
          el("span", {}, product.name),
          el("span", { class: "admin-info__sub" }, `Qty ${qty}`)),
        el("span", {}, usd(amount)))));
    q("[data-order-subtotal]").textContent = usd(totals.subtotal);
    q("[data-order-discount-line]").hidden = !totals.discount;
    q("[data-order-discount-label]").textContent = order.discountCode ? `Discount (${order.discountCode})` : "Discount";
    q("[data-order-discount]").textContent = "−" + usd(totals.discount);
    q("[data-order-shipping]").textContent = totals.shipping ? usd(totals.shipping) : "Free";
    q("[data-order-total]").textContent = usd(totals.total);

    // Nút theo trạng thái: đơn đã giao / đã huỷ thì không còn bước tiếp, không huỷ được
    const next = q("[data-order-next]");
    next.hidden = !NEXT_STEP[order.status];
    next.querySelector(".btn-lime__label").textContent = NEXT_STEP[order.status] ?? "";
    q("[data-order-cancel]").hidden = !NEXT_STEP[order.status];
    q("[data-order-email]").href =
      `mailto:${order.email}?subject=${encodeURIComponent(`Your Orrin order #${order.id}`)}`;

    if (fromClick) {
      history.replaceState(null, "", `?order=${order.id}`);
      // Màn hẹp: chi tiết nằm dưới danh sách, cuộn xuống cho thấy
      if (matchMedia("(max-width: 1024px)").matches) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // Đổi trạng thái: server kiểm tra luật (đổi đúng chiều); xem thử thì không lưu
  async function change(to, button) {
    const order = selected;
    button.disabled = true;
    try {
      await setOrderStatus(order.id, to);
      order.status = to;
      renderCounts();
      renderList();
      select(order);
      toast(`Order #${order.id} is now “${ORDER_STATUS[to]}”.`);
    } catch (err) {
      if (err.code !== "PREVIEW_READ_ONLY") toast(err.message);
      else if (to === "cancelled") toast(`${PREVIEW_NOTE} Order #${order.id} was not cancelled.`);
      else toast(`${PREVIEW_NOTE} Order #${order.id} is still “${ORDER_STATUS[order.status]}”.`);
    } finally {
      button.disabled = false;
    }
  }

  const nextBtn = q("[data-order-next]");
  nextBtn.addEventListener("click", () => change(NEXT_STATUS[selected.status], nextBtn));
  const cancelBtn = q("[data-order-cancel]");
  cancelBtn.addEventListener("click", () => {
    if (isOwner() && !confirm(`Cancel order #${selected.id}? This can't be undone.`)) return;
    change("cancelled", cancelBtn);
  });

  renderList();
  // Chưa có đơn nào (chủ shop, shop chưa bán được): ẩn khung chi tiết
  panel.hidden = !selected;
  if (selected) select(selected);
}
