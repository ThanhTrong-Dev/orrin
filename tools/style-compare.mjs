// So 2 bản chụp của tools/style-snapshot.mjs.
//   node tools/style-compare.mjs <bản trước> <bản sau>
// In tổng số thuộc tính khác và gom theo "nguyên nhân gốc" (bỏ các thuộc tính chỉ là hệ quả
// của kích thước như height, width, origin), để dễ tìm rule CSS gây lệch.
import fs from "node:fs";
import path from "node:path";

const [beforeDir, afterDir] = process.argv.slice(2);
if (!beforeDir || !afterDir) { console.log("Dùng: node tools/style-compare.mjs <bản trước> <bản sau>"); process.exit(1); }

const HEAD = /^\d+ (head|link|meta|title|script|style|noscript)\b/; // thẻ trong <head> không hiển thị
const DERIVED = /^(height|width|block-size|inline-size|perspective-origin|transform-origin|min-block-size|max-block-size|top|left|right|bottom|inset-.*|grid-template-rows|x|y|cx|cy|r|d)$/;
const load = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, file)));
const split = (s) => Object.fromEntries(s.replace(/127\.0\.0\.1:\d+/g, "H").split(";").filter(Boolean)
  .map((p) => { const i = p.indexOf(":"); return [p.slice(0, i), p.slice(i + 1)]; }));
const notFound = (dir) => [...new Set(fs.readdirSync(dir).filter((f) => f.startsWith("__404")).flatMap((f) => load(dir, f)))];

let total = 0;
let problems = 0;
const roots = new Map();
for (const run of fs.readdirSync(beforeDir).filter((f) => !f.startsWith("__"))) {
  if (!fs.existsSync(path.join(afterDir, run))) { console.log("Thiếu lần chạy:", run); problems++; continue; }
  const a = load(beforeDir, run), b = load(afterDir, run);
  if (b.errs.length) { console.log("Lỗi trong trang:", run, b.errs); problems++; }
  const ea = a.els.filter((e) => !HEAD.test(e[0])), eb = b.els.filter((e) => !HEAD.test(e[0]));
  if (ea.length !== eb.length) { console.log("Số phần tử khác:", run, ea.length, "→", eb.length); problems++; continue; }
  ea.forEach((x, i) => {
    for (let k = 1; k <= 3; k++) {
      if (x[k] === eb[i][k]) continue;
      const pa = split(x[k]), pb = split(eb[i][k]);
      for (const p of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
        if (pa[p] === pb[p]) continue;
        if (p.startsWith("--") && pa[p] === undefined) continue; // biến CSS mới thêm, không phải khác biệt hiển thị
        total++;
        if (DERIVED.test(p)) continue;
        const key = `${x[0].replace(/^\d+ /, "")}${["", "", "::before", "::after"][k]} | ${p}: ${String(pa[p]).slice(0, 60)} → ${String(pb[p]).slice(0, 60)}`;
        if (!roots.has(key)) roots.set(key, new Set());
        roots.get(key).add(run.replace(/\.json$/, ""));
      }
    }
  });
}
const nf = notFound(afterDir);
if (nf.length) { console.log("File 404:", nf.join(", ")); problems++; }
console.log("Tổng số thuộc tính khác:", total);
for (const [key, runs] of [...roots].sort().slice(0, 60)) console.log("  " + key, " ◂", [...runs].slice(0, 2).join(" "), runs.size > 2 ? `+${runs.size - 2}` : "");
process.exit(total || problems ? 1 : 0);
