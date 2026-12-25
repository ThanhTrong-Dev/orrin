// Phân quyền theo loại phiên (REFACTOR.md 3.6.1). Dùng cho các route admin ở Giai đoạn 11.
import { HttpError } from "../utils/http-error.js";

export const ADMIN_MODES = new Set(["owner", "preview-owner"]);

// Đọc trang admin: chủ shop thật hoặc xem thử chủ shop
export function requireAdmin(req, res, next) {
  const mode = req.session?.mode;
  if (!mode) return next(new HttpError(401, "NOT_SIGNED_IN", "Please log in."));
  if (!ADMIN_MODES.has(mode)) return next(new HttpError(403, "FORBIDDEN", "This page is for the store owner."));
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
