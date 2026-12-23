# Công cụ kiểm tra

Chạy bằng Node 22+ và Chrome (hoặc Edge), không cần `npm install`. Chạy từ thư mục gốc dự án.

| Lệnh | Dùng khi |
|---|---|
| `node tools/smoke.mjs` | Kiểm tra nhanh 7 trang ở desktop và mobile: lỗi JS, `console.error`, ảnh hỏng, font lỗi, file 404. |
| `node tools/style-snapshot.mjs frontend tools/.out/<tên>` | Chụp "style đã tính" của mọi phần tử ở 11 bề rộng và các trạng thái (hover, menu, accordion, giỏ hàng mở, máy cảm ứng). Mất khoảng 3 phút. |
| `node tools/style-compare.mjs tools/.out/<trước> tools/.out/<sau>` | So 2 bản chụp. `0 thuộc tính khác` nghĩa là giao diện giống hệt. Nếu có khác, công cụ gom theo nguyên nhân gốc. |

Quy trình khi sửa cấu trúc mà không được đổi giao diện:

1. Chụp trước khi sửa: `node tools/style-snapshot.mjs frontend tools/.out/before`
2. Sửa code.
3. Chụp lại: `node tools/style-snapshot.mjs frontend tools/.out/after`
4. So: `node tools/style-compare.mjs tools/.out/before tools/.out/after`

Có thể chỉ định trình duyệt bằng biến môi trường `CHROME_PATH`. Thư mục `tools/.out/` không đưa lên Git.

## Test chức năng

`node tools/e2e.mjs` bấm thử như người dùng thật trên 9 kịch bản (giỏ hàng, checkout, mã giảm giá, báo lỗi form, 2 bước checkout trên mobile, lọc/sắp xếp/phân trang, gallery, timeline, carousel, menu, nav dính, accordion, form free lesson) và in ✓ / ✗ cho từng bước. Thêm tính năng mới thì thêm kịch bản vào file này.
