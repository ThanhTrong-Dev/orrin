/* ==========================================================
   CỔNG DỮ LIỆU: mọi module lấy dữ liệu qua đây, không tự đọc file dữ liệu.
   Bây giờ đọc data/products.js. Giai đoạn 6 đổi bên trong thành fetch("/api/...")
   (hàm đã là async sẵn), các module gọi tới không phải sửa.
   ========================================================== */
import { PRODUCTS } from "../data/products.js";
import { COURSE } from "../data/lessons.js";
import { ORDERS, HISTORY } from "../data/orders.js";

// Toàn bộ sản phẩm, dạng { slug: sản phẩm }
export async function getProducts() {
  return PRODUCTS;
}

// Khoá học (chương, bài, bài đã học), dùng cho trang lesson.html
export async function getCourse() {
  return COURSE;
}

// Đơn hàng (trang admin), mới nhất trước
export async function getOrders() {
  return ORDERS;
}

// Số liệu các tháng trước: biểu đồ doanh thu + so sánh với tháng 11
export async function getSalesHistory() {
  return HISTORY;
}
