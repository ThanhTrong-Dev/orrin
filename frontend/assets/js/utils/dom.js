// Tạo phần tử HTML bằng code thay cho innerHTML: chữ luôn đi qua textContent,
// nên dữ liệu từ server (sau này) không thể chèn mã HTML/JS vào trang.
//   el("p", { class: "cart-line__name" }, item.name)
//   el("button", { type: "button", "data-act": "plus" }, el("img", { src: "...", alt: "" }))
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    node.setAttribute(name, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

// Như el() nhưng cho thẻ SVG (biểu đồ): svgEl("path", { d: "M0 0L10 10", class: "line" })
export function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    node.setAttribute(name, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}
