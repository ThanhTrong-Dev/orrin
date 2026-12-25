// Thẻ chia sẻ og:image phải là đường dẫn đầy đủ (Facebook, Zalo không hiểu "/assets/...").
// HTML giữ "/assets/..." để chạy được cả bằng Live Server; khi server trả trang thì thêm tên miền vào trước.
import fs from "node:fs/promises";
import path from "node:path";
import { siteUrl } from "../config/site.js";
import { query } from "../config/db.js";

const SHARE_IMAGE = /(<meta (?:property|name)="(?:og|twitter):image" content=")\//g;

const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Trang chi tiết sản phẩm: máy đọc link (Facebook, Zalo, Google) không chạy JS, nên server điền sẵn
// tên + mô tả đúng món theo ?item= (mặc định Expert Set, giống product-detail.js)
async function productMeta(html, item) {
  const slug = typeof item === "string" && /^[a-z0-9-]{1,80}$/.test(item) ? item : "expert-set";
  const { rows } = await query("SELECT name, description, note FROM products WHERE slug = $1 AND is_active", [slug]);
  if (!rows[0]) return html;
  const title = escapeHtml(`${rows[0].name} – Orrin`);
  const desc = escapeHtml(rows[0].description || rows[0].note || rows[0].name);
  // Thay bằng hàm (không dùng chuỗi "$1..."): mô tả có ký tự "$" (giá tiền) không bị hiểu nhầm
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (m, start) => start + title)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (m, start) => start + desc);
}

export function shareMeta(root) {
  const cache = new Map(); // production: đọc file 1 lần
  return async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    let rel;
    try { rel = decodeURIComponent(req.path); } catch { return next(); } // đường dẫn mã hoá hỏng
    if (rel.endsWith("/")) rel += "index.html";
    else if (!path.extname(rel)) rel += ".html";
    if (!rel.endsWith(".html")) return next();
    const file = path.join(root, path.normalize(rel));
    if (!file.startsWith(root + path.sep)) return next(); // không cho ra ngoài thư mục web
    try {
      let html = cache.get(file);
      if (html === undefined) {
        html = await fs.readFile(file, "utf8");
        if (process.env.NODE_ENV === "production") cache.set(file, html);
      }
      if (!html.includes('content="/')) return next(); // trang không có thẻ chia sẻ: để express.static lo
      if (rel === "/kit-detail.html") html = await productMeta(html, req.query.item);
      res.type("html").send(html.replace(SHARE_IMAGE, `$1${siteUrl(req)}/`));
    } catch {
      next(); // không có file: express.static / 404 lo
    }
  };
}
