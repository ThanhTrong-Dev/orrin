// Kiểm tra nhanh: mở từng trang, báo lỗi JS, console.error, ảnh hỏng, font lỗi, file 404,
// script viết thẳng trong HTML (server chặn bằng CSP).
//   node tools/smoke.mjs [thư mục frontend, mặc định frontend]
import { PAGES, serve, launch, openTab, previewOwner } from "./lib/browser.mjs";

const root = process.argv[2] || "frontend";
const port = 5599;
const server = serve(root, port);
const browser = await launch(port + 100);
await previewOwner(browser, `http://127.0.0.1:${port}/`); // trang admin cần phiên chủ shop (xem thử)
let problems = 0;
for (const pg of PAGES) {
  for (const width of [1440, 375]) {
    const tab = await openTab(browser, { width });
    await tab.goto(`http://127.0.0.1:${port}/${pg}`, 2000);
    const broken = await tab.evaluate(`[...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute("src")).map(i => i.getAttribute("src"))
      .concat([...document.fonts].filter(f => f.status === "error").map(f => "font " + f.family))
      // Server bật CSP (helmet): script viết thẳng trong HTML và thuộc tính on...= sẽ bị chặn
      .concat([...document.querySelectorAll("script:not([src])")].length ? ["script viết thẳng trong HTML (CSP sẽ chặn)"] : [])
      .concat([...document.querySelectorAll("*")].flatMap(e => [...e.attributes].filter(a => /^on/.test(a.name)).map(a => a.name + "= trên <" + e.tagName.toLowerCase() + "> (CSP sẽ chặn)")))`);
    const issues = [...tab.errors, ...broken.map((b) => "Hỏng: " + b)];
    console.log(`${issues.length ? "✗" : "✓"} ${pg} @${width}`);
    issues.forEach((i) => console.log("    " + i));
    problems += issues.length;
    await tab.close();
  }
}
if (server.notFound.size) { console.log("File 404:", [...server.notFound].join(", ")); problems++; }
browser.close(); server.close();
console.log(problems ? `${problems} vấn đề` : "Không có vấn đề");
process.exit(problems ? 1 : 0);
