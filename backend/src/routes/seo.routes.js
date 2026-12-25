// robots.txt + sitemap.xml cho máy tìm kiếm. Tạo lúc chạy để có đúng tên miền và đủ trang sản phẩm.
import { Router } from "express";
import { query } from "../config/db.js";
import { siteUrl } from "../config/site.js";

const PAGES = ["", "course.html", "shaving-kits.html", "free-lesson.html", "about.html"];

export const seoRouter = Router();

seoRouter.get("/robots.txt", (req, res) => {
  res.type("text").send([
    "User-agent: *",
    // Admin, checkout, login, lesson không chặn ở đây: các trang đó có <meta name="robots" content="noindex">,
    // máy tìm kiếm phải vào được mới đọc được thẻ đó
    "Disallow: /api/",
    `Sitemap: ${siteUrl(req)}/sitemap.xml`,
    "",
  ].join("\n"));
});

seoRouter.get("/sitemap.xml", async (req, res) => {
  const base = siteUrl(req);
  const { rows } = await query("SELECT slug, updated_at FROM products WHERE is_active ORDER BY position");
  const url = (loc, lastmod) =>
    `  <url><loc>${loc.replace(/&/g, "&amp;")}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ""}</url>`;
  res.type("application/xml").send([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PAGES.map((page) => url(`${base}/${page}`)),
    ...rows.map((p) => url(`${base}/kit-detail.html?item=${p.slug}`, p.updated_at)),
    "</urlset>",
    "",
  ].join("\n"));
});
