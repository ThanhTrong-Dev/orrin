// Phân quyền theo loại phiên (REFACTOR.md 3.6.1). Dùng cho các route admin ở Giai đoạn 11.
import { HttpError } from "../utils/http-error.js";
import { findUserById } from "../repositories/users.repository.js";

export const ADMIN_MODES = new Set(["owner", "preview-owner"]);

// Đọc trang admin: chủ shop thật hoặc xem thử chủ shop.
// Chủ shop thật: kiểm tra lại tài khoản mỗi lần (phiên nhớ 30 ngày; tài khoản bị xoá / hạ quyền thì hết quyền ngay)
export async function requireAdmin(req, res, next) {
  const mode = req.session?.mode;
  if (!mode) throw new HttpError(401, "NOT_SIGNED_IN", "Please log in.");
  if (!ADMIN_MODES.has(mode)) throw new HttpError(403, "FORBIDDEN", "This page is for the store owner.");
  if (mode === "owner") {
    const user = await findUserById(req.session.userId);
    if (!user || user.role !== "admin") {
      await new Promise((resolve) => req.session.destroy(resolve));
      throw new HttpError(401, "NOT_SIGNED_IN", "Please log in.");
    }
  }
  next();
}

// Đặt ngay trước bước ghi database: xem thử thì đã kiểm tra xong mọi luật nhưng không lưu.
// wouldSave = dữ liệu lẽ ra sẽ lưu, để giao diện cho người xem thấy.
export function previewGuard(req, wouldSave) {
  if (req.session?.mode !== "owner") {
    const err = new HttpError(403, "PREVIEW_READ_ONLY", "Preview mode: changes are not saved.");
    err.extra = { wouldSave };
    throw err;
  }
}
