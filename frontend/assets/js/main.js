/* ==========================================================
   ĐIỂM VÀO DUY NHẤT của JS (nạp bằng <script type="module">).
   Mỗi module tự kiểm tra trang có phần tử của nó không, không có thì bỏ qua,
   nên trang nào cũng nạp file này.
   Thứ tự gọi giữ như script.js cũ: chi tiết sản phẩm phải điền trang xong
   trước khi giỏ hàng và gallery đọc tên, giá, ảnh.
   Module lấy dữ liệu từ server chạy qua loadSafely(): lỗi thì hiện khung báo lỗi,
   các module khác vẫn chạy tiếp (giỏ hàng, menu...).
   ========================================================== */

import { initReveal } from "./modules/reveal.js";
import { initPlaceholderLinks } from "./modules/placeholder-links.js";
import { initPlayButtons } from "./modules/play-buttons.js";
import { initTouchFlag } from "./modules/touch.js";
import { initProcess } from "./modules/process.js";
import { initCarousel } from "./modules/carousel.js";
import { initNavMenu } from "./modules/nav.js";
import { initStickyNav } from "./modules/sticky-nav.js";
import { initTimeline } from "./modules/timeline.js";
import { initLessons } from "./modules/lessons.js";
import { initAccordion } from "./modules/accordion.js";
import { initCompareScroll } from "./modules/compare-scroll.js";
import { initFreeLessonForm } from "./modules/free-lesson-form.js";
import { initProductDetail } from "./modules/product-detail.js";
import { initCart } from "./modules/cart.js";
import { initFilterSort } from "./modules/filter-sort.js";
import { initCatalogSync } from "./modules/catalog-sync.js";
import { initSetsSlider } from "./modules/sets-slider.js";
import { initAccountLink } from "./modules/account-link.js";
import { initCheckout } from "./modules/checkout.js";
import { initGallery } from "./modules/gallery.js";
import { initLoginForm } from "./modules/login-form.js";
import { initLessonPlayer } from "./modules/lesson-player.js";
import { initAdminShell } from "./modules/admin-shell.js";
import { initAdminOverview } from "./modules/admin-overview.js";
import { initAdminProducts } from "./modules/admin-products.js";
import { initProductForm } from "./modules/admin-product-form.js";
import { initAdminOrders } from "./modules/admin-orders.js";
import { initScrollFade } from "./modules/scroll-fade.js";
import { initReviews } from "./modules/reviews.js";
import { showLoadError } from "./utils/load-error.js";

// Chạy 1 module cần dữ liệu; lỗi (server tắt, mất mạng...) thì ghi console và báo người xem
async function loadSafely(init) {
  try {
    return await init();
  } catch (err) {
    console.error(err);
    showLoadError();
    return null;
  }
}

initPlaceholderLinks();
initReveal();
initTouchFlag();
initProcess();
initCarousel();
initNavMenu();
initStickyNav();
initTimeline();
initLessons();
initPlayButtons();
initAccordion();
initCompareScroll();
initFreeLessonForm();
initAccountLink(); // không chờ: chỉ đổi chữ "Log in" khi chủ shop đã đăng nhập

const pageProduct = await loadSafely(initProductDetail);
await loadSafely(initCatalogSync); // tên, giá, kho trên thẻ khớp database, trước khi giỏ hàng / bộ lọc đọc thẻ
initSetsSlider(); // hơn 3 bộ kit thì thành slider (cần lưới đã đủ bộ từ database)
initCart(pageProduct);
initFilterSort();
initCheckout();
initGallery();
initReviews();
await initLoginForm();
await loadSafely(initLessonPlayer);
initScrollFade(); // sau khi dữ liệu đã tải, để biết phần nào đang thấy trên màn hình
// Trang admin: kiểm tra phiên trước (chưa đăng nhập thì admin-shell chuyển sang Log in, trả false)
const adminSession = await loadSafely(initAdminShell);
if (adminSession) {
  await Promise.all([initAdminOverview, initAdminProducts, initProductForm, initAdminOrders].map(loadSafely));
  document.documentElement.classList.remove("page-loading"); // được phép xem → hiện trang
}

// Mọi module đã chạy xong (công cụ kiểm tra trong tools/ chờ dấu hiệu này)
document.documentElement.dataset.ready = "";
