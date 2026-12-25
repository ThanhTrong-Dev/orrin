// Test API: gọi thẳng từng đường /api, kiểm tra mã trả về và nội dung.
//   node tools/api.mjs
// Dùng app Express thật + database trong backend/.env. Chỉ đọc dữ liệu shop; phần đăng nhập
// tạo 1 tài khoản tạm (mật khẩu ngẫu nhiên) rồi xoá ngay khi xong, kể cả khi test lỗi.
import { randomBytes } from "node:crypto";
import { serve } from "./lib/browser.mjs";
import { pool } from "../backend/src/config/db.js";
import bcrypt from "../backend/node_modules/bcryptjs/index.js";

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

// Gọi 1 đường, kiểm tra mã + nội dung. cookie: "hũ" cookie dùng chung giữa các lần gọi (giả trình duyệt)
async function run([label, path, status, check, init = {}], cookie) {
  let ok = false;
  let detail = "";
  try {
    const headers = { ...init.headers };
    if (cookie?.value) headers.Cookie = cookie.value;
    const res = await fetch(base + path, { ...init, headers });
    const setCookie = res.headers.get("set-cookie");
    if (cookie && setCookie) {
      cookie.raw = setCookie;
      cookie.value = /Expires=Thu, 01 Jan 1970/.test(setCookie) ? "" : setCookie.split(";")[0];
    }
    const body = res.status === 204 ? null : await res.json();
    ok = res.status === status && (!check || check(body, res));
    if (!ok) detail = ` (mã ${res.status}: ${JSON.stringify(body).slice(0, 160)})`;
    if (ok && res.headers.get("cache-control") !== "no-store") { ok = false; detail = " (thiếu Cache-Control: no-store)"; }
  } catch (e) { detail = ` (lỗi: ${e.message})`; }
  console.log(`  ${ok ? "✓" : "✗"} ${label}${detail}`);
  ok ? passed++ : failed++;
}

console.log("Sản phẩm, khoá học");
for (const c of CASES) await run(c);

// --- Đăng nhập ---
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const TEMP_EMAIL = `api-test-${randomBytes(4).toString("hex")}@example.com`;
const TEMP_PASSWORD = randomBytes(18).toString("base64url");

try {
  await pool.query("INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, 'API test', 'admin')",
    [TEMP_EMAIL, await bcrypt.hash(TEMP_PASSWORD, 4)]);

  console.log("\nĐăng nhập, phiên xem thử, đăng xuất");
  const jar = { value: "" };
  for (const c of [
    ["chưa đăng nhập: /auth/me → 401", "/auth/me", 401, (b) => b.error.code === "NOT_SIGNED_IN"],
    ["gửi form (không phải JSON) → 415", "/auth/login", 415, (b) => b.error.code === "UNSUPPORTED_MEDIA_TYPE",
      { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "email=a%40b.co&password=x" }],
    ["body trống → 400 báo từng ô", "/auth/login", 400, (b) => b.error.code === "VALIDATION_ERROR" && (b.error.message === "Request body is missing." || (!!b.error.fields.email && !!b.error.fields.password)), { method: "POST", headers: { "Content-Type": "application/json" } }],
    ["email sai dạng → 400 lỗi ô email", "/auth/login", 400, (b) => !!b.error.fields.email, json({ email: "abc", password: "x" })],
    ["email không có tài khoản → 401 câu chung", "/auth/login", 401, (b) => b.error.message === "Email or password is incorrect.", json({ email: "nobody@example.com", password: "whatever" })],
    ["sai mật khẩu → 401 cùng câu (không lộ email có tồn tại)", "/auth/login", 401, (b) => b.error.message === "Email or password is incorrect.", json({ email: TEMP_EMAIL, password: "wrong" })],
    ["xem thử: role lạ → 400", "/auth/preview", 400, (b) => !!b.error.fields.role, json({ role: "admin" })],
  ]) await run(c, jar);

  for (const c of [
    ["View as store owner → phiên xem thử, không được lưu", "/auth/preview", 200, (b) => b.mode === "preview-owner" && b.canSave === false && b.user === null, json({ role: "owner" })],
    ["/auth/me nhận phiên xem thử", "/auth/me", 200, (b) => b.mode === "preview-owner"],
    ["đăng nhập đúng → chủ shop, được lưu", "/auth/login", 200, (b) => b.mode === "owner" && b.canSave === true && b.user.email === TEMP_EMAIL && !("password_hash" in b.user), json({ email: TEMP_EMAIL.toUpperCase(), password: TEMP_PASSWORD })],
    ["cookie: HttpOnly + SameSite=Lax", "/auth/me", 200, () => /HttpOnly/i.test(jar.raw) && /SameSite=Lax/i.test(jar.raw)],
    ["/auth/me nhận chủ shop", "/auth/me", 200, (b) => b.mode === "owner" && b.user.email === TEMP_EMAIL],
    ["đăng xuất → 204", "/auth/logout", 204, null, json({})],
    ["sau đăng xuất: /auth/me → 401", "/auth/me", 401],
  ]) await run(c, jar);

  // Tài khoản bị xoá khi đang đăng nhập → phiên hết hiệu lực
  await run(["đăng nhập lại", "/auth/login", 200, (b) => b.mode === "owner", json({ email: TEMP_EMAIL, password: TEMP_PASSWORD })], jar);
  await pool.query("DELETE FROM users WHERE email = $1", [TEMP_EMAIL]);
  await run(["tài khoản bị xoá → phiên hết hiệu lực (401)", "/auth/me", 401], jar);

  // Giới hạn đăng nhập sai: 5 lần / 5 phút. Ở trên đã sai 4 lần (2 lỗi 400 + 2 lỗi 401)
  await run(["sai lần thứ 5 → vẫn 401", "/auth/login", 401, null, json({ email: "nobody@example.com", password: "x" })]);
  await run(["sai lần thứ 6 → 429 khoá tạm", "/auth/login", 429, (b) => b.error.code === "TOO_MANY_REQUESTS" && b.error.message.includes("5 minutes"), json({ email: "nobody@example.com", password: "x" })]);
} finally {
  await pool.query("DELETE FROM users WHERE email = $1", [TEMP_EMAIL]);
}

server.close();
console.log(`\n${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
