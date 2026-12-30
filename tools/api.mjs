// Test API: gọi thẳng từng đường /api, kiểm tra mã trả về và nội dung.
//   node tools/api.mjs
// Dùng app Express thật + database trong backend/.env. Phần đăng nhập tạo 1 tài khoản tạm
// (mật khẩu ngẫu nhiên); phần admin thêm 1 sản phẩm thử. Cả hai bị xoá khi xong, kể cả khi test lỗi.
import { randomBytes } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";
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

// Ảnh PNG thật (một màu) kích thước w × h, để thử tải ảnh lên
function png(w, h) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])));
    return Buffer.concat([len, Buffer.from(type), data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; // 8 bit, RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x9a)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// PNG thật 800 × 800 nhưng sửa phần đầu thành 4 tỉ × 4 tỉ px (khối IEND vẫn còn)
function hugePng() {
  const buf = Buffer.from(png(800, 800));
  buf.writeUInt32BE(4_000_000_000, 16);
  buf.writeUInt32BE(4_000_000_000, 20);
  return buf;
}

// Ảnh chụp nhanh dữ liệu ghi được: so trước / sau khi xem thử để chắc không có gì bị lưu
async function dbSnapshot() {
  const { rows: [r] } = await pool.query(`SELECT
    (SELECT md5(string_agg(p::text, '|' ORDER BY id)) FROM products p) AS products,
    (SELECT count(*) FROM uploads) AS uploads,
    (SELECT md5(string_agg(o::text, '|' ORDER BY id)) FROM orders o) AS orders`);
  return JSON.stringify(r);
}

// --- Đăng nhập ---
// Thêm header (vd Origin) vào 1 yêu cầu đã dựng sẵn
const withHeaders = (init, headers) => ({ ...init, headers: { ...init.headers, ...headers } });
const json = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const TEMP_EMAIL = `api-test-${randomBytes(4).toString("hex")}@example.com`;
const TEMP_PASSWORD = randomBytes(18).toString("base64url");
const TEST_NAME = `API Test Razor ${randomBytes(3).toString("hex")}`;
const createdSlugs = [];
let tempOrderId = null;
let cancelOrderId = null;
// Mốc giờ lấy từ database (đồng hồ máy có thể lệch vài giây)
const { rows: [{ now: testStart }] } = await pool.query("SELECT now()");

const ORDER_EMAIL = `api-order-${randomBytes(4).toString("hex")}@example.com`;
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

  // --- Admin: thêm / sửa / xoá sản phẩm (làm trước bài test khoá đăng nhập ở cuối) ---
  console.log("\nAdmin sản phẩm: quyền, xem thử không lưu, chủ shop lưu thật");
  const send = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const image = { type: "image/png", data: png(800, 800).toString("base64") };
  const good = { name: TEST_NAME, note: "Test note", category: "razors", description: "Made by tools/api.mjs.",
    price: "119.50", stock: "7", availability: "in", bestSeller: true, image };
  const expertEdit = { name: "Expert Set", note: "Course + 4 tools", category: "sets", price: "289", stock: "12", availability: "in" };

  await run(["chưa đăng nhập: GET /admin/products → 401", "/admin/products", 401, (b) => b.error.code === "NOT_SIGNED_IN"], { value: "" });
  const student = { value: "" };
  await run(["xem thử học viên", "/auth/preview", 200, null, json({ role: "student" })], student);
  await run(["học viên: thêm sản phẩm → 403", "/admin/products", 403, (b) => b.error.code === "FORBIDDEN", send("POST", good)], student);

  const preview = { value: "" };
  await run(["xem thử chủ shop", "/auth/preview", 200, null, json({ role: "owner" })], preview);
  const before = await dbSnapshot();
  for (const c of [
    ["xem thử: đọc danh sách admin (có cả món ẩn)", "/admin/products", 200, (b) => b.items.length >= 30 && b.items.every((p) => typeof p.hidden === "boolean")],
    ["xem thử: thêm hợp lệ → 403 PREVIEW_READ_ONLY + wouldSave", "/admin/products", 403, (b) => b.error.code === "PREVIEW_READ_ONLY" && b.error.wouldSave.priceCents === 11950 && b.error.wouldSave.pill === "Best seller" && b.error.wouldSave.image.width === 800 && /^api-test-razor-/.test(b.error.wouldSave.slug), send("POST", good)],
    ["xem thử: sửa hợp lệ → 403 + wouldSave giữ slug, ảnh cũ", "/admin/products/expert-set", 403, (b) => b.error.code === "PREVIEW_READ_ONLY" && b.error.wouldSave.slug === "expert-set" && b.error.wouldSave.image === "unchanged", send("PATCH", expertEdit)],
    ["xem thử: xoá → 403, không xoá", "/admin/products/expert-set", 403, (b) => b.error.code === "PREVIEW_READ_ONLY" && b.error.wouldSave.isActive === false, send("DELETE", {})],
    ["xem thử vẫn kiểm tra đủ: kho 0 mà In stock → 400 ô stock", "/admin/products", 400, (b) => b.error.fields.stock.startsWith("Stock is 0"), send("POST", { ...good, stock: "0" })],
    ["kho > 0 mà Sold out → 400 ô stock", "/admin/products", 400, (b) => b.error.fields.stock.startsWith("Sold out needs stock 0"), send("POST", { ...good, availability: "out" })],
    ["giá sai dạng → 400 ô price", "/admin/products", 400, (b) => !!b.error.fields.price, send("POST", { ...good, price: "12.345" })],
    ["giá quá $2,000 → 400", "/admin/products", 400, (b) => b.error.fields.price.includes("2,000"), send("POST", { ...good, price: "2000.01" })],
    ["trường lạ → 400", "/admin/products", 400, (b) => b.error.code === "VALIDATION_ERROR", send("POST", { ...good, isActive: false })],
    ["thêm mà thiếu ảnh → 400 ô image", "/admin/products", 400, (b) => b.error.fields.image === "Add a product image.", send("POST", { ...good, image: undefined })],
    ["ảnh cụt (chỉ có phần đầu) → 400", "/admin/products", 400, (b) => b.error.fields.image.includes("valid"), send("POST", { ...good, image: { type: "image/png", data: png(800, 800).subarray(0, 60).toString("base64") } })],
    ["ảnh khai 4 tỉ px → 400 (không phải 500)", "/admin/products", 400, (b) => b.error.fields.image.includes("at most"), send("POST", { ...good, image: { type: "image/png", data: hugePng().toString("base64") } })],
    ["ảnh 799 × 800 → 400 ô image", "/admin/products", 400, (b) => b.error.fields.image.includes("799 × 800"), send("POST", { ...good, image: { type: "image/png", data: png(799, 800).toString("base64") } })],
    ["khai JPG nhưng file là PNG → 400", "/admin/products", 400, (b) => b.error.fields.image.includes("valid JPG or PNG"), send("POST", { ...good, image: { ...image, type: "image/jpeg" } })],
    ["ảnh > 2 MB → 400", "/admin/products", 400, (b) => b.error.fields.image === "Image is larger than 2 MB.", send("POST", { ...good, image: { type: "image/png", data: "A".repeat(2_850_000) } })],
    ["trùng tên món khác (không phân biệt hoa thường) → 409 ô name", "/admin/products", 409, (b) => b.error.code === "NAME_TAKEN" && !!b.error.fields.name, send("POST", { ...good, name: "expert set" })],
    ["sửa món không có → 404", "/admin/products/no-such-thing", 404, null, send("PATCH", expertEdit)],
    ["đơn hàng: đúng 23 đơn mẫu (không có đơn thật), tháng mẫu 12/2026, mới nhất trước, giá lúc mua", "/admin/orders", 200, (b) => b.items.length === 23 && b.period.name === "December 2026" && b.items[0].id >= b.items[1].id && b.items.find((o) => o.id === 1047)?.items[0].unitPriceCents === 11900 && b.items.find((o) => o.id === 1047).totalCents === 17800 && b.items.find((o) => o.id === 1048).customer.address === "12 Elm Road, Austin, TX 78701"],
    ["số liệu: 5 tháng trước, tháng 11 có 19 đơn", "/admin/stats", 200, (b) => b.months.length === 5 && b.months[0].label === "Jul" && b.months[4].name === "November 2026" && b.months[4].orders === 19 && b.signups === 148],
    ["xem thử: New → Shipping hợp lệ → 403 PREVIEW_READ_ONLY", "/admin/orders/1048", 403, (b) => b.error.code === "PREVIEW_READ_ONLY" && b.error.wouldSave.from === "new" && b.error.wouldSave.status === "shipping", send("PATCH", { status: "shipping" })],
    ["New → Delivered (nhảy bước) → 422", "/admin/orders/1048", 422, (b) => b.error.code === "INVALID_STATUS_TRANSITION" && b.error.allowed.join() === "shipping,cancelled", send("PATCH", { status: "delivered" })],
    ["đơn đã giao không đổi được → 422", "/admin/orders/1045", 422, (b) => b.error.current === "delivered" && b.error.allowed.length === 0, send("PATCH", { status: "cancelled" })],
    ["trạng thái lạ → 400", "/admin/orders/1048", 400, (b) => !!b.error.fields.status, send("PATCH", { status: "lost" })],
    ["đơn không có → 404", "/admin/orders/999999", 404, null, send("PATCH", { status: "shipping" })],
    ["số đơn sai dạng → 400", "/admin/orders/abc", 400, (b) => !!b.error.fields.id, send("PATCH", { status: "shipping" })],
  ]) await run(c, preview);
  await run(["học viên: xem đơn hàng → 403", "/admin/orders", 403], student);
  const after = await dbSnapshot();
  const same = before === after;
  console.log(`  ${same ? "✓" : "✗"} database không đổi sau mọi lệnh xem thử`);
  same ? passed++ : failed++;

  const owner = { value: "" };
  await run(["chủ shop đăng nhập", "/auth/login", 200, null, json({ email: TEMP_EMAIL, password: TEMP_PASSWORD })], owner);
  let slug = "";
  await run(["chủ shop: thêm → 201, slug từ tên, ảnh api/images/", "/admin/products", 201, (b) => {
    slug = b.slug; createdSlugs.push(b.slug);
    return /^api-test-razor-[0-9a-f]{6}$/.test(b.slug) && b.priceCents === 11950 && b.pill === "Best seller" && /^api\/images\/\d+$/.test(b.image.url);
  }, send("POST", good)], owner);
  await run(["cửa hàng thấy món mới", `/products/${slug}`, 200, (b) => b.name === TEST_NAME && b.stock === 7], owner);

  // Ảnh tải lên: ai cũng xem được, cache lâu (không đi qua run vì run đòi no-store)
  const { rows: [up] } = await pool.query("SELECT image_url FROM products WHERE slug = $1", [slug]);
  const imgRes = await fetch(`http://127.0.0.1:${port}/${up?.image_url}`);
  const imgOk = imgRes.status === 200 && imgRes.headers.get("content-type") === "image/png" && /immutable/.test(imgRes.headers.get("cache-control"))
    && Buffer.from(await imgRes.arrayBuffer()).equals(png(800, 800));
  console.log(`  ${imgOk ? "✓" : "✗"} ảnh đã lưu: 200 image/png, cache immutable, đúng từng byte`);
  imgOk ? passed++ : failed++;
  await run(["ảnh không có → 404", "/images/999999999", 404], owner);

  for (const c of [
    ["chủ shop: sửa giá, tắt Best seller, giữ ảnh, giữ slug", `/admin/products/${slug}`, 200, (b) => b.slug === slug && b.priceCents === 9900 && b.pill === null && b.image.url === up.image_url, send("PATCH", { ...good, price: 99, bestSeller: false, image: undefined })],
    ["thay ảnh: ảnh mới, ảnh cũ bị xoá", `/admin/products/${slug}`, 200, (b) => b.image.url !== up.image_url, send("PATCH", good)],
    ["ảnh cũ sau khi thay → 404", `/${up.image_url.replace(/^api\//, "")}`, 404],
    ["đổi tên: slug vẫn giữ", `/admin/products/${slug}`, 200, (b) => b.slug === slug && b.name === `${TEST_NAME} v2`, send("PATCH", { ...good, name: `${TEST_NAME} v2`, image: undefined })],
    ["chủ shop: xoá → ẩn", `/admin/products/${slug}`, 200, (b) => b.deleted === true, send("DELETE", {})],
    ["món đã ẩn: cửa hàng → 404", `/products/${slug}`, 404],
    ["món đã ẩn: sửa → 404", `/admin/products/${slug}`, 404, null, send("PATCH", good)],
    ["admin vẫn thấy món ẩn (hidden: true) cho đơn cũ", "/admin/products", 200, (b) => b.items.some((p) => p.slug === slug && p.hidden === true)],
  ]) await run(c, owner);

  // Chủ shop đổi trạng thái: dùng 1 đơn tạm (không đụng đơn mẫu), xoá trong finally
  const { rows: [tmp] } = await pool.query(`INSERT INTO orders (customer_name, email, address_line, city, zip, country, subtotal_cents, shipping_cents, total_cents)
    VALUES ('API Test', 'api-test@example.com', '1 Test Road', 'Austin', '78701', 'United States', 1200, 900, 2100) RETURNING id`);
  tempOrderId = tmp.id;
  await pool.query("INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, qty) SELECT $1, id, name, 1200, 1 FROM products WHERE slug = 'razor-oil'", [tempOrderId]);
  // Đơn tạm thứ 2 (2 lọ razor oil) để thử huỷ đơn trả hàng về kho
  const { rows: [tmp2] } = await pool.query(`INSERT INTO orders (customer_name, email, address_line, city, zip, country, subtotal_cents, shipping_cents, total_cents)
    VALUES ('API Test', 'api-test@example.com', '1 Test Road', 'Austin', '78701', 'United States', 2400, 900, 3300) RETURNING id`);
  const cancelId = tmp2.id;
  cancelOrderId = cancelId;
  await pool.query("INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, qty) SELECT $1, id, name, 1200, 2 FROM products WHERE slug = 'razor-oil'", [cancelId]);
  const oilStock = async () => (await pool.query("SELECT stock FROM products WHERE slug = 'razor-oil'")).rows[0].stock;
  const stockBefore = await oilStock();
  for (const c of [
    ["chủ shop: New → Shipping → 200", `/admin/orders/${tempOrderId}`, 200, (b) => b.status === "shipping", send("PATCH", { status: "shipping" })],
    ["chủ shop: Shipping → New (lùi) → 422", `/admin/orders/${tempOrderId}`, 422, (b) => b.error.current === "shipping", send("PATCH", { status: "new" })],
    ["chủ shop: Shipping → Delivered → 200", `/admin/orders/${tempOrderId}`, 200, (b) => b.status === "delivered", send("PATCH", { status: "delivered" })],
    ["đơn đã giao: huỷ → 422", `/admin/orders/${tempOrderId}`, 422, null, send("PATCH", { status: "cancelled" })],
    ["chủ shop: chỉ thấy đơn thật (có đơn tạm, không có đơn mẫu)", "/admin/orders", 200, (b) => b.items.some((o) => o.id === tempOrderId) && b.items.every((o) => o.id < 1026 || o.id > 1048)],
    ["chủ shop: đổi đơn mẫu → 404", "/admin/orders/1048", 404, null, send("PATCH", { status: "shipping" })],
    ["chủ shop: huỷ đơn mới → 200", `/admin/orders/${cancelId}`, 200, (b) => b.status === "cancelled", send("PATCH", { status: "cancelled" })],
    ["chủ shop: số liệu 5 tháng trước tính từ đơn thật", "/admin/stats", 200, (b) => b.months.length === 5 && typeof b.signups === "number" && b.months.every((m) => Number.isInteger(m.kitsCents))],
  ]) await run(c, owner);
  // Huỷ đơn → kho razor oil +2. Đơn tạm không trừ kho lúc tạo, nên trừ lại 2 ngay cho kho về như cũ
  const restocked = (await oilStock()) === stockBefore + 2;
  await pool.query("UPDATE products SET stock = stock - 2 WHERE slug = 'razor-oil'");
  console.log(`  ${restocked ? "✓" : "✗"} huỷ đơn: trả 2 cái về kho`);
  restocked ? passed++ : failed++;
  for (const c of [
    ["xem thử: không thấy đơn thật (tên / email khách)", "/admin/orders", 200, (b) => b.items.length === 23 && !b.items.some((o) => o.id === tempOrderId)],
    ["xem thử: đổi đơn thật → 404", `/admin/orders/${tempOrderId}`, 404, null, send("PATCH", { status: "cancelled" })],
  ]) await run(c, preview);

  // Tài khoản bị xoá khi đang đăng nhập → phiên hết hiệu lực
  await run(["đăng nhập lại", "/auth/login", 200, (b) => b.mode === "owner", json({ email: TEMP_EMAIL, password: TEMP_PASSWORD })], jar);
  await pool.query("DELETE FROM users WHERE email = $1", [TEMP_EMAIL]);
  await run(["tài khoản bị xoá → mất quyền admin ngay (401)", "/admin/orders", 401], jar);
  await run(["tài khoản bị xoá → phiên hết hiệu lực (401)", "/auth/me", 401], jar);

  // Khách đặt hàng: giá / giảm giá / phí ship do server tính, trừ kho, lưu đơn thật
  console.log("\nKhách đặt hàng, mã giảm giá, đăng ký học thử");
  const price = async (slug) => (await pool.query("SELECT price_cents, stock FROM products WHERE slug = $1", [slug])).rows[0];
  const oil = await price("razor-oil");
  const expert = await price("expert-set");
  const contact = { email: ORDER_EMAIL, phone: "", firstName: "Api", lastName: "Buyer", address: "1 Test Road", city: "Austin", zip: "78701", country: "United States" };
  const sub = oil.price_cents * 2 + expert.price_cents;
  const off = Math.round(sub * 0.1);
  for (const c of [
    ["mã ORRIN10 (chữ thường) → 10%", "/discounts/validate", 200, (b) => b.code === "ORRIN10" && b.percent === 10, json({ code: "orrin10" })],
    ["mã sai → 404", "/discounts/validate", 404, null, json({ code: "NOPE" })],
    ["mã trống → 400", "/discounts/validate", 400, null, json({ code: " " })],
    ["đặt hàng: giá + giảm 10% + ship do server tính", "/orders", 201,
      (b) => b.subtotalCents === sub && b.discountCents === off && b.shippingCents === (sub >= 15000 ? 0 : 900) && b.totalCents === sub - off + b.shippingCents && b.itemCount === 3,
      json({ ...contact, discountCode: "orrin10", items: [{ slug: "razor-oil", qty: 1 }, { slug: "expert-set", qty: 1, color: "Brown" }, { slug: "razor-oil", qty: 1 }] })],
    ["CSRF: Origin trang khác → 403", "/orders", 403, (b) => b.error.code === "FORBIDDEN_ORIGIN", withHeaders(json({ ...contact, items: [{ slug: "razor-oil", qty: 1 }] }), { Origin: "https://evil.example" })],
    ["CSRF: trình duyệt báo cross-site → 403", "/orders", 403, null, withHeaders(json({ ...contact, items: [{ slug: "razor-oil", qty: 1 }] }), { "Sec-Fetch-Site": "cross-site" })],
    ["Origin đúng trang → qua (400 vì thiếu dữ liệu)", "/orders", 400, null, withHeaders(json({}), { Origin: `http://127.0.0.1:${port}` })],
    ["gửi kèm giá → 400 (giá không bao giờ lấy từ trình duyệt)", "/orders", 400, null, json({ ...contact, items: [{ slug: "razor-oil", qty: 1, price: 1 }] })],
    ["11 cái 1 món → 400 ô items", "/orders", 400, (b) => b.error.fields.items.includes("Max 10"), json({ ...contact, items: [{ slug: "razor-oil", qty: 11 }] })],
    ["2 dòng cộng lại 11 cái → 409", "/orders", 409, (b) => b.error.code === "TOO_MANY", json({ ...contact, items: [{ slug: "razor-oil", qty: 6 }, { slug: "razor-oil", qty: 5 }] })],
    ["2 màu cộng lại 12 bộ → 409 (giới hạn 10 tính cả món)", "/orders", 409, (b) => b.error.code === "TOO_MANY", json({ ...contact, items: [{ slug: "expert-set", qty: 6, color: "Black" }, { slug: "expert-set", qty: 6, color: "Brown" }] })],
    ["món không có → 409 kèm slug", "/orders", 409, (b) => b.error.code === "ITEM_UNAVAILABLE" && b.error.slug === "no-such", json({ ...contact, items: [{ slug: "no-such", qty: 1 }] })],
    ["món đã xoá (ẩn) → 409", "/orders", 409, (b) => b.error.code === "ITEM_UNAVAILABLE", json({ ...contact, items: [{ slug: createdSlugs[0] ?? "no-such", qty: 1 }] })],
    ["màu strop lạ → 400", "/orders", 400, (b) => !!b.error.fields.items, json({ ...contact, items: [{ slug: "expert-set", qty: 1, color: "Pink" }] })],
    ["mã giảm giá sai → 400 ô discountCode, không lưu", "/orders", 400, (b) => !!b.error.fields.discountCode, json({ ...contact, discountCode: "FREE", items: [{ slug: "razor-oil", qty: 1 }] })],
    ["giỏ trống, thiếu ô, nước lạ → 400 từng ô", "/orders", 400, (b) => !!b.error.fields.items && !!b.error.fields.country && !!b.error.fields.firstName, json({ email: ORDER_EMAIL, country: "Mars", items: [] })],
  ]) await run(c);
  const low = (await pool.query("SELECT slug, stock FROM products WHERE is_active AND stock BETWEEN 1 AND 9 ORDER BY stock LIMIT 1")).rows[0];
  if (low) await run([`mua quá kho (${low.slug}: còn ${low.stock}) → 409 OUT_OF_STOCK`, "/orders", 409, (b) => b.error.code === "OUT_OF_STOCK" && b.error.stock === low.stock, json({ ...contact, items: [{ slug: low.slug, qty: low.stock + 1 }] })]);
  {
    const { rows } = await pool.query(`SELECT o.is_sample, o.discount_code, o.customer_name, i.product_name, i.qty, i.color, i.unit_price_cents
      FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.email = $1 ORDER BY i.id`, [ORDER_EMAIL]);
    const after = { oil: await price("razor-oil"), expert: await price("expert-set") };
    const ok = rows.length === 2 && !rows[0].is_sample && rows[0].discount_code === "ORRIN10" && rows[0].customer_name === "Api Buyer"
      && rows[0].qty === 2 && rows[1].color === "Brown" && rows[1].unit_price_cents === expert.price_cents
      && after.oil.stock === oil.stock - 2 && after.expert.stock === expert.stock - 1;
    console.log(`  ${ok ? "✓" : "✗"} đúng 1 đơn thật trong database (gộp dòng trùng, giữ màu), kho đã trừ${ok ? "" : " " + JSON.stringify({ rows, after })}`);
    ok ? passed++ : failed++;
  }
  // Cùng món: dòng "không màu" và dòng "Black" là 1 → gộp 1 dòng trong đơn
  await run(["không màu + Black cùng món → 201", "/orders", 201, (b) => b.itemCount === 2,
    json({ ...contact, email: `merge-${ORDER_EMAIL}`, items: [{ slug: "expert-set", qty: 1 }, { slug: "expert-set", qty: 1, color: "Black" }] })]);
  {
    const { rows } = await pool.query(`SELECT i.qty, i.color FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.email = $1`, [`merge-${ORDER_EMAIL}`]);
    const ok = rows.length === 1 && rows[0].qty === 2 && rows[0].color === "Black";
    console.log(`  ${ok ? "✓" : "✗"} lưu 1 dòng Expert Set × 2, màu Black${ok ? "" : " " + JSON.stringify(rows)}`);
    ok ? passed++ : failed++;
  }
  // 4 đơn cùng lúc, 2 món theo thứ tự ngược nhau: không khoá chéo (trước đây có đơn bị 500)
  {
    const both = (reverse) => {
      const items = [{ slug: "razor-oil", qty: 1 }, { slug: "badger-brush", qty: 1 }];
      return fetch(base + "/orders", json({ ...contact, email: `race-${ORDER_EMAIL}`, items: reverse ? items.reverse() : items }));
    };
    const codes = (await Promise.all([both(false), both(true), both(false), both(true)])).map((r) => r.status);
    const ok = codes.every((c) => c === 201);
    console.log(`  ${ok ? "✓" : "✗"} 4 đơn cùng lúc, thứ tự món ngược nhau → đều 201${ok ? "" : " " + codes}`);
    ok ? passed++ : failed++;
  }
  // SEO: robots.txt, sitemap.xml, thẻ chia sẻ đúng món, Host giả không chèn được HTML
  {
    // Các đường này do app Express trả (server test ở trên chỉ chuyển /api sang app): chạy app riêng ở cổng ngẫu nhiên
    const { createApp } = await import("../backend/src/app.js");
    const site = createApp().listen(0);
    await new Promise((resolve) => site.once("listening", resolve));
    const at = (path) => fetch(`http://127.0.0.1:${site.address().port}${path}`).then((r) => r.text());
    const [robots, sitemap, kit] = await Promise.all([at("/robots.txt"), at("/sitemap.xml"), at("/kit-detail.html?item=razor-oil")]);
    site.close();
    const ok = robots.includes("Sitemap: http") && sitemap.includes("kit-detail.html?item=razor-oil") && sitemap.trim().endsWith("</urlset>")
      && kit.includes("<title>Razor Oil – Orrin</title>") && /og:image" content="http[^"]+og-image\.jpg"/.test(kit);
    console.log(`  ${ok ? "✓" : "✗"} robots.txt, sitemap.xml, thẻ chia sẻ trang sản phẩm theo ?item=`);
    ok ? passed++ : failed++;
  }
  // Ảnh: trình duyệt nhận WebP thì được bản .webp nhẹ hơn, trình duyệt cũ vẫn được ảnh gốc
  {
    const { createApp } = await import("../backend/src/app.js");
    const site = createApp().listen(0);
    await new Promise((resolve) => site.once("listening", resolve));
    const img = (accept) => fetch(`http://127.0.0.1:${site.address().port}/assets/images/shop/master-set-large.png`, { headers: { accept } })
      .then(async (r) => ({ type: r.headers.get("content-type"), vary: r.headers.get("vary") || "", size: (await r.arrayBuffer()).byteLength }));
    const [webp, plain] = await Promise.all([img("image/avif,image/webp,*/*"), img("*/*")]);
    site.close();
    const checks = [
      ["ảnh: Accept có image/webp → bản .webp nhẹ hơn", webp.type === "image/webp" && webp.size < plain.size && /accept/i.test(webp.vary)],
      ["ảnh: trình duyệt cũ → ảnh .png gốc", plain.type === "image/png" && /accept/i.test(plain.vary)],
    ];
    for (const [label, ok] of checks) {
      console.log(`  ${ok ? "✓" : "✗"} ${label}`);
      ok ? passed++ : failed++;
    }
  }

  for (const c of [
    ["học thử: đăng ký mới → 201", "/free-lesson", 201, null, json({ name: "Api", email: ORDER_EMAIL.toUpperCase(), tips: true })],
    ["học thử: cùng email lần nữa → 200, không trùng", "/free-lesson", 200, null, json({ name: "Api 2", email: ORDER_EMAIL })],
    ["học thử: email sai → 400", "/free-lesson", 400, (b) => !!b.error.fields.email, json({ name: "A", email: "x" })],
  ]) await run(c);
  {
    const { rows } = await pool.query("SELECT name, tips FROM free_lesson_signups WHERE email = $1", [ORDER_EMAIL]);
    const ok = rows.length === 1 && rows[0].name === "Api 2" && rows[0].tips === true;
    console.log(`  ${ok ? "✓" : "✗"} 1 dòng đăng ký, giữ đồng ý nhận tin${ok ? "" : " " + JSON.stringify(rows)}`);
    ok ? passed++ : failed++;
  }

  // Giới hạn đăng nhập sai: 5 lần / 5 phút. Ở trên đã sai 4 lần (2 lỗi 400 + 2 lỗi 401)
  await run(["sai lần thứ 5 → vẫn 401", "/auth/login", 401, null, json({ email: "nobody@example.com", password: "x" })]);
  await run(["sai lần thứ 6 → 429 khoá tạm", "/auth/login", 429, (b) => b.error.code === "TOO_MANY_REQUESTS" && b.error.message.includes("5 minutes"), json({ email: "nobody@example.com", password: "x" })]);
} finally {
  await pool.query("DELETE FROM users WHERE email = $1", [TEMP_EMAIL]);
  // Đơn thử của khách: trả lại kho rồi xoá; xoá lượt đăng ký học thử
  await pool.query(`UPDATE products p SET stock = p.stock + t.qty
    FROM (SELECT i.product_id, sum(i.qty)::int AS qty FROM order_items i JOIN orders o ON o.id = i.order_id
          WHERE o.email = $1 GROUP BY i.product_id) t
    WHERE t.product_id = p.id`, [ORDER_EMAIL]);
  for (const extra of [`merge-${ORDER_EMAIL}`, `race-${ORDER_EMAIL}`]) {
    await pool.query(`UPDATE products p SET stock = p.stock + t.qty
      FROM (SELECT i.product_id, sum(i.qty)::int AS qty FROM order_items i JOIN orders o ON o.id = i.order_id
            WHERE o.email = $1 GROUP BY i.product_id) t
      WHERE t.product_id = p.id`, [extra]);
    await pool.query("DELETE FROM orders WHERE email = $1", [extra]);
  }
  await pool.query("DELETE FROM orders WHERE email = $1", [ORDER_EMAIL]);
  await pool.query("DELETE FROM free_lesson_signups WHERE email = $1", [ORDER_EMAIL]);
  if (tempOrderId) await pool.query("DELETE FROM orders WHERE id = $1", [tempOrderId]);
  if (cancelOrderId) await pool.query("DELETE FROM orders WHERE id = $1", [cancelOrderId]);
  // Dọn sản phẩm thử, rồi mọi ảnh tạo ra trong lúc test mà không sản phẩm nào dùng
  for (const slug of createdSlugs) await pool.query("DELETE FROM products WHERE slug = $1", [slug]);
  await pool.query(`DELETE FROM uploads u WHERE u.created_at >= $1
    AND NOT EXISTS (SELECT 1 FROM products p WHERE p.image_url = 'api/images/' || u.id)`, [testStart]);
}

server.close();
console.log(`\n${passed} đạt, ${failed} lỗi`);
process.exit(failed ? 1 : 0);
