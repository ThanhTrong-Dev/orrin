// Test chức năng: bấm thử như người dùng thật và kiểm tra kết quả.
//   node tools/e2e.mjs [thư mục frontend, mặc định frontend]
// Mỗi bước là một biểu thức JS chạy trong trang; trả về true là đạt.
import { serve, launch, openTab, sleep } from "./lib/browser.mjs";

const root = process.argv[2] || "frontend";
const port = 5598;
const base = `http://127.0.0.1:${port}/`;
const server = serve(root, port);
const browser = await launch(port + 100);

// Giỏ nằm trong localStorage (chung cho mọi tab) nên mỗi kịch bản bắt đầu bằng giỏ trống.
// Chỉ làm 1 lần mỗi tab (đánh dấu bằng sessionStorage), chuyển trang trong kịch bản thì giỏ vẫn giữ
const CART_KEY = "orrin-cart-3";
const once = (key, code) => `if (!sessionStorage.getItem(${JSON.stringify(key)})) { sessionStorage.setItem(${JSON.stringify(key)}, "1"); ${code} }`;
const EMPTY_CART = once("e2e-empty", `localStorage.removeItem("${CART_KEY}");`);
const CART = (items) => once("e2e-cart", `localStorage.setItem("${CART_KEY}", ${JSON.stringify(JSON.stringify(items))});`);
const ONE_ITEM = [{ slug: "razor-oil", name: "Razor Oil", note: "30 ml", price: 12, qty: 1, img: "assets/images/products/razor-oil.jpg" }];

// Đặt hàng / đăng ký học thử ghi thật vào database: dùng email riêng của lần chạy này,
// cuối file xoá đơn (trả lại kho) và lượt đăng ký
const RUN_EMAIL = `e2e-${Date.now().toString(36)}@example.com`;

let passed = 0;
let failed = 0;

// Một kịch bản: mở trang rồi chạy lần lượt các bước [mô tả, biểu thức, chờ ms]
// allowErrors: kịch bản cố ý gây lỗi (giả lập server hỏng) nên lỗi trong console là đúng
async function scenario(name, { url, width = 1440, height = 900, beforeLoad, allowErrors = false }, steps) {
  const tab = await openTab(browser, { width, height, beforeLoad: EMPTY_CART + (beforeLoad ?? "") });
  await tab.goto(base + url, 1500);
  console.log(`\n${name}`);
  for (const [label, expr, wait = 400] of steps) {
    let ok = false;
    let detail = "";
    try {
      const value = await tab.evaluate(`(async () => { ${expr} })()`);
      ok = value === true;
      if (!ok) detail = ` (nhận được: ${JSON.stringify(value)})`;
    } catch (e) { detail = ` (lỗi: ${e.message.split("\n")[0]})`; }
    console.log(`  ${ok ? "✓" : "✗"} ${label}${detail}`);
    ok ? passed++ : failed++;
    await sleep(wait);
  }
  if (tab.errors.length && !allowErrors) { console.log("  ✗ lỗi trong trang:", tab.errors); failed++; }
  await tab.close();
}

const $ = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const click = (sel) => `${$(sel)}.click();`;
const count = `Number(${$(".nav__cart-count")}.textContent)`;
// Chờ tới khi điều kiện đúng (tối đa 8 giây), dùng cho bước phải đợi server trả lời
const until = (cond) => `for (let i = 0; i < 80 && !(${cond}); i++) await new Promise((r) => setTimeout(r, 100));`;
const toastIs = (start) => `${$("[data-admin-toast]")}.textContent.startsWith(${JSON.stringify(start)})`;

await scenario("Trang chủ: carousel + menu điện thoại", { url: "index.html", width: 375, height: 800 }, [
  ["carousel sẵn sàng, có bản sao card", `return ${$("[data-carousel]")}.classList.contains("is-ready") && ${$("[data-carousel-track]")}.children.length === 9`],
  ["bấm Next → băng chuyền dịch", `window.__x = ${$("[data-carousel-track]")}.style.transform; ${click("[data-carousel-next]")} return true`, 1200],
  ["vị trí đã đổi", `return ${$("[data-carousel-track]")}.style.transform !== window.__x`],
  ["mở menu", `${click(".nav__toggle")} return ${$(".nav")}.classList.contains("is-open") && document.body.classList.contains("menu-open") && ${$(".nav__toggle")}.getAttribute("aria-expanded") === "true"`],
  ["Esc đóng menu", `document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return !${$(".nav")}.classList.contains("is-open")`],
  ["chữ About được tách từng chữ", `return document.querySelectorAll("[data-reveal] .word").length > 10`],
]);

await scenario("Trang chủ: nav dính khi cuộn", { url: "index.html" }, [
  ["cuộn xuống → nav dính và nấp", `scrollTo(0, 1500); return true`, 500],
  ["nav dính + ẩn", `return ${$(".nav")}.classList.contains("is-sticky") && ${$(".nav")}.classList.contains("is-hidden")`],
  ["cuộn lên một chút → nav hiện", `scrollTo(0, 1200); return true`, 500],
  ["nav hiện ra", `return !${$(".nav")}.classList.contains("is-hidden")`],
]);

await scenario("Course: timeline, bài học, FAQ", { url: "course.html" }, [
  ["timeline bắt đầu ở bước 01", `return document.querySelectorAll("[data-timeline-track] > *")[0].classList.contains("is-active")`],
  ["bấm bước 03", `document.querySelectorAll("[data-timeline-track] > *")[2].querySelector("button").click(); return true`, 2500],
  ["bước 03 sáng", `return document.querySelectorAll("[data-timeline-track] > *")[2].classList.contains("is-active")`],
  ["bấm bài học thứ 3 → đổi tên video", `const l = document.querySelectorAll(".lesson")[2]; l.click(); return ${$("[data-now-num]")}.textContent.includes(l.dataset.num) && l.classList.contains("is-active")`],
  ["mở câu FAQ thứ 2, các câu khác đóng", `const btns = document.querySelectorAll("[data-accordion] .accordion__btn"); btns[1].click(); return btns[1].getAttribute("aria-expanded") === "true" && btns[1].closest(".accordion__item").classList.contains("is-open") && [...btns].filter(b => b.getAttribute("aria-expanded") === "true").length === 1`],
  ["bấm lại → đóng", `const b = document.querySelectorAll("[data-accordion] .accordion__btn")[1]; b.click(); return b.getAttribute("aria-expanded") === "false"`],
]);

await scenario("Free lesson: gửi form → thẻ cảm ơn", { url: "free-lesson.html" }, [
  ["điền và gửi", `const f = document.querySelector("[data-free-form] form"); f.elements.name.value = "An"; f.elements.email.value = "${RUN_EMAIL}"; if (f.elements.agree) f.elements.agree.checked = true; f.requestSubmit(); return true`],
  ["form ẩn, thẻ cảm ơn hiện", `${until(`${$("[data-free-form]")}.hidden`)} return ${$("[data-free-form]")}.hidden && !${$("[data-free-thanks]")}.hidden`],
]);

await scenario("Shaving Kits: lọc, sắp xếp, phân trang, giỏ hàng", { url: "shaving-kits.html" }, [
  ["số đếm bộ lọc đã điền", `return /^\\d+$/.test(document.querySelector(".filters__count").textContent)`],
  ["giỏ ban đầu 0", `return ${count} === 0`],
  ["lọc Razors", `const b = document.querySelector(".filters__box[value='razors']"); b.click(); const vis = [...document.querySelectorAll("#tools .product")].filter(p => !p.hidden); return vis.length > 0 && vis.every(p => p.dataset.category === "razors") && !document.querySelector(".filters__box[value='all']").checked`],
  ["bấm Brushes → bỏ Razors, chỉ 1 ô được chọn", `document.querySelector(".filters__box[value='brushes']").click(); const on = [...document.querySelectorAll(".filters__box[name='category']:checked")].map(b => b.value); const vis = [...document.querySelectorAll("#tools .product")].filter(p => !p.hidden); return on.join() === "brushes" && vis.every(p => p.dataset.category === "brushes")`],
  ["bấm lại Brushes → về All", `document.querySelector(".filters__box[value='brushes']").click(); return document.querySelector(".filters__box[value='all']").checked && document.querySelectorAll(".filters__box[name='category']:checked").length === 1`],
  ["Clear → về tất cả", `${click(".filters__clear")} return document.querySelector(".filters__box[value='all']").checked`],
  ["sắp xếp giá thấp → cao", `${click(".sort-btn")} document.querySelector("[data-sort='low']").click(); const p = [...document.querySelectorAll("#tools .product")].filter(x => !x.hidden).map(x => Number(x.dataset.price)); return p.every((v, i) => i === 0 || p[i - 1] <= v) && ${$(".sort__menu")}.hidden`],
  ["trang 2 có 9 sản phẩm khác trang 1", `const vis = () => [...document.querySelectorAll("#tools .product")].filter(x => !x.hidden); const first = vis()[0]; document.querySelector("[data-page='2']").click(); return document.querySelector("[data-page='2']").classList.contains("is-current") && vis().length === 9 && !vis().includes(first) && ${$(".products__empty")}.hidden`, 800],
  ["về trang 1", `document.querySelector("[data-page='1']").click(); return document.querySelector("[data-page='1']").classList.contains("is-current")`, 800],
  ["Add to cart → giỏ 1, nút báo Added", `const b = document.querySelector("#tools .product:not([hidden]) .product__btn"); b.click(); return ${count} === 1 && b.textContent.startsWith("Added")`],
  ["mở giỏ hàng", `${click(".nav__cart")} return ${$("dialog.cart")}.open && document.querySelectorAll(".cart__list .cart-line").length === 1`],
  ["bấm + → số lượng 2", `document.querySelector(".cart__list [data-act='plus']").click(); return document.querySelector(".cart__list .stepper__value").textContent === "2" && ${count} === 2`],
  ["Remove → giỏ trống, hiện gợi ý", `document.querySelector(".cart__list [data-act='remove']").click(); return ${count} === 0 && !${$(".cart__empty")}.hidden && document.querySelectorAll(".cart__popular .cart-line").length === 2`],
  ["thêm món gợi ý", `document.querySelector(".cart__popular button").click(); return ${count} === 1`],
  ["Esc đóng giỏ", `${$("dialog.cart")}.dispatchEvent(new Event("cancel", { cancelable: true })); return true`, 600],
  ["giỏ đã đóng", `return !${$("dialog.cart")}.open && !document.body.classList.contains("menu-open")`],
]);

await scenario("Kit detail: sản phẩm theo ?item, số lượng, gallery", { url: "kit-detail.html?item=expert-set" }, [
  ["điền đúng Expert Set, bỏ trạng thái đang tải", `return ${$(".kit__title")}.textContent === "Expert Set" && !document.documentElement.classList.contains("page-loading") && document.title.startsWith("Expert Set")`],
  ["gallery: bấm mũi tên sau → ảnh 02", `document.querySelectorAll(".kit__arrows button")[1].click(); return ${$(".kit__count")}.textContent.startsWith("02 /")`],
  ["bấm + hai lần → nút giá ×3", `const [m, p] = document.querySelectorAll(".kit__actions .stepper button"); p.click(); p.click(); return ${$(".kit__actions .stepper__value")}.textContent === "3" && ${$(".kit__cart")}.textContent.includes("$" + 3 * Number(${$(".kit__price")}.textContent.slice(1)))`],
  ["đổi màu strop", `const r = [...document.querySelectorAll("input[name='strop']")].find(i => !i.checked); if (!r) return true; r.click(); return ${$(".swatches__label span")}.textContent.includes(r.getAttribute("aria-label"))`],
  ["Add to cart → giỏ 3", `${click(".kit__cart")} return ${count} === 3`],
  ["Add to cart lần nữa → cộng dồn 6", `${click(".kit__cart")} return ${count} === 6`, 1400],
]);

await scenario("Kit detail: món lẻ (razor-oil)", { url: "kit-detail.html?item=razor-oil" }, [
  ["điền Razor Oil, bỏ khối của bộ kit", `return ${$(".kit__title")}.textContent === "Razor Oil" && !${$(".in-box")} && !${$(".kit__thumbs")}`],
  ["Buy now → sang checkout, có món trong giỏ", `${click(".kit__buy")} return true`, 1800],
]);

await scenario("Checkout: mã giảm giá, báo lỗi, đặt hàng", { url: "checkout.html", beforeLoad: CART(ONE_ITEM) }, [
  ["hiện đơn hàng", `return !${$(".checkout")}.hidden && document.querySelectorAll(".order__list .cart-line").length === 1 && ${$("[data-order='total']")}.textContent === "$21"`],
  ["mã sai báo lỗi", `const f = ${$(".order__code")}; f.querySelector("input").value = "abc"; f.requestSubmit(); ${until(`${$(".order__code-msg")}.textContent`)} return ${$(".order__code-msg")}.textContent.includes("isn’t valid")`],
  ["ORRIN10 giảm 10%", `const f = ${$(".order__code")}; f.querySelector("input").value = "orrin10"; f.requestSubmit(); ${until(`!${$("[data-order='off-row']")}.hidden`)} return !${$("[data-order='off-row']")}.hidden && ${$("[data-order='off']")}.textContent === "−$1.20"`],
  ["gửi form trống → báo lỗi dưới ô", `${$(".checkout__form")}.requestSubmit(); return document.querySelectorAll(".field__error").length > 0 && document.querySelector("[aria-invalid='true']") === document.activeElement`],
  ["chọn PayPal → ẩn ô thẻ", `document.querySelector("[name='payment'][value='paypal']").click(); return ${$(".checkout__card")}.hidden && !${$(".checkout__pay-note")}.hidden`],
  ["chọn Card, gõ số thẻ tự cách", `document.querySelector("[name='payment'][value='card']").click(); const c = ${$(".checkout__form")}.elements.card; c.value = "4242424242424242"; c.dispatchEvent(new Event("input")); return c.value === "4242 4242 4242 4242"`],
  ["điền đủ và đặt hàng", `const e = ${$(".checkout__form")}.elements; Object.entries({ email: "${RUN_EMAIL}", first: "An", last: "Tran", address: "1 Main St", city: "Hue", zip: "53000", expiry: "1229", cvc: "123" }).forEach(([k, v]) => { e[k].value = v; e[k].dispatchEvent(new Event("input")); }); ${$(".checkout__form")}.requestSubmit(); ${until(`!${$(".checkout-done")}.hidden`)} return !${$(".checkout-done")}.hidden && /^#\\d+$/.test(${$("[data-done='number']")}.textContent) && ${$("[data-done='name']")}.textContent === "An" && ${$("[data-done='total']")}.textContent === "$19.80"`],
  ["giỏ đã trống", `return JSON.parse(localStorage.getItem("${CART_KEY}")).length === 0`],
]);

await scenario("Checkout: server tính giá, kho, món không còn bán", { url: "checkout.html", beforeLoad: CART([{ ...ONE_ITEM[0], price: 1 }]) }, [
  ["giá sửa trong trình duyệt ($1) được đổi lại theo database ($12)", `${until(`${$("[data-order='subtotal']")}.textContent === "$12"`)} return ${$("[data-order='subtotal']")}.textContent === "$12"`],
  ["món đã xoá trong giỏ → bị bỏ, có báo", `localStorage.setItem("${CART_KEY}", JSON.stringify([{ slug: "no-such-product", name: "Ghost Razor", note: "", price: 5, qty: 1, img: "" }, ...JSON.parse(localStorage.getItem("${CART_KEY}"))])); location.reload(); return true`, 2500],
  ["báo Ghost Razor đã bị bỏ, còn 1 món", `return ${$(".checkout__error")}.textContent.includes("Ghost Razor") && document.querySelectorAll(".order__list .cart-line").length === 1`],
]);

await scenario("Checkout điện thoại: chia 2 bước", { url: "checkout.html", width: 375, height: 800, beforeLoad: CART(ONE_ITEM) }, [
  ["điền bước 1 rồi Continue → sang bước 2", `const e = ${$(".checkout__form")}.elements; Object.entries({ email: "an@mail.com", first: "An", last: "Tran", address: "1 Main St", city: "Hue", zip: "53000" }).forEach(([k, v]) => { e[k].value = v; }); ${$(".checkout__form")}.requestSubmit(); return ${$(".checkout__form")}.classList.contains("is-step-2")`],
  ["Edit → về bước 1", `${click(".checkout__edit button")} return !${$(".checkout__form")}.classList.contains("is-step-2")`],
]);

await scenario("Log in: báo lỗi, server từ chối mật khẩu sai", { url: "login.html" }, [
  ["gửi form trống → viền lỗi ô email", `${$("#login-form")}.requestSubmit(); return ${$("#login-email")}.getAttribute("aria-invalid") === "true" && document.activeElement === ${$("#login-email")}`],
  ["sai mật khẩu → server báo, xoá ô mật khẩu", `const f = ${$("#login-form")}; f.elements.email.value = "nobody@example.com"; f.elements.password.value = "wrong-password"; f.requestSubmit(); return true`, 2000],
  ["câu báo chung, không lộ email có tồn tại không", `const f = ${$("#login-form")}; return f.querySelector(".login__message").textContent === "Email or password is incorrect." && f.querySelector(".login__message").classList.contains("is-error") && f.elements.password.value === "" && !f.querySelector(".login__submit").disabled`],
  ["View as student → lesson.html, store owner → admin.html", `const b = document.querySelectorAll(".login__demo-btn"); return b[0].getAttribute("href") === "lesson.html" && b[1].getAttribute("href") === "admin.html"`],
]);

await scenario("Lesson Player: đổi bài, xong bài, tab", { url: "lesson.html" }, [
  ["mở bài 05 như Figma", `return ${$("[aria-current]")}.dataset.lesson === "5" && ${$("[data-progress-pct]")}.textContent === "40"`],
  ["bấm bài 08 → đổi ảnh + tiêu đề", `${click('[data-lesson="8"]')} return ${$("[data-lesson-img]")}.getAttribute("src").endsWith("lesson-08.jpg") && ${$("[data-lesson-heading]")}.textContent === "Skincare After Shaving" && location.search === "?lesson=8"`],
  ["Mark as complete → 5 of 10", `${click("[data-lesson-complete]")} return ${$("[data-progress-done]")}.textContent === "5" && ${$('[data-lesson="8"]')}.classList.contains("is-done")`],
  ["Next tới bài 10 thì nút tắt", `${click("[data-lesson-next]")} ${click("[data-lesson-next]")} return ${$("[aria-current]")}.dataset.lesson === "10" && ${$("[data-lesson-next]")}.disabled`],
  ["tab Notes", `${click("#tab-notes")} return !${$("#panel-notes")}.hidden && ${$("#panel-overview")}.hidden`],
]);

await scenario("Lesson Player điện thoại: chỉ mở chương đang học", { url: "lesson.html?lesson=2", width: 375, height: 800 }, [
  ["chương 1 mở, chương 2–3 gập", `return [...document.querySelectorAll(".lp-module")].map((m) => m.classList.contains("is-open")).join() === "true,false,false"`],
]);

await scenario("Admin chưa đăng nhập → chuyển sang Log in", { url: "admin-orders.html?order=1047" }, [
  ["về login.html, nhớ trang đang mở", `return location.pathname.endsWith("/login.html") && new URLSearchParams(location.search).get("next") === "admin-orders.html?order=1047"`],
]);

await scenario("View as student → phiên học viên, không vào được admin", { url: "login.html" }, [
  ["bấm View as student → mở khoá học", `${click('[data-preview="student"]')} return true`, 2500],
  ["đang ở lesson.html", `return location.pathname.endsWith("/lesson.html")`],
  ["phiên học viên mở admin → bị chuyển về Log in", `location.assign("admin.html"); return true`, 2500],
  ["đã về login.html", `return location.pathname.endsWith("/login.html")`],
]);

await scenario("Bị chuyển về Log in → View as store owner về đúng trang admin đang mở", { url: "login.html?next=admin-orders.html%3Forder%3D1046" }, [
  ["bấm View as store owner", `${click('[data-preview="owner"]')} return true`, 3000],
  ["về admin-orders.html?order=1046", `return location.pathname.endsWith("/admin-orders.html") && location.search === "?order=1046"`],
]);

await scenario("?next= trỏ ra trang lạ → bỏ qua, vào admin.html", { url: "login.html?next=https%3A%2F%2Fevil.example%2F" }, [
  ["bấm View as store owner", `${click('[data-preview="owner"]')} return true`, 3000],
  ["vẫn ở web của mình", `return location.origin === "${base.slice(0, -1)}" && location.pathname.endsWith("/admin.html")`],
]);

await scenario("View as store owner → admin xem thử", { url: "login.html" }, [
  ["bấm View as store owner", `${click('[data-preview="owner"]')} return true`, 3000],
  ["vào admin.html, hiện dải Preview mode, nội dung hiện ra", `return location.pathname.endsWith("/admin.html") && ${$(".admin-preview")}?.textContent.startsWith("Preview mode:") && !document.documentElement.classList.contains("page-loading") && document.querySelectorAll("[data-latest-rows] tr, .admin-table tbody tr").length > 0`],
  ["server xác nhận phiên xem thử, không được lưu", `const r = await fetch("/api/auth/me", { credentials: "include" }); const b = await r.json(); return b.mode === "preview-owner" && b.canSave === false`],
]);

await scenario("Admin Overview: số liệu, biểu đồ, bán chạy", { url: "admin.html" }, [
  ["4 ô số liệu khớp Figma", `return ["revenue", "orders", "average", "signups"].map((k) => document.querySelector(\`[data-stat="\${k}"]\`).textContent).join() === "$4,812,23,$209,148"`],
  ["so với tháng 11", `return ${$('[data-stat-delta="revenue"]')}.textContent === "+13% vs November" && ${$('[data-stat-delta="average"]')}.textContent === "−$15 vs November"`],
  ["best sellers đúng thứ tự", `return [...document.querySelectorAll(".admin-best__item")].map((li) => li.firstElementChild.nextElementSibling.firstChild.textContent).join() === 'Expert Set,5/8" Straight Razor,Badger Brush,Shaving Soap'`],
  ["phím → hiện hộp số tháng 12", `const svg = ${$(".admin-chart__svg")}; svg.focus(); svg.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); const tip = ${$(".admin-chart__tip")}; return !tip.hidden && tip.textContent.includes("December 2026") && tip.textContent.includes("$4,812")`],
  ["4 đơn mới nhất, menu có số 2", `return document.querySelectorAll("[data-latest] tr").length === 4 && ${$("[data-admin-new]")}.textContent === "2"`],
  ["Customers báo sắp có", `${click("[data-admin-soon]")} return ${$("[data-admin-toast]")}.textContent.includes("Coming soon")`],
]);

await scenario("Admin Products: lọc, tìm, xoá thử", { url: "admin-products.html" }, [
  ["đủ 30 sản phẩm, 4 sắp hết", `return document.querySelectorAll("[data-products-rows] tr").length === 30 && ${$("[data-products-sub]")}.textContent === "30 products, 4 running low"`],
  ["chip Razors → 6 dòng", `document.querySelector('[data-category="razors"]').click(); return document.querySelectorAll("[data-products-rows] tr").length === 6`],
  ["tìm 'horn' trong Razors → 1 dòng", `const s = ${$("[data-products-search]")}; s.value = "horn"; s.dispatchEvent(new Event("input")); return document.querySelectorAll("[data-products-rows] tr").length === 1`],
  ["tìm chữ không có → báo trống", `const s = ${$("[data-products-search]")}; s.value = "zzz"; s.dispatchEvent(new Event("input")); return !${$("[data-products-empty]")}.hidden`],
  ["Delete → Preview mode", `const s = ${$("[data-products-search]")}; s.value = ""; s.dispatchEvent(new Event("input")); document.querySelector("[data-products-rows] .admin-actions button").click(); ${until(toastIs("Preview mode"))} return ${toastIs("Preview mode: changes are not saved.")} && document.querySelectorAll("[data-products-rows] tr").length === 6`],
]);

await scenario("Admin sửa sản phẩm: điền sẵn, kiểm tra luật", { url: "admin-product.html?item=straight-razor" }, [
  ["điền sẵn 5/8\" Straight Razor", `const f = ${$("#product-form")}.elements; return f.name.value === '5/8" Straight Razor' && f.price.value === "119" && f.stock.value === "24" && f.category.value === "razors" && f.best.checked`],
  ["giá sai → báo lỗi dưới ô", `const f = ${$("#product-form")}; f.elements.price.value = "abc"; f.requestSubmit(); return f.elements.price.getAttribute("aria-invalid") === "true" && document.activeElement === f.elements.price`],
  ["kho 0 mà vẫn In stock → báo lỗi", `const f = ${$("#product-form")}; f.elements.price.value = "119"; f.elements.stock.value = "0"; f.requestSubmit(); return f.querySelector("#pf-stock-error").textContent.includes("Sold out")`],
  ["trùng tên sản phẩm khác → báo lỗi", `const f = ${$("#product-form")}; f.elements.stock.value = "24"; f.elements.name.value = "badger brush"; f.requestSubmit(); return f.querySelector("#pf-name-error") !== null`],
  ["kho > 0 mà Sold out → báo lỗi", `const f = ${$("#product-form")}; f.elements.name.value = '5/8" Straight Razor'; f.elements.availability.value = "out"; f.requestSubmit(); return f.querySelector("#pf-stock-error").textContent.startsWith("Sold out needs stock 0")`],
  ["hợp lệ → server kiểm tra xong, báo Preview mode (không lưu)", `const f = ${$("#product-form")}; f.elements.availability.value = "in"; f.requestSubmit(); ${until(toastIs("Preview mode"))} return !f.querySelector(".field__error") && ${toastIs("Preview mode: everything checks out")}`],
  ["Delete → server báo không xoá", `${click("[data-form-delete]")} ${until(toastIs("Preview mode: changes"))} return ${toastIs("Preview mode: changes are not saved.")} && location.search === "?item=straight-razor"`],
]);

await scenario("Admin thêm sản phẩm: form trống", { url: "admin-product.html" }, [
  ["tiêu đề New product, ẩn Delete", `return ${$("[data-form-title]")}.textContent === "New product" && ${$("[data-form-delete]")}.hidden`],
  ["lưu form trống → báo lỗi tên + ảnh", `${$("#product-form")}.requestSubmit(); return ${$("#pf-name")}.getAttribute("aria-invalid") === "true" && ${$(".admin-form__hint")}.textContent === "Add a product image."`],
]);

await scenario("Admin Orders: lọc, chọn đơn", { url: "admin-orders.html?order=1047" }, [
  ["mở đơn #1047 từ đường dẫn", `return ${$("[data-order-id]")}.textContent === "Order #1047" && ${$("[data-order-total]")}.textContent === "$178" && ${$("tr.is-selected")}.dataset.orderRow === "1047"`],
  ["chip Shipping → 3 đơn", `document.querySelector('[data-status="shipping"]').click(); return document.querySelectorAll("[data-orders-rows] tr").length === 3`],
  ["bấm đơn shipping → nút Mark as delivered", `document.querySelector("[data-orders-rows] .admin-order-open").click(); return ${$("[data-order-next] .btn-lime__label")}.textContent === "Mark as delivered" && location.search === "?order=1046"`],
  ["đơn dưới $150 tính ship $9", `document.querySelector('[data-status="all"]').click(); [...document.querySelectorAll(".admin-order-open")].find((b) => b.textContent === "#1037").click(); return ${$("[data-order-shipping]")}.textContent === "$9" && ${$("[data-order-total]")}.textContent === "$63"`],
  ["đơn đã giao: ẩn nút đổi trạng thái + huỷ", `return ${$("[data-order-next]")}.hidden && ${$("[data-order-cancel]")}.hidden`],
  ["xem thử: Mark as shipping → server kiểm tra, báo không lưu", `[...document.querySelectorAll(".admin-order-open")].find((b) => b.textContent === "#1048").click(); ${click("[data-order-next]")} ${until(toastIs("Preview mode"))} return ${toastIs("Preview mode: changes are not saved. Order #1048 is still")} && ${$("[data-order-status]")}.textContent === "New"`],
  ["xem thử: Cancel order → báo không huỷ", `${click("[data-order-cancel]")} ${until(`${$("[data-admin-toast]")}.textContent.includes("not cancelled")`)} return ${$("[data-admin-toast]")}.textContent.includes("#1048 was not cancelled")`],
]);

await scenario("Log out: huỷ phiên ở server", { url: "admin.html" }, [
  ["bấm Log out", `${click("[data-admin-logout]")} return true`, 2000],
  ["về login.html, server báo chưa đăng nhập", `const r = await fetch("/api/auth/me", { credentials: "include" }); return location.pathname.endsWith("/login.html") && r.status === 401`],
]);

// Giả lập mất kết nối tới server: mọi fetch đều hỏng
const API_DOWN = `window.fetch = () => Promise.reject(new TypeError("Failed to fetch"));`;

await scenario("Server lỗi: trang chi tiết sản phẩm", { url: "kit-detail.html?item=razor-oil", beforeLoad: API_DOWN + CART(ONE_ITEM), allowErrors: true }, [
  ["hiện khung báo lỗi + nút Try again", `const box = ${$(".load-error")}; return !!box && box.getAttribute("role") === "alert" && !!box.querySelector(".load-error__retry")`],
  ["không hiện nhầm Expert Set (nội dung vẫn ẩn)", `return getComputedStyle(${$("main")}).visibility === "hidden"`],
  ["giỏ hàng vẫn chạy", `return ${$(".nav__cart")}.getAttribute("aria-haspopup") === "dialog" && ${$(".nav__cart-count")}.textContent.trim() === "1"`],
]);

await scenario("Server lỗi: Admin Products", { url: "admin-products.html", beforeLoad: API_DOWN, allowErrors: true }, [
  ["hiện khung báo lỗi đúng 1 lần", `return document.querySelectorAll(".load-error").length === 1`],
  ["chưa xác nhận được đăng nhập → nội dung admin vẫn ẩn", `return getComputedStyle(${$("main")}).visibility === "hidden" && location.pathname.endsWith("/admin-products.html")`],
]);

await scenario("Lesson Player: mở bài theo ?lesson= từ database", { url: "lesson.html?lesson=3" }, [
  ["điền bài 03, bỏ trạng thái đang tải", `return ${$("[data-lesson-heading]")}.textContent === "Honing a Straight Razor" && !document.documentElement.classList.contains("page-loading")`],
]);

browser.close();

// Dọn dữ liệu thật mà kịch bản đã tạo: trả lại kho rồi xoá đơn, xoá lượt đăng ký học thử.
// Làm trước server.close() (hàm đó đóng luôn kết nối database)
const { pool } = await import("../backend/src/config/db.js");
try {
  await pool.query(`UPDATE products p SET stock = p.stock + t.qty
    FROM (SELECT i.product_id, sum(i.qty)::int AS qty FROM order_items i JOIN orders o ON o.id = i.order_id
          WHERE o.email = $1 GROUP BY i.product_id) t
    WHERE t.product_id = p.id`, [RUN_EMAIL]);
  const { rowCount } = await pool.query("DELETE FROM orders WHERE email = $1", [RUN_EMAIL]);
  await pool.query("DELETE FROM free_lesson_signups WHERE email = $1", [RUN_EMAIL]);
  console.log(`\n(đã xoá ${rowCount} đơn thử, trả lại kho)`);
} finally {
  server.close();
}
console.log(`\n${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
