/* ==========================================================
   CỔNG DỮ LIỆU: mọi module lấy dữ liệu qua đây, không tự đọc file dữ liệu.
   Bây giờ đọc data/products.js. Giai đoạn 6 đổi bên trong thành fetch("/api/...")
   (hàm đã là async sẵn), các module gọi tới không phải sửa.
   ========================================================== */
import { PRODUCTS } from "../data/products.js";
import { COURSE } from "../data/lessons.js";

// Toàn bộ sản phẩm, dạng { slug: sản phẩm }
export async function getProducts() {
  return PRODUCTS;
}

// Khoá học (chương, bài, bài đã học), dùng cho trang lesson.html
export async function getCourse() {
  return COURSE;
}
