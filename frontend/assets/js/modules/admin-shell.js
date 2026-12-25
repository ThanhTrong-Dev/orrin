/* ==========================================================
   KHUNG ADMIN (4 trang admin)
   - Kiểm tra phiên trước khi hiện trang: chưa đăng nhập (hoặc phiên học viên) thì chuyển
     sang login.html?next=<trang đang mở>. Trả false để main.js không chạy các phần còn lại.
   - Phiên xem thử chủ shop: hiện dải "Preview mode" trên đầu trang.
   - "Log out": huỷ phiên ở server rồi về trang Log in.
   - Số đơn mới cạnh "Orders"; Customers / Free lesson emails chưa có trang thì báo "sắp có".
   ========================================================== */
import { getOrders, getSession, logOut } from "../services/api.js";
import { el } from "../utils/dom.js";
import { toast } from "../utils/admin.js";

const ADMIN_MODES = ["owner", "preview-owner"];

export async function initAdminShell() {
  const side = document.querySelector(".admin-side");
  if (!side) return null;

  const session = await getSession();
  if (!session || !ADMIN_MODES.includes(session.mode)) {
    const here = location.pathname.split("/").pop() + location.search;
    location.replace(`login.html?next=${encodeURIComponent(here)}`);
    return false;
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
      try {
        await logOut();
      } finally {
        location.assign(link.getAttribute("href"));
      }
    });
  });

  const orders = await getOrders();
  const fresh = orders.filter((order) => order.status === "new").length;
  side.querySelectorAll("[data-admin-new]").forEach((badge) => {
    badge.textContent = fresh || "";
    badge.setAttribute("aria-label", `${fresh} new orders`);
  });

  side.querySelectorAll("[data-admin-soon]").forEach((btn) => {
    btn.addEventListener("click", () => toast("Coming soon: this page isn't part of the demo yet."));
  });

  return session;
}
