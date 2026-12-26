/* ==========================================================
   KHUNG ADMIN (4 trang admin)
   - Kiểm tra phiên trước khi hiện trang: chưa đăng nhập (hoặc phiên học viên) thì chuyển
     sang login.html?next=<trang đang mở>. Trả false để main.js không chạy các phần còn lại.
   - Phiên xem thử chủ shop: hiện dải "Preview mode" trên đầu trang.
   - "Log out": huỷ phiên ở server rồi về trang Log in.
   - Số đơn mới cạnh "Orders"; Customers / Free lesson emails chưa có trang thì báo "sắp có".
   - Tablet / điện thoại (≤1024px): nút 2 gạch mở menu phủ kín màn hình (setupMenu).
   ========================================================== */
import { getOrders, getSession, logOut } from "../services/api.js";
import { el } from "../utils/dom.js";
import { forgetNewOrders, showNewOrders, toast } from "../utils/admin.js";

const ADMIN_MODES = ["owner", "preview-owner"];

// Menu tablet / điện thoại: bấm nút 2 gạch → menu phủ kín (CSS .admin-side.is-open).
// Đóng khi: bấm lại nút, bấm 1 mục, phím Esc, hoặc màn hình nới rộng về desktop.
function setupMenu(side) {
  const toggle = side.querySelector(".admin-side__toggle");
  if (!toggle) return;

  // Khoá (inert) mọi thứ ngoài menu để phím Tab không chạy ra trang phía sau
  function lockOutside(lock) {
    for (let node = side; node.parentElement && node !== document.body; node = node.parentElement) {
      [...node.parentElement.children].forEach((sibling) => {
        if (sibling !== node && sibling.tagName !== "SCRIPT") sibling.inert = lock;
      });
    }
  }

  function setMenu(open) {
    lockOutside(open);
    side.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open); // khoá cuộn trang
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  toggle.addEventListener("click", () => setMenu(!side.classList.contains("is-open")));
  side.querySelectorAll(".admin-nav__item").forEach((item) => {
    item.addEventListener("click", () => setMenu(false));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && side.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 1025px)").addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });
}

export async function initAdminShell() {
  const side = document.querySelector(".admin-side");
  if (!side) return null;
  setupMenu(side); // trước khi chờ server, để nút bấm được ngay

  const session = await getSession();
  if (!session || !ADMIN_MODES.includes(session.mode)) {
    forgetNewOrders();
    const here = location.pathname.split("/").pop() + location.search;
    location.replace(`login.html?next=${encodeURIComponent(here)}`);
    return false;
  }

  // Module admin khác đọc chế độ ở đây (vd xoá: chủ shop thật mới hỏi xác nhận)
  document.documentElement.dataset.adminMode = session.mode;

  // Góc trên phải: tên tài khoản thật (xem thử giữ "Store owner" / "SO")
  const userBox = document.querySelector(".admin-top__user");
  if (session.mode === "owner" && session.user?.name && userBox) {
    const initials = session.user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
    userBox.querySelector("span:not(.topbar__avatar)").textContent = session.user.name;
    userBox.querySelector(".topbar__avatar").textContent = initials;
  }

  if (session.mode === "preview-owner") {
    document.querySelector(".admin-main")?.prepend(
      el("p", { class: "admin-preview", role: "status" },
        el("strong", {}, "Preview mode:"), " look around and try every form, changes are not saved. ",
        el("a", { class: "admin-preview__link", href: "login.html" }, "Owner log in")),
    );
  }

  // Log out: vẫn là link về login.html (tắt JS vẫn đi được), có JS thì huỷ phiên trước
  side.querySelectorAll("[data-admin-logout]").forEach((link) => {
    link.addEventListener("click", async (event) => {
      event.preventDefault();
      forgetNewOrders();
      try {
        await logOut();
      } finally {
        location.assign(link.getAttribute("href"));
      }
    });
  });

  const orders = await getOrders();
  const fresh = orders.filter((order) => order.status === "new").length;
  showNewOrders(fresh);

  side.querySelectorAll("[data-admin-soon]").forEach((btn) => {
    btn.addEventListener("click", () => toast("Coming soon: this page isn't part of the demo yet."));
  });

  return session;
}
