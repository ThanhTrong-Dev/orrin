// Lớp chặn ghi thứ 2 (REFACTOR.md 3.6.1): mọi lệnh ghi database của admin đi qua đây.
// Phiên không phải chủ shop thật thì ném lỗi ngay, kể cả khi route lỡ quên gọi previewGuard.
import { withTransaction } from "../config/db.js";

export function ownerTransaction(session, fn) {
  if (session?.mode !== "owner") {
    throw new Error(`Chặn ghi database: phiên "${session?.mode ?? "không có"}" không phải chủ shop`);
  }
  return withTransaction(fn);
}
