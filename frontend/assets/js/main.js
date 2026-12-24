/* ==========================================================
   ĐIỂM VÀO DUY NHẤT của JS (nạp bằng <script type="module">).
   Mỗi module tự kiểm tra trang có phần tử của nó không, không có thì bỏ qua,
   nên trang nào cũng nạp file này.
   Thứ tự gọi giữ như script.js cũ: chi tiết sản phẩm phải điền trang xong
   trước khi giỏ hàng và gallery đọc tên, giá, ảnh.
   ========================================================== */

import { initReveal } from "./modules/reveal.js";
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
import { initCheckout } from "./modules/checkout.js";
import { initGallery } from "./modules/gallery.js";
import { initLoginForm } from "./modules/login-form.js";
import { initLessonPlayer } from "./modules/lesson-player.js";
import { initAdminShell } from "./modules/admin-shell.js";
import { initAdminOverview } from "./modules/admin-overview.js";
import { initAdminProducts } from "./modules/admin-products.js";
import { initProductForm } from "./modules/admin-product-form.js";
import { initAdminOrders } from "./modules/admin-orders.js";

initReveal();
initTouchFlag();
initProcess();
initCarousel();
initNavMenu();
initStickyNav();
initTimeline();
initLessons();
initAccordion();
initCompareScroll();
initFreeLessonForm();

const pageProduct = await initProductDetail();
initCart(pageProduct);
initFilterSort();
initCheckout();
initGallery();
initLoginForm();
await initLessonPlayer();
await Promise.all([initAdminShell(), initAdminOverview(), initAdminProducts(), initProductForm(), initAdminOrders()]);
