// Địa chỉ gốc của web (vd https://orrin.onrender.com). Đặt SITE_URL trong .env / Render để link chia sẻ,
// sitemap luôn đúng tên miền; không đặt thì lấy theo địa chỉ trình duyệt đang gọi.
export function siteUrl(req) {
  const fixed = process.env.SITE_URL?.replace(/\/+$/, "");
  if (fixed) return fixed;
  // Host do trình duyệt gửi, có thể bị giả: chỉ nhận tên miền / IP + cổng hợp lệ (không chèn được HTML)
  const host = req.get("host") ?? "";
  const safeHost = /^[a-z0-9.-]+(:\d{1,5})?$/i.test(host) ? host : "localhost";
  const proto = req.protocol === "https" ? "https" : "http";
  return `${proto}://${safeHost}`;
}
