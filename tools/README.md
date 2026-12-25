# Công cụ kiểm tra

Chạy bằng Node 22+ và Chrome (hoặc Edge). Chạy từ thư mục gốc dự án.

Cần đã chạy `npm install` trong `backend/` và có `backend/.env`: công cụ dùng app Express thật cho `/api` (đọc database Neon, không sửa dữ liệu) và gắn header bảo mật (CSP) như server thật. Mỗi trang được chờ tới khi `main.js` chạy xong (`<html data-ready>`, tối đa 10 giây). Trang admin cần đăng nhập: công cụ vào phiên xem thử chủ shop bằng `previewOwner()` trước khi mở.

| Lệnh | Dùng khi |
|---|---|
| `node tools/smoke.mjs` | Kiểm tra nhanh mọi trang (danh sách `PAGES` trong `lib/browser.mjs`) ở desktop và mobile: lỗi JS, `console.error`, ảnh hỏng, font lỗi, file 404, script viết thẳng trong HTML (server chặn bằng CSP). |
| `node tools/api.mjs` | Gọi thẳng từng đường `/api` (cả đặt hàng, mã giảm giá, đăng ký học thử: đơn thử dùng email riêng, xoá + trả kho khi xong): mã trả về (200 / 400 / 404), lọc, sắp xếp, phân trang, format lỗi, header `Cache-Control`; đăng nhập, xem thử, đăng xuất, cookie, khoá sau 5 lần sai; admin sản phẩm (quyền, xem thử không lưu + so database trước/sau, mọi luật, chủ shop thêm / sửa / thay ảnh / xoá). Tạo 1 tài khoản tạm (mật khẩu ngẫu nhiên) và 1 sản phẩm thử, xoá ngay khi xong (cả ảnh). |
| `node tools/style-snapshot.mjs frontend tools/.out/<tên>` | Chụp "style đã tính" của mọi phần tử ở 11 bề rộng và các trạng thái (hover, menu, accordion, giỏ hàng mở, máy cảm ứng). Mất khoảng 3 phút. |
| `node tools/style-compare.mjs tools/.out/<trước> tools/.out/<sau>` | So 2 bản chụp. `0 thuộc tính khác` nghĩa là giao diện giống hệt. Nếu có khác, công cụ gom theo nguyên nhân gốc. |

Quy trình khi sửa cấu trúc mà không được đổi giao diện:

1. Chụp trước khi sửa: `node tools/style-snapshot.mjs frontend tools/.out/before`
2. Sửa code.
3. Chụp lại: `node tools/style-snapshot.mjs frontend tools/.out/after`
4. So: `node tools/style-compare.mjs tools/.out/before tools/.out/after`

Có thể chỉ định trình duyệt bằng biến môi trường `CHROME_PATH`. Thư mục `tools/.out/` không đưa lên Git.

## Test chức năng

`node tools/e2e.mjs` bấm thử như người dùng thật (giỏ hàng, checkout, mã giảm giá, báo lỗi form, 2 bước checkout trên mobile, lọc/sắp xếp/phân trang, gallery, timeline, carousel, menu, nav dính, accordion, form free lesson (đặt hàng / đăng ký thật bằng email riêng mỗi lần chạy, cuối file xoá đơn + trả kho), Lesson Player, admin, và giả lập server hỏng: hiện khung báo lỗi, giỏ hàng vẫn chạy) và in ✓ / ✗ cho từng bước. Thêm tính năng mới thì thêm kịch bản vào file này.
