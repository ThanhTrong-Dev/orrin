// Header bảo mật (helmet). Web chỉ tải file của chính nó nên giữ CSP mặc định của helmet,
// chỉ thêm blob: cho ảnh: trang admin xem trước ảnh vừa chọn bằng URL.createObjectURL.
// Nút "Email customer" dùng mailto:, CSP không chặn. tools/lib/browser.mjs dùng chung cấu hình này.
import helmet from "helmet";

export const securityHeaders = () => helmet({
  contentSecurityPolicy: {
    directives: { "img-src": ["'self'", "data:", "blob:"] },
  },
});
