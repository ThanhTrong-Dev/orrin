/* ==========================================================
   ADMIN OVERVIEW (admin.html)
   - 4 ô số liệu "tháng này": tính từ đơn hàng, so với tháng trước
     (chủ shop: tháng hiện tại, đơn thật; xem thử: tháng 12/2026, đơn mẫu)
   - Biểu đồ "Revenue by month" (SVG): 5 tháng trước + tháng này.
     Rê chuột hoặc dùng phím ← → để xem số từng tháng
   - Best sellers: 4 món bán nhiều cái nhất tháng này, xếp theo doanh thu
   - Latest orders: 4 đơn mới nhất
   Doanh thu = tiền hàng theo giá lúc mua (không tính phí ship), bỏ đơn đã huỷ.
   Dữ liệu: /api/admin/orders + /api/admin/stats (các tháng trước).
   ========================================================== */
import { getOrderPeriod, getOrders, getSalesHistory } from "../services/api.js";
import { el, svgEl } from "../utils/dom.js";
import { ORDER_STATUS, orderNames, orderTotals, shortDate, tag, usd } from "../utils/admin.js";

export async function initAdminOverview() {
  const page = document.querySelector("[data-overview-stats]");
  if (!page) return;

  const [all, period, history] = await Promise.all([getOrders(), getOrderPeriod(), getSalesHistory()]);
  const orders = all.filter((order) => { const d = new Date(order.date); return d >= period.start && d < period.end; });
  const live = orders.filter((order) => order.status !== "cancelled");

  // Cộng tiền hàng theo bộ kit / món lẻ + đếm từng món
  let kits = 0;
  let tools = 0;
  const sold = new Map();
  live.forEach((order) => {
    // Đơn có mã giảm giá: trừ phần giảm theo tỉ lệ giá từng món (giống server, backend admin-orders.repository.js)
    const paid = order.subtotal ? (order.subtotal - order.discount) / order.subtotal : 1;
    orderTotals(order).lines.forEach(({ slug, product, qty, amount: full }) => {
      const amount = full * paid;
      if (product.category === "sets") kits += amount;
      else tools += amount;
      const row = sold.get(slug) ?? { product, qty: 0, amount: 0 };
      row.qty += qty;
      row.amount += amount;
      sold.set(slug, row);
    });
  });

  renderStats(orders, kits + tools, history);
  renderChart([...history.months, { label: period.label, name: period.name, kits, tools }]);
  // Best sellers: 4 món bán nhiều cái nhất, xếp theo doanh thu (như Figma)
  renderBest([...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 4).sort((a, b) => b.amount - a.amount));
  renderLatest(all.slice(0, 4));

  const fresh = all.filter((order) => order.status === "new").length;
  document.querySelector("[data-overview-sub]").textContent = fresh
    ? `${fresh} new ${fresh === 1 ? "order is" : "orders are"} waiting to be shipped.`
    : "No new orders waiting to be shipped.";
}

// "+13%", "−$15": dấu trừ thật (−) như Figma
const signed = (n, format = String) => (n < 0 ? "−" : "+") + format(Math.abs(n));

function renderStats(orders, revenue, history) {
  const prev = history.previous;
  const vs = ` vs ${prev.month}`;
  // Chia cho 0 (tháng chưa có đơn) thì coi như 0, không hiện NaN
  const avg = (total, count) => (count ? Math.round(total / count) : 0);
  const average = avg(revenue, orders.length);
  const values = {
    // Tháng trước chưa có doanh thu thì không tính được %, chỉ ghi số tiền tăng
    revenue: [usd(revenue), prev.revenue
      ? `${signed(Math.round(((revenue - prev.revenue) / prev.revenue) * 100))}%${vs}`
      : `${signed(revenue, usd)}${vs}`],
    orders: [String(orders.length), `${signed(orders.length - (prev.orders ?? 0))}${vs}`],
    average: [usd(average), `${signed(average - avg(prev.revenue, prev.orders ?? 0), usd)}${vs}`],
    signups: [String(history.signups), `${signed(history.signups - (prev.signups ?? 0))}${vs}`],
  };
  for (const [key, [value, delta]] of Object.entries(values)) {
    document.querySelector(`[data-stat="${key}"]`).textContent = value;
    document.querySelector(`[data-stat-delta="${key}"]`).textContent = delta;
  }
}

/* ---------- BIỂU ĐỒ ----------
   Khung 704 × 256 (đúng Figma ở màn 1440). Trục y $0–$4K (tháng nào cao hơn thì nới trục, vẫn 5 vạch): $0 ở y=222, đỉnh ở y=10.
   Tháng đầu ở x=62, tháng cuối ở x=687. */
const W = 704;
const H = 256;
const BASE = 222;
const TOP = 10;
const X0 = 62;
const X1 = 687;
const LEFT = 48; // đường kẻ ngang bắt đầu từ đây (bên trái là số trục y)

function renderChart(months) {
  const plot = document.querySelector("[data-chart]");
  const peak = Math.max(...months.flatMap((m) => [m.kits, m.tools])); // 2 đường riêng: kits, tools
  const tick = Math.max(1000, Math.ceil(peak / 4 / 1000) * 1000);
  const MAX = tick * 4;
  const step = (X1 - X0) / (months.length - 1);
  const x = (i) => X0 + i * step;
  const y = (v) => BASE - (Math.min(v, MAX) / MAX) * (BASE - TOP);
  const pts = (key) => months.map((m, i) => [x(i), y(m[key])]);

  const svg = svgEl("svg", {
    class: "admin-chart__svg", viewBox: `0 0 ${W} ${H}`, tabindex: 0, role: "img",
    "aria-label": "Revenue by month: " + months.map((m) => `${m.name} ${usd(m.kits + m.tools)}`).join(", ")
      + ". Use the left and right arrow keys to see each month.",
  });

  // Màu tô dần: đậm ở trên, nhạt ở đáy (màu --chart-fill, độ trong theo Figma)
  svg.append(svgEl("defs", {},
    gradient("chart-kits", 0.5, 0.08),
    gradient("chart-tools", 0.34, 0.06),
  ));

  // Đường kẻ ngang + số trục y
  for (let v = 0; v <= MAX; v += tick) {
    svg.append(
      svgEl("line", { class: "admin-chart__grid", x1: LEFT, x2: W, y1: y(v), y2: y(v) }),
      svgEl("text", { class: "admin-chart__axis", x: 36, y: y(v), "text-anchor": "end", "dominant-baseline": "middle" }, v ? `$${v / 1000}K` : "$0"),
    );
  }

  // Vùng tô + đường cong: món lẻ vẽ trước (nằm dưới), bộ kit vẽ sau
  for (const [key, mod] of [["tools", "--tools"], ["kits", ""]]) {
    const line = smooth(pts(key));
    svg.append(
      svgEl("path", { d: `${line} L${X1} ${BASE} L${X0} ${BASE} Z`, fill: `url(#chart-${key})` }),
      svgEl("path", { class: `admin-chart__line admin-chart__line${mod}`, d: line }),
    );
  }

  // Nhãn tháng (trục x)
  const labels = months.map((m, i) =>
    svgEl("text", { class: "admin-chart__axis", x: x(i), y: 245.5, "text-anchor": "middle", "dominant-baseline": "middle" }, m.label));
  svg.append(...labels);

  // Số + chấm ở tháng cuối (luôn hiện)
  const last = months.length - 1;
  for (const [key, mod] of [["kits", ""], ["tools", "--tools"]]) {
    svg.append(
      svgEl("text", { class: "admin-chart__end", x: X1, y: y(months[last][key]) - 21, "text-anchor": "end", "dominant-baseline": "middle" }, usd(months[last][key])),
      svgEl("circle", { class: `admin-chart__dot admin-chart__dot${mod}`, cx: X1, cy: y(months[last][key]), r: 5 }),
    );
  }

  // Lớp khi rê chuột: đường gạch dọc + 2 chấm
  const guide = svgEl("line", { class: "admin-chart__guide", y1: 0, y2: BASE, visibility: "hidden" });
  const dotKits = svgEl("circle", { class: "admin-chart__dot", r: 5, visibility: "hidden" });
  const dotTools = svgEl("circle", { class: "admin-chart__dot admin-chart__dot--tools", r: 5, visibility: "hidden" });
  svg.append(guide, dotTools, dotKits);

  const tip = el("div", { class: "admin-chart__tip", hidden: true, "aria-hidden": "true" });
  plot.append(svg, tip);

  let active = -1;
  function show(i) {
    active = i;
    const visible = i >= 0;
    [guide, dotKits, dotTools].forEach((node) => node.setAttribute("visibility", visible ? "visible" : "hidden"));
    labels.forEach((label, n) => label.classList.toggle("is-active", n === i));
    tip.hidden = !visible;
    if (!visible) return;

    const m = months[i];
    guide.setAttribute("x1", x(i));
    guide.setAttribute("x2", x(i));
    dotKits.setAttribute("cx", x(i));
    dotKits.setAttribute("cy", y(m.kits));
    dotTools.setAttribute("cx", x(i));
    dotTools.setAttribute("cy", y(m.tools));

    const row = (label, value, mod) => el("div", { class: "admin-chart__tip-row" },
      el("span", { class: "admin-chart__tip-label" }, mod != null && el("span", { class: `admin-chart__key${mod}` }), label),
      el("span", {}, usd(value)));
    tip.replaceChildren(
      el("p", { class: "admin-chart__tip-month" }, m.name),
      row("Kits", m.kits, ""),
      row("Single tools", m.tools, " admin-chart__key--tools"),
      row("Total", m.kits + m.tools),
    );

    // Hộp nằm bên trái điểm (như Figma), không đủ chỗ thì sang bên phải
    const scale = plot.clientWidth / W;
    const px = x(i) * scale;
    const left = px - 14 - tip.offsetWidth >= 0 ? px - 14 - tip.offsetWidth : px + 14;
    tip.style.left = `${left}px`;
  }

  // Rê chuột: chọn tháng gần nhất theo vị trí ngang
  svg.addEventListener("pointermove", (event) => {
    const box = svg.getBoundingClientRect();
    const vx = ((event.clientX - box.left) / box.width) * W;
    show(Math.max(0, Math.min(last, Math.round((vx - X0) / step))));
  });
  svg.addEventListener("pointerleave", () => show(-1));
  svg.addEventListener("blur", () => show(-1));
  svg.addEventListener("keydown", (event) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    show(active < 0 ? last : Math.max(0, Math.min(last, active + keys[event.key])));
  });
}

function gradient(id, from, to) {
  return svgEl("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 },
    svgEl("stop", { class: "admin-chart__stop", offset: 0, "stop-opacity": from }),
    svgEl("stop", { class: "admin-chart__stop", offset: 1, "stop-opacity": to }),
  );
}

// Đường cong mượt qua các điểm (Catmull-Rom đổi sang Bézier)
function smooth(points) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function renderBest(rows) {
  if (!rows.length) {
    document.querySelector("[data-best]").replaceChildren(el("li", { class: "admin-empty" }, "No sales this month yet."));
    return;
  }
  document.querySelector("[data-best]").replaceChildren(...rows.map(({ product, qty, amount }) =>
    el("li", { class: "admin-best__item" },
      el("img", { class: "admin-thumb", src: product.img, alt: "", width: 44, height: 44, loading: "lazy" }),
      el("div", { class: "admin-info" },
        el("span", {}, product.name),
        el("span", { class: "admin-info__sub" }, `${qty} sold`)),
      el("span", {}, usd(amount)))));
}

function renderLatest(orders) {
  if (!orders.length) {
    document.querySelector("[data-latest]").replaceChildren(
      el("tr", {}, el("td", { class: "admin-empty", colspan: 6 }, "No orders yet. Orders placed in the shop show up here.")));
    return;
  }
  document.querySelector("[data-latest]").replaceChildren(...orders.map((order) =>
    el("tr", {},
      el("td", {}, el("a", { href: `admin-orders.html?order=${order.id}` }, `#${order.id}`)),
      el("td", { class: "is-clip" }, order.name),
      el("td", { class: "is-muted is-clip" }, orderNames(order, false)),
      el("td", { class: "is-muted" }, shortDate(order.date)),
      el("td", {}, usd(orderTotals(order).total)),
      el("td", {}, tag(order.status, ORDER_STATUS[order.status])))));
}
