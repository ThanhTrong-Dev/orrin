// Ảnh nhẹ hơn: trình duyệt nào báo nhận được WebP (header Accept có "image/webp") thì gửi bản .webp
// nằm cạnh ảnh gốc (tạo sẵn, nhẹ khoảng một nửa). Trình duyệt cũ vẫn nhận ảnh .jpg / .png gốc.
// HTML, CSS, JS và database giữ nguyên đường dẫn .jpg / .png, không phải sửa gì.
import fs from "node:fs";
import path from "node:path";

const IMAGE = /^\/assets\/images\/.+\.(?:jpe?g|png)$/i;

export function webpImages(root) {
  // Danh sách ảnh có bản .webp, đọc 1 lần lúc chạy server (không hỏi ổ đĩa ở mỗi lần tải ảnh)
  const imagesDir = path.join(root, "assets", "images");
  const hasWebp = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".webp")) hasWebp.add("/" + path.relative(root, full).split(path.sep).join("/"));
    }
  };
  if (fs.existsSync(imagesDir)) walk(imagesDir);

  return (req, res, next) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || !IMAGE.test(req.path)) return next();
    // Cache (trình duyệt, CDN) phải giữ riêng bản WebP và bản gốc theo Accept
    res.vary("Accept");
    const webp = req.path.replace(/\.(?:jpe?g|png)$/i, ".webp");
    if (hasWebp.has(webp) && /\bimage\/webp\b/.test(req.get("accept") || "")) {
      req.url = webp + req.url.slice(req.path.length); // giữ nguyên ?query nếu có
    }
    next();
  };
}
