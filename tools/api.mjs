// Test API: gọi thẳng từng đường /api, kiểm tra mã trả về và nội dung.
//   node tools/api.mjs
// Dùng app Express thật + database trong backend/.env (chỉ đọc, không sửa dữ liệu).
import { serve } from "./lib/browser.mjs";

const port = 5597;
const server = serve("frontend", port);
const base = `http://127.0.0.1:${port}/api`;

let passed = 0;
let failed = 0;

// [mô tả, đường dẫn, mã mong đợi, hàm kiểm tra nội dung (tuỳ chọn), tuỳ chọn fetch]
const CASES = [
  ["health: server + database sống", "/health", 200, (b) => b.ok === true && b.db === true],
  ["danh sách mặc định: 9 món, 4 trang, 30 món", "/products", 200, (b) => b.items.length === 9 && b.page === 1 && b.totalPages === 4 && b.total === 30],
  ["thứ tự popular: 3 bộ kit đứng đầu", "/products?limit=3", 200, (b) => b.items.map((p) => p.slug).join() === "foundation-set,expert-set,master-set"],
  ["lọc razors: 6 món, đều là razors", "/products?category=razors&limit=100", 200, (b) => b.total === 6 && b.items.every((p) => p.category === "razors")],
  ["giá giảm dần", "/products?sort=price_desc&limit=100", 200, (b) => b.items.every((p, i, a) => i === 0 || a[i - 1].priceCents >= p.priceCents)],
  ["giá tăng dần", "/products?sort=price_asc&limit=100", 200, (b) => b.items.every((p, i, a) => i === 0 || a[i - 1].priceCents <= p.priceCents)],
  ["trang 4: còn 3 món", "/products?page=4", 200, (b) => b.items.length === 3],
  ["trang quá số trang: danh sách rỗng", "/products?page=9", 200, (b) => b.items.length === 0 && b.total === 30],
  ["loại sai → 400 + lỗi trường category", "/products?category=abc", 400, (b) => b.error.code === "VALIDATION_ERROR" && !!b.error.fields.category],
  ["sort sai → 400", "/products?sort=cheap", 400, (b) => !!b.error.fields.sort],
  ["limit > 100 → 400", "/products?limit=101", 400, (b) => !!b.error.fields.limit],
  ["page chữ → 400", "/products?page=abc", 400, (b) => !!b.error.fields.page],
  ["tham số lạ → 400", "/products?price=1", 400, (b) => b.error.message.includes("price")],
  ["chi tiết Expert Set: giá cent, ảnh, bài học", "/products/expert-set", 200, (b) => b.priceCents === 28900 && b.image.url.endsWith(".png") && b.lessons.join() === "3,4,6" && b.details.box.length === 4],
  ["món lẻ không có bài học", "/products/razor-oil", 200, (b) => b.lessons.length === 0 && b.stock === 47],
  ["slug không có → 404", "/products/no-such-thing", 404, (b) => b.error.code === "NOT_FOUND"],
  ["slug sai dạng → 400", "/products/Bad_Slug", 400, (b) => !!b.error.fields.slug],
  ["khoá học: 3 chương, 10 bài, chưa lộ video", "/courses/orrin-course", 200, (b) => b.modules.length === 3 && b.modules.flatMap((m) => m.lessons).length === 10 && b.modules.flatMap((m) => m.lessons).every((l) => l.videoUrl === null)],
  ["khoá học không có → 404", "/courses/nope", 404, (b) => b.error.code === "NOT_FOUND"],
  ["đường API không có → 404 JSON", "/nothing-here", 404, (b) => b.error.code === "NOT_FOUND"],
  ["JSON hỏng → 400 BAD_JSON", "/products", 400, (b) => b.error.code === "BAD_JSON", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{oops" }],
  ["body quá 100KB → 413", "/products", 413, (b) => b.error.code === "PAYLOAD_TOO_LARGE", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: "x".repeat(200_000) }) }],
];

for (const [label, path, status, check, init] of CASES) {
  let ok = false;
  let detail = "";
  try {
    const res = await fetch(base + path, init);
    const body = await res.json();
    ok = res.status === status && (!check || check(body));
    if (!ok) detail = ` (mã ${res.status}: ${JSON.stringify(body).slice(0, 160)})`;
    if (ok && res.headers.get("cache-control") !== "no-store") { ok = false; detail = " (thiếu Cache-Control: no-store)"; }
  } catch (e) { detail = ` (lỗi: ${e.message})`; }
  console.log(`  ${ok ? "✓" : "✗"} ${label}${detail}`);
  ok ? passed++ : failed++;
}

server.close();
console.log(`\n${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
