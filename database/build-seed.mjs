// Tạo database/seed.sql từ dữ liệu front-end đang dùng (products.js, lessons.js, orders.js),
// để database giống hệt web hiện tại. Chạy: npm run db:seed-build (trong backend/).
// Giai đoạn 6 xoá các file data/ ở front-end; khi đó seed.sql là bản gốc, không chạy lại file này.
import { writeFileSync } from "node:fs";
import { PRODUCTS } from "../frontend/assets/js/data/products.js";
import { COURSE } from "../frontend/assets/js/data/lessons.js";
import { ORDERS, HISTORY } from "../frontend/assets/js/data/orders.js";

const FREE_SHIP_FROM = 150_00;
const SHIP_FEE = 9_00;
const MONTHS = { Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11 };

// Chuỗi SQL an toàn: nháy đơn nhân đôi
const s = (v) => (v == null ? "NULL" : `'${String(v).replaceAll("'", "''")}'`);
const j = (v) => `${s(JSON.stringify(v))}::jsonb`;
const cents = (usd) => Math.round(usd * 100);

const out = [
  "-- TỰ TẠO bởi database/build-seed.mjs. Đừng sửa tay: sửa dữ liệu nguồn rồi chạy lại.",
  "-- Chạy sau schema.sql (npm run db:setup làm cả hai).",
  "BEGIN;",
  "",
];

// --- Sản phẩm ---
out.push("-- Sản phẩm (thứ tự như trang Shaving Kits)");
Object.entries(PRODUCTS).forEach(([slug, p], i) => {
  const details = {};
  for (const key of ["more", "colors", "included", "materials", "box", "reviews"]) {
    if (p[key] !== undefined) details[key] = p[key];
  }
  out.push(
    "INSERT INTO products (slug, name, category, price_cents, stock, note, pill, description, image_url, image_alt, details, position) VALUES (" +
      [s(slug), s(p.name), s(p.category), cents(p.price), p.stock, s(p.note), s(p.pill), s(p.text), s(p.img), s(p.alt), j(details), i + 1].join(", ") +
      ");",
  );
});

// --- Khoá học ---
out.push("", "-- Khoá học, chương, bài");
out.push(`INSERT INTO courses (slug, title) VALUES ('orrin-course', ${s(COURSE.title)});`);
COURSE.modules.forEach((m, i) => {
  out.push(`INSERT INTO course_modules (course_id, position, name) SELECT id, ${i + 1}, ${s(m.name)} FROM courses WHERE slug = 'orrin-course';`);
});
COURSE.modules.forEach((m, i) => {
  for (const n of m.lessons) {
    const l = COURSE.lessons[n];
    out.push(
      "INSERT INTO lessons (course_id, module_id, number, title, heading, minutes, image_url, summary, takeaways, tools) " +
        `SELECT c.id, m.id, ${n}, ${s(l.title)}, ${s(l.heading)}, ${l.minutes}, ${s(l.img)}, ${s(l.text)}, ${j(l.takeaways)}, ${j(l.tools)} ` +
        `FROM courses c JOIN course_modules m ON m.course_id = c.id AND m.position = ${i + 1} WHERE c.slug = 'orrin-course';`,
    );
  }
});

// --- Bài học dùng từng bộ kit ---
out.push("", "-- Bài học dùng sản phẩm (mục Lessons That Use This Kit)");
for (const [slug, p] of Object.entries(PRODUCTS)) {
  for (const num of p.lessons || []) {
    out.push(
      "INSERT INTO product_lessons (product_id, lesson_id) SELECT p.id, l.id FROM products p, lessons l " +
        `WHERE p.slug = ${s(slug)} AND l.number = ${Number(num)};`,
    );
  }
}

// --- Mã giảm giá ---
out.push("", "-- Mã giảm giá", "INSERT INTO discount_codes (code, percent) VALUES ('ORRIN10', 10);");

// --- Đơn hàng mẫu ---
out.push("", "-- Đơn hàng mẫu tháng 12/2026 (khách hư cấu, email @example.com)");
for (const o of [...ORDERS].reverse()) {
  // "12 Elm Road, Austin, TX 78701" → địa chỉ, thành phố, bang, mã bưu điện
  const [line, city, regionZip] = o.address.split(", ");
  const [region, zip] = regionZip.split(" ");
  if (!line || !city || !region || !zip) throw new Error(`Địa chỉ đơn #${o.id} sai dạng: ${o.address}`);
  const items = o.items.map(([slug, qty]) => {
    const p = PRODUCTS[slug];
    if (!p) throw new Error(`Đơn #${o.id}: không có sản phẩm ${slug}`);
    return { slug, qty, name: p.name, price: cents(p.price) };
  });
  const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const shipping = subtotal >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
  out.push(
    "INSERT INTO orders (id, status, customer_name, email, address_line, city, region, zip, country, subtotal_cents, shipping_cents, total_cents, is_sample, created_at) VALUES (" +
      [o.id, s(o.status), s(o.name), s(o.email), s(line), s(city), s(region), s(zip), "'United States'", subtotal, shipping, subtotal + shipping, "true", s(o.date.replace("T", " "))].join(", ") +
      ");",
  );
  for (const it of items) {
    out.push(
      "INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, qty) " +
        `SELECT ${o.id}, id, ${s(it.name)}, ${it.price}, ${it.qty} FROM products WHERE slug = ${s(it.slug)};`,
    );
  }
}
// Đơn mới tạo sau này nối tiếp số lớn nhất
out.push("SELECT setval(pg_get_serial_sequence('orders', 'id'), (SELECT max(id) FROM orders));");

// --- Doanh thu các tháng trước ---
out.push("", "-- Tổng doanh thu tháng 7–11/2026 (biểu đồ Overview)");
for (const m of HISTORY.months) {
  const isNov = m.label === "Nov";
  out.push(
    `INSERT INTO monthly_sales (month, kits_cents, tools_cents, orders, signups) VALUES ('2026-${String(MONTHS[m.label]).padStart(2, "0")}-01', ` +
      `${cents(m.kits)}, ${cents(m.tools)}, ${isNov ? HISTORY.november.orders : "NULL"}, ${isNov ? HISTORY.november.signups : "NULL"});`,
  );
}

out.push("", "COMMIT;", "");
writeFileSync(new URL("./seed.sql", import.meta.url), out.join("\n"));
console.log(`Đã tạo database/seed.sql: ${Object.keys(PRODUCTS).length} sản phẩm, ${Object.keys(COURSE.lessons).length} bài, ${ORDERS.length} đơn.`);
