// Dùng chung cho các công cụ kiểm tra: server tĩnh + điều khiển Chrome headless qua DevTools Protocol.
// Không cần cài thư viện nào, chỉ cần Node 22+ và Chrome (hoặc Edge).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

export const PAGES = [
  "index.html", "course.html", "free-lesson.html", "about.html", "shaving-kits.html",
  "kit-detail.html?item=expert-set", "kit-detail.html?item=razor-oil", "checkout.html",
  "login.html", "lesson.html",
  "admin.html", "admin-products.html", "admin-product.html?item=straight-razor", "admin-product.html", "admin-orders.html",
];

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TYPES = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".otf": "font/otf", ".ttf": "font/ttf", ".woff2": "font/woff2", ".json": "application/json",
};

// Server tĩnh phục vụ thư mục frontend; ghi lại mọi đường dẫn bị 404
export function serve(root, port) {
  const notFound = new Set();
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = path.join(root, urlPath === "/" ? "index.html" : urlPath);
    fs.readFile(file, (err, data) => {
      if (err) { notFound.add(urlPath); res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(data);
    });
  }).listen(port);
  return { notFound, close: () => server.close() };
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium",
  ];
  const found = candidates.find((p) => p && fs.existsSync(p));
  if (!found) throw new Error("Không tìm thấy Chrome/Edge. Đặt biến môi trường CHROME_PATH.");
  return found;
}

// Mở Chrome headless, trả về hàm send() gọi lệnh DevTools và hàm on() nghe sự kiện
export async function launch(debugPort) {
  const profile = path.join(os.tmpdir(), `orrin-check-${debugPort}`);
  const proc = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${debugPort}`,
    "--no-first-run", "--hide-scrollbars", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) {
    await sleep(250);
    try { version = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json(); } catch {}
  }
  if (!version) throw new Error("Chrome không khởi động được");
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener("open", resolve));
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else listeners.forEach((fn) => fn(msg));
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve) => {
    const msgId = ++id;
    pending.set(msgId, resolve);
    ws.send(JSON.stringify({ id: msgId, method, params, sessionId }));
  });
  const on = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  const close = () => { ws.close(); proc.kill(); };
  return { send, on, close };
}

// Mở một tab mới, gom lỗi JS + console.error; trả về các hàm tiện dùng trên tab đó
export async function openTab(browser, { width = 1440, height = 900, beforeLoad } = {}) {
  const { send, on } = browser;
  const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
  const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
  const errors = [];
  const off = on((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Runtime.exceptionThrown") {
      const d = m.params.exceptionDetails;
      errors.push("Lỗi JS: " + (d.exception?.description || d.text));
    }
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      errors.push("console.error: " + m.params.args.map((a) => a.value ?? a.description).join(" "));
    }
  });
  await send("Runtime.enable", {}, sessionId);
  await send("Page.enable", {}, sessionId);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
  if (beforeLoad) await send("Page.addScriptToEvaluateOnNewDocument", { source: beforeLoad }, sessionId);

  // Chạy biểu thức JS trong trang; await được Promise; ném lỗi nếu biểu thức lỗi
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "lỗi evaluate");
    return r.result?.result?.value;
  };
  const goto = async (url, wait = 1500) => {
    await send("Page.navigate", { url }, sessionId);
    await sleep(wait);
  };
  const close = async () => { off(); await send("Target.closeTarget", { targetId }); };
  return { send: (m, p) => send(m, p, sessionId), evaluate, goto, errors, close };
}
