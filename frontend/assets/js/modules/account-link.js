/* ==========================================================
   NÚT "LOG IN" TRÊN NAV (mọi trang cửa hàng)
   Chủ shop đã đăng nhập (server còn nhớ phiên, 30 ngày): chữ "Log in" đổi thành tên tài khoản,
   bấm vào thì vào thẳng trang admin, không phải đăng nhập lại.
   Chỉ hỏi server khi trình duyệt có dấu đã đăng nhập (api.js), khách lạ không tốn request nào.
   Server tắt / lỗi: giữ nguyên "Log in", không báo lỗi.
   ========================================================== */
import { getSession, maybeSignedIn } from "../services/api.js";

export async function initAccountLink() {
  const links = [...document.querySelectorAll('.nav a[href="login.html"]')];
  if (!links.length || !maybeSignedIn()) return;

  let session;
  try {
    session = await getSession();
  } catch {
    return;
  }
  if (session?.mode !== "owner") return;

  const name = session.user?.name || session.user?.email || "My account";
  links.forEach((link) => {
    link.textContent = name;
    link.href = "admin.html";
    link.title = "Open the store dashboard";
  });
}
