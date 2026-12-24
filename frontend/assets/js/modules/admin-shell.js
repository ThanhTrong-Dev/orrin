/* ==========================================================
   KHUNG ADMIN (4 trang admin): số đơn mới cạnh "Orders",
   2 mục Customers / Free lesson emails chưa có trang thì báo "sắp có".
   ========================================================== */
import { getOrders } from "../services/api.js";
import { toast } from "../utils/admin.js";

export async function initAdminShell() {
  const side = document.querySelector(".admin-side");
  if (!side) return;

  const orders = await getOrders();
  const fresh = orders.filter((order) => order.status === "new").length;
  side.querySelectorAll("[data-admin-new]").forEach((badge) => {
    badge.textContent = fresh || "";
    badge.setAttribute("aria-label", `${fresh} new orders`);
  });

  side.querySelectorAll("[data-admin-soon]").forEach((btn) => {
    btn.addEventListener("click", () => toast("Coming soon: this page isn't part of the demo yet."));
  });
}
