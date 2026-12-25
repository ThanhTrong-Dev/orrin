// Luật đơn hàng ở trang admin
import { z } from "zod";

export const ORDER_STATUSES = ["new", "shipping", "delivered", "cancelled"];

// Đổi trạng thái chỉ đi tới (giống nút trên trang admin-orders):
// new → shipping / cancelled, shipping → delivered / cancelled; delivered và cancelled là cuối
export const NEXT_STATUS = {
  new: ["shipping", "cancelled"],
  shipping: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export const orderParams = z.strictObject({
  id: z.coerce.number({ error: "Order number must be a number." }).int().min(1).max(2_000_000_000),
});

export const orderStatusBody = z.strictObject({
  status: z.enum(ORDER_STATUSES, { error: `Status must be one of: ${ORDER_STATUSES.join(", ")}.` }),
});
