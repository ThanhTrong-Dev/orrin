// Chụp "style đã tính" của mọi phần tử (kể cả ::before/::after) ở nhiều bề rộng và trạng thái.
// Dùng để chứng minh một lần sửa cấu trúc KHÔNG làm đổi giao diện:
//   node tools/style-snapshot.mjs <thư mục frontend> <thư mục kết quả>
//   (chụp bản trước khi sửa, chụp bản sau khi sửa, rồi so bằng tools/style-compare.mjs)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { PAGES, serve, launch, openTab, sleep, previewOwner } from "./lib/browser.mjs";

// [rộng, cao, trạng thái]
const RUNS = [
  [1440, 900, "base"], [1280, 900, "base"], [1100, 900, "base"], [1024, 900, "base"], [900, 900, "base"],
  [768, 900, "base"], [767, 900, "base"], [600, 900, "base"], [375, 800, "base"], [320, 700, "base"],
  [900, 450, "base"],
  [1440, 900, "states"], [900, 900, "states"], [375, 800, "states"],
  [1440, 900, "touch"], [375, 800, "touch"],
];

// Giỏ có sẵn 2 món để bảng giỏ hàng, checkout có nội dung
const SEED_CART = `localStorage.setItem("orrin-cart-3", JSON.stringify([
  {slug:"expert-set",name:"Expert Set",note:"Full barber's kit",price:399,qty:2,img:"assets/images/shop/razor-small.jpg"},
  {slug:"razor-oil",name:"Razor Oil",note:"30 ml",price:12,qty:1,img:"assets/images/shop/razor-small.jpg"}]));`;

// Bật cùng lúc mọi trạng thái: bỏ :hover/:focus khỏi selector (luôn khớp), mở menu, accordion,
// bộ lọc, giỏ hàng, hiện các phần đang [hidden], bước 2 của form checkout
const APPLY_STATES = `(() => {
  const walk = (rules) => { for (const r of rules) {
    if (r.selectorText && /:hover|:focus-visible|:focus-within/.test(r.selectorText))
      r.selectorText = r.selectorText.replace(/:hover|:focus-visible|:focus-within/g, "");
    if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
  document.querySelectorAll(".nav").forEach(n => n.classList.add("is-open", "is-sticky"));
  document.body.classList.add("menu-open");
  document.querySelectorAll(".accordion__item, .faq__item, [class*='item']").forEach(i => i.classList.add("is-open"));
  document.querySelectorAll(".filters__group").forEach(g => g.classList.add("filters__group--open"));
  document.querySelectorAll("[hidden]").forEach(h => h.removeAttribute("hidden"));
  document.querySelectorAll("[aria-expanded]").forEach(b => b.setAttribute("aria-expanded", "true"));
  document.querySelectorAll("dialog").forEach(d => { try { d.open || d.showModal(); } catch {} });
  document.querySelectorAll("form").forEach(f => f.classList.add("is-step-2"));
})()`;
// Máy cảm ứng (tắt hiệu ứng rê chuột); kit-detail thêm trạng thái "đang tải"
const APPLY_TOUCH = `document.documentElement.classList.add("is-touch");
  if (location.pathname.includes("kit-detail")) document.documentElement.classList.add("page-loading")`;

const DUMP = `(() => {
  const props = (cs) => { const a = []; for (let i = 0; i < cs.length; i++) a.push(cs[i] + ":" + cs.getPropertyValue(cs[i])); return a.join(";"); };
  return JSON.stringify([...document.querySelectorAll("*")].map((el, i) => [
    i + " " + el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList.length ? "." + [...el.classList].join(".") : ""),
    props(getComputedStyle(el)), props(getComputedStyle(el, "::before")), props(getComputedStyle(el, "::after")),
  ]));
})()`;

const fileName = (key) => key.replace(/[^a-z0-9@x.-]+/gi, "_") + ".json";

async function worker(root, outDir, port, pageIndexes) {
  const server = serve(root, port);
  const browser = await launch(port + 100);
  // Trang admin cần phiên chủ shop (xem thử). Bản cũ chưa có đăng nhập thì bỏ qua.
  await previewOwner(browser, `http://127.0.0.1:${port}/`).catch(() => {});
  for (const i of pageIndexes) {
    const pg = PAGES[i];
    for (const [width, height, state] of RUNS) {
      const tab = await openTab(browser, { width, height, beforeLoad: SEED_CART });
      await tab.goto(`http://127.0.0.1:${port}/${pg}`, 2200);
      if (state === "states") { await tab.evaluate(APPLY_STATES); await sleep(1500); }
      if (state === "touch") { await tab.evaluate(APPLY_TOUCH); await sleep(1500); }
      const els = JSON.parse(await tab.evaluate(DUMP));
      fs.writeFileSync(path.join(outDir, fileName(`${pg} @${width}x${height} ${state}`)), JSON.stringify({ errs: tab.errors, els }));
      await tab.close();
    }
  }
  fs.writeFileSync(path.join(outDir, `__404-${port}.json`), JSON.stringify([...server.notFound]));
  browser.close(); server.close();
}

const args = process.argv.slice(2);
if (args[0] === "--worker") {
  await worker(args[1], args[2], Number(args[3]), args[4].split(",").map(Number));
  process.exit(0);
}

const [root, outDir] = args;
if (!root || !outDir) { console.log("Dùng: node tools/style-snapshot.mjs <frontend> <thư mục kết quả>"); process.exit(1); }
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
// Chia trang cho 3 tiến trình chạy song song (nhanh gấp ~2.5 lần)
const groups = [[0, 1], [2, 3, 6], [4, 5]];
const self = fileURLToPath(import.meta.url);
const started = Date.now();
await Promise.all(groups.map((g, i) => new Promise((resolve) => {
  spawn(process.execPath, [self, "--worker", root, outDir, String(5611 + i), g.join(",")], { stdio: "inherit" }).on("exit", resolve);
})));
console.log(`Đã chụp ${fs.readdirSync(outDir).filter((f) => !f.startsWith("__")).length} lần chạy vào ${outDir} (${Math.round((Date.now() - started) / 1000)} giây)`);
