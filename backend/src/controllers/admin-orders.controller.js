// Đơn hàng + số liệu cho trang admin (REFACTOR.md 3.6). Đổi trạng thái theo thứ tự 3.6.1:
// zod → luật cần database (đơn có không, đổi đúng chiều không) → wouldSave → previewGuard → ownerTransaction
import { previewGuard } from "../middleware/auth.js";
import { ownerTransaction } from "../repositories/write-guard.js";
import {
  listOrders, findOrderStatus, updateOrderStatus, listMonthlySales, listRealMonthlySales, currentPeriod, countSignupsThisMonth,
} from "../repositories/admin-orders.repository.js";
import { NEXT_STATUS } from "../validators/admin-orders.js";
import { HttpError, notFound } from "../utils/http-error.js";

// "12 Elm Road, Austin, TX 78701" (ngoài Mỹ thì thêm tên nước)
function addressOf(row) {
  const parts = [row.address_line, row.city, [row.region, row.zip].filter(Boolean).join(" ")];
  if (row.country && row.country !== "United States") parts.push(row.country);
  return parts.filter(Boolean).join(", ");
}

const toOrder = (row) => ({
  id: row.id,
  status: row.status,
  createdAt: row.created_at,
  customer: { name: row.customer_name, email: row.email, phone: row.phone, address: addressOf(row) },
  items: row.items,
  subtotalCents: row.subtotal_cents,
  discountCents: row.discount_cents,
  discountCode: row.discount_code,
  shippingCents: row.shipping_cents,
  totalCents: row.total_cents,
});

// Chủ shop chỉ thấy đơn khách đặt thật. Xem thử (ai cũng vào được) chỉ thấy đơn mẫu,
// để không lộ tên / email / địa chỉ khách thật cho người lạ
const sampleFor = (req) => req.session.mode !== "owner";

// Lượt đăng ký học thử tháng mẫu: form Free lesson chưa lưu thật (Giai đoạn 12), dùng số Figma
const SAMPLE_SIGNUPS = 148;

export async function getOrders(req, res) {
  const sample = sampleFor(req);
  const [rows, period] = await Promise.all([listOrders(sample), currentPeriod(sample)]);
  res.json({ items: rows.map(toOrder), period });
}

export async function getStats(req, res) {
  const sample = sampleFor(req);
  const [months, signups] = await Promise.all(sample
    ? [listMonthlySales(), SAMPLE_SIGNUPS]
    : [listRealMonthlySales(), countSignupsThisMonth()]);
  res.json({
    months: months.map((m) => ({
      label: m.label, name: m.name, kitsCents: m.kits_cents, toolsCents: m.tools_cents, orders: m.orders, signups: m.signups,
    })),
    signups,
  });
}

export async function changeOrderStatus(req, res) {
  const { id } = req.valid.params;
  const { status } = req.valid.body;
  const order = await findOrderStatus(id, sampleFor(req));
  if (!order) throw notFound("This order does not exist.");
  const allowed = NEXT_STATUS[order.status];
  if (!allowed.includes(status)) {
    const err = new HttpError(422, "INVALID_STATUS_TRANSITION",
      allowed.length
        ? `Order #${id} is “${order.status}”: it can only change to ${allowed.join(" or ")}.`
        : `Order #${id} is “${order.status}”: it can't change any more.`);
    err.extra = { current: order.status, allowed };
    throw err;
  }
  const wouldSave = { id, from: order.status, status };

  previewGuard(req, wouldSave);
  const changed = await ownerTransaction(req.session, (client) => updateOrderStatus(client, id, order.status, status));
  if (!changed) throw new HttpError(409, "ORDER_CHANGED", "This order was just changed. Reload the page and try again.");
  res.json({ id, status });
}
