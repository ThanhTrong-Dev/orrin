# REFACTOR.md: Kế hoạch tái cấu trúc và xây back-end cho Orrin

> Trạng thái: **đang Giai đoạn 3.5: xong Home, Course, Free lesson (đã commit), About (2026-12-24, đã commit)**.
> Ngày audit: 2026-12-18. Cập nhật: 2026-12-23 (xem mục 0, các quyết định mới ở đó thay cho phần cũ nếu khác nhau).
> Cách đọc: mục 1 là hiện trạng, mục 2–5 là đề xuất, mục 6 là lộ trình làm, mục 9 là những câu bạn cần trả lời trước.

Thuật ngữ hay gặp (giải thích một lần ở đây):

- **front-end**: phần chạy trong trình duyệt (HTML/CSS/JS).
- **back-end**: chương trình chạy trên server, nói chuyện với database.
- **API**: các "địa chỉ" mà front-end gọi để lấy hoặc gửi dữ liệu, ví dụ `GET /api/products`.
- **endpoint**: một địa chỉ API cụ thể.
- **database**: nơi lưu dữ liệu lâu dài, dạng bảng.
- **deploy**: đưa web lên mạng cho người khác vào xem.
- **ES modules**: cách chia JS thành nhiều file, file nào cần gì thì `import` cái đó.
- **token (design token)**: biến CSS chứa màu, cỡ chữ, khoảng cách... dùng chung.

---

## 0. Quyết định mới (2026-12-23)

Figma đã vẽ lại theo luồng mới: nav mới (Course, Shaving Kits, About us, Free lesson, Log in, giỏ hàng), thêm About, Log in, Lesson Player, Order confirmed và Admin 4 màn hình.

| Phần | Làm thật hay demo |
|---|---|
| Sản phẩm trong database + admin thêm/sửa/ẩn | **Thật** |
| Đơn hàng lưu vào database, admin xem và đổi trạng thái | **Thật** |
| Đăng nhập admin | **Thật**, chỉ chủ shop (bạn) có tài khoản, không có đăng ký admin |
| Xem thử ("View as student" / "View as store owner") ở trang Log in | **Thật**, nhưng chỉ đọc, không lưu gì |
| Tạo tài khoản học viên | **Tạm gác**, Figma chưa có màn này, bạn sẽ quyết sau |
| Lesson Player, video bài học | Demo giao diện, không có video |
| Thanh toán | Demo, không trừ tiền thật |

- **Công nghệ:** (a) Node.js + Express + PostgreSQL. Render free + Neon free, đã kiểm tra 2026-12-23: 0 đồng, không cần thẻ.
- **Bán khoá học:** chỉ bán theo bộ, bộ nào cũng kèm khoá 10 bài; dụng cụ lẻ không kèm khoá. Khách không cần đăng nhập vẫn đặt hàng được.
- **GitHub:** public. Trước khi đẩy lên phải dọn code cho gọn đẹp.
- **Thư mục:** đã dời ra khỏi OneDrive sang `C:\Dev\orrin`.
- **Chữ trên web:** làm đúng theo Figma. 2 câu cũ nói "mua khoá học riêng" (Home "The Kit", testimonial Leo T. ở Course) đã đổi theo Figma (ông duyệt 2026-12-24).
- **Thứ tự làm (chốt 2026-12-23):** Giai đoạn 1–3 dọn cấu trúc, giao diện giữ nguyên 100% → **Giai đoạn 3.5** dựng giao diện theo Figma mới → Giai đoạn 4 (HTML, SEO, đồng bộ nav/footer) → back-end. Đẩy lên GitHub để sau cùng.
- **Chế độ xem thử admin (chốt 2026-12-23):** người xem bấm "View as store owner" thì dùng được trang admin như thật: mở form, gõ, bấm Save/Delete. Khi bấm thì hiện "Preview mode, changes are not saved". Server luôn chặn việc ghi vào database ở chế độ này, chỉ tài khoản chủ shop mới sửa thật. Mục đích: cho nhà tuyển dụng thấy logic bên trong, không chỉ giao diện.
  - **Đã chốt:** ở chế độ xem thử, server vẫn chạy kiểm tra dữ liệu và luật nghiệp vụ như thật (sai thì báo lỗi từng ô) rồi mới từ chối lưu. Chi tiết ở mục 3.6.1.
- **Git:** tên commit `ThanhTrong`, email ẩn danh noreply của GitHub (chỉ đặt trong repo này, không dùng Gmail thật).

---

## 1. Hiện trạng (audit)

### 1.1 Các trang HTML

| Trang | Dòng | CSS / JS dùng | Các section chính |
|---|---|---|---|
| `index.html` | 688 | style.css, script.js | hero, about, features, testimonial, process (4 video), stats, curriculum, guarantee, compare, pricing, shop, footer |
| `course.html` | 569 | style.css, script.js | course-hero, outcomes (timeline 5 bước), lessons, mentors, pricing, testimonial, faq, cta |
| `free-lesson.html` | 206 | style.css, script.js | free-hero (form + thẻ cảm ơn), learn-section, solo-quote |
| `shaving-kits.html` | 472 | style.css, script.js | shop-hero, sets, tools (lọc + sắp xếp + phân trang), benefits, cta |
| `kit-detail.html` | 415 | style.css, **products.js**, script.js | kit (gallery + thông tin + accordion), in-box, kit-lessons, reviews, related |
| `checkout.html` | 179 | style.css, script.js | checkout (3 nhóm form + tóm tắt đơn), trang giỏ trống, trang đặt hàng xong |

Mọi trang đều có `lang="en"`, `<title>` riêng, meta description và favicon. **Chưa trang nào có Open Graph.**

### 1.2 style.css

- **6.521 dòng, 134 KB, 27 `@media`.** Mọi trang nạp toàn bộ file, kể cả phần của trang khác.
- **Thứ tự các nhóm** (theo comment trong file):

| Dòng | Nhóm |
|---|---|
| 1–62 | 0. Khai báo font, 1. biến `:root`, 2. reset |
| 63–1663 | Trang chủ: hero, nút, header, about, features, testimonial, process, stats, curriculum, guarantee, compare, pricing, shop, footer, hamburger, nav dính |
| 1664–2357 | Responsive trang chủ (tablet ≤1024, mobile ≤767) |
| 2358–2712 | Trang nền sáng: `nav--light`, nút giỏ hàng, course-hero dùng chung |
| 2713–3659 | Trang Course: outcomes, lessons, mentors, FAQ/accordion, CTA, kèm responsive |
| 3660–4248 | Trang Shaving Kits: sets, tools, phân trang, bộ lọc, benefits, kèm responsive |
| 4249–5250 | Trang Kit Detail: breadcrumb, sản phẩm, in the box, lessons, reviews, related, kèm responsive |
| 5251–5587 | Trang Free Lesson, kèm responsive |
| 5588–6419 | Giỏ hàng (drawer) và Checkout, kèm responsive |
| 6420–6521 | Khối "SỬA LỖI SAU ĐỢT KIỂM TRA": ghi đè lên các phần phía trên |

- **Kiểu responsive:** desktop-first (`max-width`). Media query đang **gom theo trang, đặt cuối mỗi phần**, không nằm cạnh component.
- **Biến đã có:** `--cream --dark --lime-pastel --brown --gray-200/300/700/800/900 --line --font-sans --font-serif --pad-x --pad-y --gap-head --btn-h`, cộng `--side --step-w --border` trong từng section.
- **Giá trị viết cứng lặp lại** (ngoài `:root`):
  - Màu:
    - `#b4b0ad` ×17, `#fff` ×11, `#433a34` ×10, `#e8e7e7` ×3, `#1c130d` ×3 (trùng `--dark` mà không dùng biến).
    - Thêm `#a3341f`, `#9c9793`, `#a4a2a1`.
  - Màu tối có độ trong: `rgba(28,19,12,…)` có 8 mức khác nhau, `rgba(82,78,76,.08)` ×3.
  - Cỡ chữ:
    - Cỡ cố định: `16px` ×59, `18px` ×35, `20px` ×32, `14px` ×22, `32px` ×9, `24px` ×7.
    - Cỡ co giãn: `clamp(36px, 4.72vw, 68px)` ×8, `clamp(40px, 6.11vw, 88px)` ×3, cùng nhiều `clamp()` khác.
  - Transition: `0.3s` ×29, `0.4s` ×24, cộng 8 giá trị lẻ (0.15s, 0.25s, 0.28s, 0.35s, 0.45s, 0.7s, 0.9s).
  - Breakpoint `1024px` / `767px` lặp trong 19 media query. CSS không cho dùng biến trong `@media`, nên chỉ ghi quy ước được.
  - `--btn-h` bị khai báo lại ở 6 chỗ khác nhau.
- **Chỗ trùng hoặc rối:**
  - Khối "SỬA LỖI…" ở cuối ghi đè lên style phía trên, nên đọc một component phải xem 2–3 nơi.
  - Mỗi trang có responsive riêng, nên style của một component (ví dụ nút, accordion) nằm rải ở nhiều chỗ.
  - `.course-hero` được dùng lại cho `.shop-hero`, còn nhãn `[curriculum]` thì dùng chung. Đây là những component nên tách riêng.
  - `!important` có 2 chỗ.
- **Font:** `--font-serif: "Reckless"` (style.css:34) được `.nav__wordmark` dùng (style.css:219), nhưng **không có file font Reckless**. Trình duyệt đang hiện Georgia thay vào.

### 1.3 script.js và products.js

**script.js** có 1.620 dòng, là classic script (không phải module), chia theo mục:

| Dòng | Mục | Chạy ở trang |
|---|---|---|
| 1 | Chữ sáng dần khi cuộn (`[data-reveal]`) | index, course |
| 79 | Process: video chạy khi hover/tap | index |
| 116 | Slideshow testimonial (kéo thả, vòng lặp) | index, course |
| 276 | Menu hamburger, khoá cuộn, `inert` | tất cả |
| 325 | Nav dính khi cuộn | tất cả |
| 404 | Outcomes: timeline 5 bước | course |
| 636 | Lessons: bấm bài thì đổi tên video | course |
| 658 | FAQ accordion | course, kit-detail |
| 680 | Thanh cuộn ngang của bảng compare | index |
| 745 | Form free lesson → thẻ cảm ơn | free-lesson |
| 762 | 9b: đổ dữ liệu sản phẩm theo `?item=`, nút Back | kit-detail |
| 910 | 10: giỏ hàng (sessionStorage, drawer, thêm/sửa/xoá, Buy now) | tất cả |
| 1258 | 11: lọc, sắp xếp, phân trang | shaving-kits |
| 1425 | 12: checkout (validate, mã giảm giá, 2 bước trên mobile) | checkout |
| 1584 | 13: đổi ảnh gallery | kit-detail |

- **Biến toàn cục:**
  - Script không phải module, nên khoảng 30 `const/let/function` khai báo ở ngoài cùng đều thành biến toàn cục, ví dụ `nav`, `carousel`, `filters`, `checkout`, `CART_KEY`, `readCart`, `money`...
  - `kitProduct` là biến toàn cục dùng chung giữa mục 9b và 10d.
  - `PRODUCTS` trong products.js cũng là biến toàn cục.
- **Điểm tốt nên giữ:**
  - Phần lớn các mục đã có kiểu "không có phần tử thì bỏ qua".
  - Không thấy hàm nào khai báo mà không dùng.
  - Comment tiếng Việt rõ ràng.
- **Điểm cần chú ý:**
  - Có 81 `addEventListener` trong một file.
  - Có 3 chỗ dùng `innerHTML`. Khi dữ liệu đến từ API thì phải escape (chống chèn mã độc, gọi là XSS) hoặc chuyển sang `textContent`.
  - Hằng số kinh doanh viết cứng ở front-end: phí ship và mốc miễn ship (script.js:917–920), mã `ORRIN10` (script.js:1433). Sau này phải chuyển lên server, vì front-end ai cũng sửa được.
  - Giỏ hàng lưu trong `sessionStorage`: tải lại trang thì vẫn còn, **đóng tab thì mất**.
- **products.js** (134 dòng) có 12 sản phẩm trong object `PRODUCTS`, gồm tên, giá, ảnh, mô tả, included, materials, box, lessons, reviews. Comment trong file ghi rõ: đổi tên hay giá ở đây thì **phải đổi tay cả thẻ bên shaving-kits.html**, tức dữ liệu đang bị lặp ở 2 nơi.

### 1.4 HTML lặp giữa các trang

| Khối | Tình trạng |
|---|---|
| Footer (61 dòng) | **Giống hệt nhau** ở 5 trang. Checkout không có footer (cố ý). |
| Nav | **Lệch nhau.** Xem chi tiết bên dưới. |
| Testimonial | Cùng một slideshow (khoảng 21 card) copy ở `index.html` và `course.html`. |
| Pricing (3 bộ) | Có ở cả `index.html` và `course.html`. |

Chi tiết chỗ lệch của nav:

- `index.html`:
  - Dùng nav tối, `logo.svg`, có comment.
  - Logo trỏ `href="#"` (index.html:25).
- `course`, `free-lesson`, `kit-detail`, `shaving-kits`:
  - Dùng `nav--light` và `logo-dark.svg`.
  - Logo trỏ `index.html`.
- `kit-detail` và `shaving-kits` có thêm nút giỏ hàng (bạn đã quyết định chỉ 2 trang này có).
- `checkout` dùng header rút gọn (6 dòng, cố ý).

### 1.5 Những thứ KHÔNG dùng

> ✅ Đã dọn 2026-12-23: xoá `scissors.png`, `.tag--lime`, thư mục `videos/` rỗng và 4 dòng `<source>` gọi video. Khung `<video>` vẫn giữ ảnh poster nên giao diện không đổi, không còn lỗi 404. `CLAUDE.md` giữ lại và đã viết nội dung (không xoá vì mỗi giai đoạn cần cập nhật nó). Font Reckless để nguyên.

| Mục | Đường dẫn | Lý do |
|---|---|---|
| Ảnh kéo cắt (240 KB) | `images/shop/scissors.png` | Không file HTML/CSS/JS nào gọi tới |
| Class `.tag--lime` | style.css:3055 | Không có trong HTML hay JS |
| 4 video | `videos/process-1.mp4` → `process-4.mp4` | HTML có gọi (index.html:245, 257, 269, 281) nhưng **file không tồn tại**. Thư mục `videos/` đang rỗng. Hover vào dòng process sẽ gây lỗi 404 ngầm; người xem chỉ thấy ảnh poster. |
| Font Reckless | style.css:34 | Khai báo nhưng không có file, nên đang hiện Georgia |
| `CLAUDE.md` | gốc dự án | File rỗng (0 byte) |
| Hàm JS | — | Không phát hiện hàm thừa |

Ghi chú: công cụ quét còn báo `org` và `w3` là class không dùng, nhưng đó là chữ trong URL `w3.org`, không phải class thật.

### 1.6 Lỗi và điểm yếu

- **Link `href="#"`:** index 9, các trang khác 8, checkout 0. Gồm Blog, Contact, Privacy, Terms và mạng xã hội trong footer, cùng logo ở index.html:25. Footer "About Us" đang tạm trỏ `index.html#about`.
- **Nút bấm không có chức năng:**
  - Nút play: course.html:58 và :146; free-lesson.html:85; kit-detail.html:219, :233, :247.
  - Mũi tên reviews: kit-detail.html:277.
- **Đường dẫn hỏng:** chỉ có 4 video ở trên. Lần quét trước không có 404 nào khác và không có lỗi console ở 6 độ rộng màn hình.
- **Ảnh:**
  - Mọi `<img>` đều có `alt`; ảnh trang trí dùng `alt=""`.
  - Còn thiếu `loading="lazy"` ở nhiều ảnh dưới màn hình đầu. Ví dụ course.html có 0/29 ảnh lazy.
  - Còn thiếu `width/height` ở nhiều ảnh. Ví dụ index có 27/58 ảnh có, shaving-kits 5/23.
  - Có `style="..."` viết thẳng trong HTML để cắt ảnh theo Figma: index 30 chỗ, kit-detail 11 chỗ.
- **Ngữ nghĩa:**
  - Mọi `<button>` đều có `type`; không có `div/span` giả làm nút.
  - checkout.html có 3 thẻ `<h1>` cho 3 trạng thái (form, giỏ trống, đã đặt). Mỗi lúc chỉ hiện một nên chấp nhận được, nhưng có thể đổi sang 1 `<h1>` duy nhất.
- **Ảnh nặng nhất** (tổng ảnh 3,8 MB, đã nén một lần):

| Ảnh | Dung lượng |
|---|---|
| `hero-bg.jpg` | 352 KB |
| `shop/master-set-large.png` | 338 KB |
| `shop/razor-large.png` | 203 KB |
| `curriculum/step-3.jpg` | 198 KB |

- **Font:** `.otf` và `.ttf` tổng 136 KB. Tên file có dấu cách, ví dụ `Sequel Sans Roman Disp.otf`, nên CSS phải viết `%20`.
- **SEO:** thiếu Open Graph, nên chia sẻ link sẽ không có ảnh preview. Chưa có trang 404.

### 1.7 Dữ liệu viết cứng, sau này nên lấy từ back-end

| Dữ liệu | Đang nằm ở |
|---|---|
| 12 sản phẩm (tên, giá, ảnh, mô tả...) | `products.js` **và** 12 thẻ trong `shaving-kits.html` (bị lặp) |
| Giá 3 bộ (Foundation / Expert / Master) | pricing ở `index.html`, `course.html`, bảng compare ở `index.html` |
| Danh sách bài học | `course.html` (lessons), `products.js` (lessons của từng kit), `kit-detail.html` |
| Reviews sản phẩm | `kit-detail.html` (chỉ Expert Set có) |
| Testimonials | `index.html` và `course.html` (bị lặp) |
| FAQ, mentors, stats | `course.html`, `index.html` (nội dung tĩnh, **có thể giữ HTML**) |
| Phí ship, mốc miễn ship, mã giảm giá | `script.js:917–920`, `script.js:1433` |

---

## 2. Đề xuất công nghệ back-end

| Tiêu chí | (a) Node.js + Express + PostgreSQL | (b) PHP + MySQL (XAMPP) | (c) Supabase |
|---|---|---|---|
| Độ khó với người mới | Trung bình. Cùng ngôn ngữ JS với front-end, không phải học ngôn ngữ mới. | Dễ bắt đầu ở máy mình (XAMPP bấm là chạy), nhưng thêm một ngôn ngữ mới (PHP). | Dễ nhất. Gần như không viết server, gọi thẳng database từ JS. |
| Học được cách back-end vận hành | **Cao.** Tự viết route, validate, hash mật khẩu, session, phân quyền. | Cao, nhưng nhiều tài liệu PHP cũ dạy cách viết không an toàn. | Thấp đến trung bình. Auth, API, phân quyền (Row Level Security) đều có sẵn, nên khó giải thích "bên trong chạy thế nào". |
| Tài liệu, cộng đồng | Rất lớn và hiện đại | Lớn nhưng nhiều nguồn cũ | Tốt, đang phát triển |
| Chi phí, deploy miễn phí | Back-end lên Render (gói free, ngủ sau ~15 phút không ai vào, lần đầu mở chờ khoảng 1 phút). Database PostgreSQL miễn phí ở Neon. | **Khó nhất.** XAMPP chỉ chạy ở máy mình; host PHP miễn phí (InfinityFree...) chậm, nhiều quảng cáo, hay giới hạn. | Gói free đủ dùng. Front-end lên Netlify/GitHub Pages. Project ngừng hoạt động sau khoảng 1 tuần không ai dùng (bấm bật lại được). |
| Giá trị portfolio/CV | **Cao.** Express + PostgreSQL + REST API là bộ rất phổ biến khi tuyển. | Trung bình. Hợp với tuyển WordPress/PHP. | Trung bình đến cao. Thể hiện biết dùng công cụ hiện đại, nhưng ít thể hiện kỹ năng back-end. |

> Ghi chú: chính sách gói miễn phí của Render, Neon và Supabase hay thay đổi. Đến lúc deploy sẽ kiểm tra lại.

### Khuyên dùng: (a) Node.js + Express + PostgreSQL

1. **Cùng ngôn ngữ JavaScript** với front-end bạn đang học, nên học một lần dùng được cả hai phía.
2. **Bạn tự tay làm** mọi thứ một back-end thật cần có (route, validate, bcrypt, session, phân quyền, SQL có tham số), nên giải thích được khi đi phỏng vấn.
3. **Deploy miễn phí được.** Mẹo: cho Express phục vụ luôn thư mục `frontend/`, thì front-end và API chạy chung một địa chỉ. Khi đó cookie đăng nhập đơn giản, gần như không phải lo CORS.

Đề xuất kèm theo:

- **PostgreSQL** (không dùng SQLite), vì máy mình và server thật dùng cùng một loại database. Dùng **Neon** (cloud, miễn phí) ngay từ lúc làm ở máy, không phải cài database.
- **Thư viện tối thiểu:**
  - `express`: khung server.
  - `pg`: kết nối PostgreSQL.
  - `bcryptjs`: hash mật khẩu, bản thuần JS nên cài trên Windows không lỗi.
  - `express-session` + `connect-pg-simple`: lưu phiên đăng nhập vào database.
  - `zod`: kiểm tra dữ liệu gửi lên.
  - `helmet`: thêm header bảo mật.
  - `express-rate-limit`: chặn thử mật khẩu liên tục.
  - Dùng sẵn tính năng của Node 20+ (`node --watch`, `--env-file`) thay cho nodemon và dotenv.
- **Lưu ý:** máy hiện **chưa cài Node.js**, cần cài bản LTS trước Giai đoạn 5.

> **☑ MÌNH SẼ CHỌN:** **(a)** Node.js + Express + PostgreSQL (chốt 2026-12-23).

---

## 3. Tính năng back-end và thiết kế dữ liệu

> Mục này viết theo lựa chọn (a). Nếu bạn chọn khác, bảng dữ liệu vẫn dùng được gần như nguyên vẹn.

### 3.0 Quy ước chung

- **Tiền lưu bằng số nguyên "cent"** (`price_cents INTEGER`, ví dụ $199 → `19900`) để tránh lỗi làm tròn số thập phân.
- **Giá luôn do server tính** khi tạo đơn. Front-end gửi lên chỉ `product_id` và `qty`, không bao giờ gửi giá.
- **Format lỗi thống nhất:**
  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "Email is invalid.", "fields": { "email": "Email is invalid." } } }
  ```
- **Mã lỗi dùng chung:**

| Mã | Khi nào |
|---|---|
| `400` | Dữ liệu sai |
| `401` | Chưa đăng nhập |
| `403` | Không đủ quyền |
| `404` | Không tìm thấy |
| `409` | Trùng, ví dụ email đã đăng ký |
| `429` | Gửi quá nhiều lần |
| `500` | Lỗi server |

- **Quyền truy cập:** 🌐 ai cũng gọi được · 🔒 cần đăng nhập · 🛡️ chỉ admin.

### 3.1 Sản phẩm và khóa học (thay products.js)

| Method | Đường dẫn | Gửi lên | Trả về | Lỗi | Quyền |
|---|---|---|---|---|---|
| GET | `/api/products?category=set\|tool&sort=popular\|price_asc\|price_desc&page=1&limit=9` | query | `{ items: [...], page, totalPages, total }` | 400 (tham số sai) | 🌐 |
| GET | `/api/products/:slug` | — | sản phẩm + ảnh + included/materials/box + lessons + reviews | 404 | 🌐 |
| GET | `/api/courses/:slug` | — | khóa học + danh sách bài (bài nào miễn phí thì có video) | 404 | 🌐 |
| GET | `/api/testimonials` | — | danh sách testimonial | — | 🌐 |

### 3.2 Giỏ hàng

Giỏ được gắn với **session**: khách chưa đăng nhập cũng có giỏ. Khi đăng nhập thì giỏ gắn sang `user_id`. Như vậy tải lại trang hay đóng tab vẫn còn, trong thời hạn của session.

| Method | Đường dẫn | Gửi lên | Trả về | Lỗi | Quyền |
|---|---|---|---|---|---|
| GET | `/api/cart` | — | `{ items: [{productId, slug, name, img, unitPrice, qty, color}], subtotal, shipping, total }` | — | 🌐 |
| POST | `/api/cart/items` | `{ productId, qty, color? }` | giỏ mới | 400, 404, 409 (vượt 10 cái) | 🌐 |
| PATCH | `/api/cart/items/:id` | `{ qty }` | giỏ mới | 400, 404 | 🌐 |
| DELETE | `/api/cart/items/:id` | — | giỏ mới | 404 | 🌐 |

### 3.3 Checkout (demo, không thanh toán thật)

| Method | Đường dẫn | Gửi lên | Trả về | Lỗi | Quyền |
|---|---|---|---|---|---|
| POST | `/api/discounts/validate` | `{ code }` | `{ code, percent }` | 404 | 🌐 |
| POST | `/api/orders` | `{ email, firstName, lastName, phone?, address, city, zip, country, discountCode? }` (sản phẩm lấy từ giỏ ở server) | `201 { orderId, number, total }` | 400, 409 (giỏ rỗng) | 🌐 (hoặc 🔒, xem câu hỏi Q4) |
| GET | `/api/orders/:number` | — | chi tiết đơn, cho trang đặt hàng thành công | 404, 403 (không phải đơn của mình) | 🌐 qua session đặt đơn / 🔒 |

Trang checkout và trang thành công ghi rõ: *"Demo portfolio: no real payment is taken."*

### 3.4 Tài khoản

> Cập nhật 2026-12-23: chỉ làm `login` / `logout` / `me` cho **admin** trước. `register` tạm gác (chờ bạn quyết). Thêm `POST /api/auth/preview` `{ role: "student" | "owner" }`: tạo phiên xem thử. Lệnh ghi vào admin **vẫn được kiểm tra dữ liệu như thật**, sau đó mới bị từ chối lưu (xem mục 3.6.1).

| Method | Đường dẫn | Gửi lên | Trả về | Lỗi | Quyền |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` | `201 { user }` và đăng nhập luôn | 400, 409 | 🌐 |
| POST | `/api/auth/login` | `{ email, password }` | `{ user }` | 400, 401, 429 | 🌐 |
| POST | `/api/auth/logout` | — | `204` | — | 🔒 |
| GET | `/api/auth/me` | — | `{ user }` hoặc `401` | 401 | 🌐 |
| POST | `/api/auth/forgot-password` *(làm sau)* | `{ email }` | luôn `204` (không tiết lộ email có tồn tại hay không) | 429 | 🌐 |
| POST | `/api/auth/reset-password` *(làm sau)* | `{ token, password }` | `204` | 400 | 🌐 |

### 3.5 Dashboard học viên (cần bạn xác nhận, xem câu hỏi Q1)

> Cập nhật 2026-12-23: Lesson Player chỉ là giao diện demo với dữ liệu mẫu. Các endpoint dưới đây **chưa làm** cho tới khi bạn quyết vụ tài khoản học viên.

| Method | Đường dẫn | Trả về | Quyền |
|---|---|---|---|
| GET | `/api/me/courses` | khóa học đã có quyền học | 🔒 |
| GET | `/api/me/courses/:slug/progress` | danh sách bài + đã xem bài nào | 🔒 (403 nếu chưa có quyền học) |
| PUT | `/api/me/lessons/:id/progress` | `{ completed: true }` → `204` | 🔒 |
| GET | `/api/me/orders` | đơn hàng đã đặt | 🔒 |

### 3.6 Dashboard admin (làm sau cùng, dựa trên 4 màn hình đã thiết kế ở Figma)

| Method | Đường dẫn | Ghi chú | Quyền |
|---|---|---|---|
| GET | `/api/admin/stats` | doanh thu, số đơn, sản phẩm bán chạy (cho biểu đồ) | 🛡️ |
| GET | `/api/admin/orders?status=&page=` | danh sách đơn | 🛡️ |
| PATCH | `/api/admin/orders/:id` | `{ status }` | 🛡️ |
| GET / POST / PATCH / DELETE | `/api/admin/products[/:id]` | quản lý sản phẩm (DELETE = ẩn sản phẩm, không xoá hẳn) | 🛡️ |
| GET / PATCH | `/api/admin/courses[/:id]`, `/api/admin/lessons/:id` | sửa khóa học và bài học | 🛡️ |

#### 3.6.1 Chế độ xem thử admin và kiểm tra dữ liệu (chốt 2026-12-23)

**Mục tiêu:** người xem portfolio dùng trang admin như chủ shop, thấy được logic thật ở server, nhưng database không bao giờ bị đổi.

**Phiên đăng nhập (session) có 3 loại**, lưu ở server, front-end không tự khai được:

| Loại | Đọc admin | Ghi admin |
|---|---|---|
| `owner` (chủ shop đăng nhập thật) | được | được |
| `preview-owner` ("View as store owner") | được | kiểm tra như thật, rồi **không lưu** |
| khách / `preview-student` | 403 | 403 |

**Thứ tự xử lý một lệnh ghi** (POST/PATCH/DELETE `/api/admin/*`), giống nhau cho cả `owner` và `preview-owner` tới bước 4:

1. Kiểm tra phiên: không có quyền thì `401` / `403`.
2. Kiểm tra dữ liệu gửi lên (kiểu, độ dài, khoảng giá trị). Sai thì `400 VALIDATION_ERROR` kèm lỗi từng ô.
3. Kiểm tra luật nghiệp vụ, chỉ cần **đọc** database (slug trùng, sản phẩm có tồn tại, đổi trạng thái đơn có hợp lệ). Sai thì `404` / `409` / `422`.
4. Tính trước kết quả sẽ lưu (giá đổi sang cent, slug tự tạo, trạng thái mới).
5. Nếu là `owner`: ghi vào database trong một transaction, trả `200` kèm dữ liệu mới.
   Nếu là `preview-owner`: **không mở lệnh ghi nào**, trả `403 PREVIEW_READ_ONLY` kèm `wouldSave` (kết quả bước 4), để giao diện hiện "Everything checks out. Preview mode, changes are not saved." và cho thấy dữ liệu lẽ ra sẽ lưu.

```json
{ "error": { "code": "PREVIEW_READ_ONLY", "message": "Preview mode, changes are not saved.",
  "wouldSave": { "name": "Foundation Set", "slug": "foundation-set", "price_cents": 14900 } } }
```

**Hai lớp chặn ghi**, để lỡ quên ở một chỗ vẫn an toàn:
- Middleware `blockPreviewWrites` đứng ngay trước bước 5, chung cho mọi route admin.
- Hàm truy cập database chỉ mở transaction ghi khi phiên là `owner`; gặp `preview-owner` thì ném lỗi.

**Luật kiểm tra sản phẩm** (dùng chung cho thêm mới và sửa):

| Ô | Luật | Lỗi |
|---|---|---|
| `name` | bắt buộc, cắt khoảng trắng hai đầu, 2–80 ký tự | 400 |
| `slug` | tự tạo từ `name` nếu bỏ trống; chỉ `a-z`, `0-9`, `-`; không trùng sản phẩm khác | 400 / 409 |
| `category` | `set` hoặc `tool` | 400 |
| `price` | số, từ 0.01 đến 10,000 USD, tối đa 2 chữ số thập phân; server đổi sang `price_cents` | 400 |
| `description` | tối đa 2,000 ký tự | 400 |
| `images` | sản phẩm đang bán phải có ít nhất 1 ảnh; `alt` bắt buộc | 400 |
| `is_active` | `true` / `false`. "Delete" = đặt `false` (ẩn), không xoá hẳn | 400 |
| bộ (`set`) | phải gắn với khóa học (vì bộ nào cũng kèm khóa 10 bài) | 422 |

**Luật đổi trạng thái đơn hàng:**

```
pending ──► processing ──► shipped
   │             │
   └──► cancelled ◄┘          shipped và cancelled là trạng thái cuối, không đổi được nữa
```

Đổi sai chiều (ví dụ `shipped → pending`) trả `422 INVALID_STATUS_TRANSITION`, nêu rõ trạng thái hiện tại và các trạng thái được phép.

**Front-end:**
- Kiểm tra ngay trên form theo cùng bộ luật để báo lỗi nhanh, nhưng **server là nơi quyết định cuối cùng**.
- Lỗi từ server hiện ngay dưới đúng ô; ô đầu tiên bị lỗi được focus.
- Ở chế độ xem thử có dải báo cố định "Preview mode, changes are not saved" trên đầu trang admin.
- Bấm Save hợp lệ ở chế độ xem thử: hiện thông báo kèm tóm tắt `wouldSave`, form giữ nguyên để người xem thử tiếp.

### 3.7 Database (PostgreSQL)

Ký hiệu: **PK** = khóa chính (mã định danh duy nhất của mỗi dòng), **FK** = khóa ngoại (trỏ sang bảng khác).

```
users            id PK (serial) · email TEXT UNIQUE NOT NULL · password_hash TEXT NOT NULL
                 · name TEXT · role TEXT CHECK (role IN ('user','admin')) DEFAULT 'user'
                 · created_at TIMESTAMPTZ DEFAULT now()

products         id PK · slug TEXT UNIQUE · name TEXT · category TEXT CHECK ('set','tool')
                 · price_cents INT CHECK (>= 0) · note TEXT · pill TEXT · description TEXT
                 · details JSONB      -- included / materials / box / colors (ít khi lọc nên gom vào JSON cho gọn)
                 · popularity INT · is_active BOOLEAN DEFAULT true · created_at

product_images   id PK · product_id FK → products ON DELETE CASCADE · url TEXT · alt TEXT · position INT

courses          id PK · slug UNIQUE · title · description
lessons          id PK · course_id FK → courses · position INT · title · duration_sec INT
                 · video_url TEXT NULL · is_free BOOLEAN
product_lessons  product_id FK · lesson_id FK · PK (product_id, lesson_id)   -- "Lessons that use this kit"
course_products  course_id FK · product_id FK · PK (course_id, product_id)   -- mua bộ nào thì có khóa nào

reviews          id PK · product_id FK · author_name · rating INT CHECK (1–5) · body · created_at
testimonials     id PK · author_name · role · quote · image_url · position

carts            id PK · session_id TEXT UNIQUE NULL · user_id FK → users NULL UNIQUE · updated_at
cart_items       id PK · cart_id FK → carts ON DELETE CASCADE · product_id FK · qty INT CHECK (1–10)
                 · color TEXT NULL · UNIQUE (cart_id, product_id, color)

discount_codes   code TEXT PK · percent INT CHECK (1–100) · is_active BOOLEAN
orders           id PK · number TEXT UNIQUE (vd ORR-1042) · user_id FK NULL · email · first_name · last_name
                 · phone NULL · address · city · zip · country
                 · subtotal_cents · discount_cents · shipping_cents · total_cents · discount_code NULL
                 · status TEXT CHECK ('pending','processing','shipped','cancelled') · created_at
order_items      id PK · order_id FK → orders ON DELETE CASCADE · product_id FK
                 · product_name TEXT · unit_price_cents INT · qty INT · color NULL
                 -- lưu lại tên và giá lúc mua, để sau này sửa giá sản phẩm thì đơn cũ không đổi

enrollments      user_id FK · course_id FK · order_id FK NULL · created_at · PK (user_id, course_id)
lesson_progress  user_id FK · lesson_id FK · completed_at · PK (user_id, lesson_id)
free_lesson_signups  id PK · name · email · created_at
password_resets  token_hash TEXT PK · user_id FK · expires_at · used_at NULL   (làm sau)
session          (bảng do connect-pg-simple tự tạo)
```

Quan hệ chính:

- `products` 1–n `product_images`, 1–n `reviews`.
- `products` n–n `lessons`, qua bảng `product_lessons`.
- `carts` 1–n `cart_items`. `orders` 1–n `order_items`.
- `users` 1–n `orders`. `users` n–n `courses`, qua bảng `enrollments`.
- Đặt đơn có bộ kit, nếu đã đăng nhập, thì tự tạo `enrollments` cho khóa học tương ứng.

---

## 4. Cây thư mục đề xuất

```
orrin/
├── frontend/                      ← mọi thứ trình duyệt tải về
│   ├── index.html  course.html  free-lesson.html  shaving-kits.html
│   ├── kit-detail.html  checkout.html
│   ├── login.html  account.html  admin.html        (thêm ở các giai đoạn sau)
│   ├── 404.html
│   └── assets/
│       ├── css/
│       │   ├── base/        fonts.css · tokens.css · reset.css
│       │   ├── layout/      header.css · footer.css
│       │   ├── components/  about · accordion · button · carousel · cart-drawer · check-list · cta
│       │   │                filters · form · icon · kit · lessons · mentors · order · page-hero
│       │   │                pricing · product-card · section-label · shop-grid · step · stepper
│       │   │                store-head · testimonial · totals   (.css; thực tế sau Giai đoạn 2)
│       │   └── pages/       home.css · course.css · free-lesson.css · shop.css
│       │                    kit-detail.css · checkout.css · (sau này: account.css · admin.css)
│       ├── js/
│       │   ├── main.js              ← điểm vào duy nhất (type="module"), gọi init của từng module
│       │   ├── modules/     nav.js · sticky-nav.js · reveal.js · touch.js · process.js · carousel.js
│       │   │                timeline.js · lessons.js · accordion.js · compare-scroll.js
│       │   │                free-lesson-form.js · product-detail.js · gallery.js
│       │   │                cart.js · cart-lines.js · filter-sort.js · checkout.js
│       │   ├── services/    api.js  ← MỌI lệnh lấy dữ liệu đi qua đây (Giai đoạn 6 đổi sang fetch)
│       │   │                cart.js ← dữ liệu giỏ + tính tiền (Giai đoạn 7 chuyển lên server)
│       │   ├── data/        products.js ← 12 sản phẩm, tạm tới Giai đoạn 6
│       │   └── utils/       money.js · dom.js (el(): tạo phần tử, không dùng innerHTML) · motion.js
│       ├── fonts/           sequel-sans-roman.otf · sequel-sans-medium.ttf
│       ├── images/          hero/ · about/ · features/ · process/ · curriculum/ · guarantee/
│       │                    shop/ · products/ · course/ · testimonials/ · footer/ · icons/ · logo/
│       └── videos/
├── backend/                       ← server Node.js
│   ├── src/
│   │   ├── routes/          products.routes.js · cart.routes.js · orders.routes.js · auth.routes.js ...
│   │   │                    (nhận request, chỉ định controller nào xử lý)
│   │   ├── controllers/     (đọc dữ liệu request, gọi repository, trả JSON)
│   │   ├── repositories/    (chỉ chỗ này mới viết SQL)
│   │   ├── middleware/      require-auth.js · require-admin.js · validate.js · error-handler.js
│   │   ├── config/          db.js · session.js
│   │   ├── validators/      (schema zod cho từng loại dữ liệu gửi lên)
│   │   └── utils/           http-error.js · money.js
│   ├── server.js                  ← file khởi động: tạo app Express, phục vụ ../frontend và /api
│   ├── package.json
│   └── .env.example               ← mẫu các biến bí mật (không chứa giá trị thật)
├── database/
│   ├── schema.sql                 ← tạo bảng
│   └── seed.sql                   ← dữ liệu mẫu lấy từ nội dung web hiện tại (12 sản phẩm, bài học, review...)
├── docs/
│   └── screenshots/               ← ảnh chụp cho README
├── README.md  CLAUDE.md  REFACTOR.md
├── .gitignore  .editorconfig
```

Vai trò từng phần:

- **`frontend/`**: giữ nguyên HTML/CSS/JS thuần.
- **`assets/css/`**: thứ tự nạp đi từ chung tới riêng. `base` là nền tảng, `layout` là khung trang, `components` là các khối dùng lại, `pages` là phần riêng từng trang.
- **`assets/js/`**:
  - `modules/` mỗi file một chức năng.
  - `services/api.js` là "cổng" duy nhất ra back-end.
  - `utils/` là hàm nhỏ dùng chung.
- **`backend/`**: chia 3 lớp. `routes` là cửa vào, `controllers` xử lý, `repositories` nói chuyện với database. Sửa SQL không đụng tới route và ngược lại.
- **`database/`**: chạy `schema.sql` rồi `seed.sql` là có database y như web hiện tại.
- **`docs/`**: ảnh minh hoạ cho README.

---

## 5. Tiêu chuẩn code

### HTML

- **Đúng ngữ nghĩa:**
  - Dùng `header > nav`, `main`, `section` (có tiêu đề), `article` (card review, sản phẩm), `footer`.
  - Thứ gì bấm để làm việc gì đó thì dùng `button`; thứ gì chuyển trang thì dùng `a`.
- **Mỗi trang có:**
  - `lang="en"`, `<title>` riêng, `meta description` và favicon (**đã có**).
  - Open Graph: `og:title`, `og:description`, `og:image`, `og:url`, `og:type`, cùng `twitter:card`. Phần này **thiếu**.
- **Ảnh:**
  - Ảnh có nội dung thì `alt` mô tả; ảnh trang trí thì `alt=""`.
  - Ảnh dưới màn hình đầu dùng `loading="lazy"`.
  - Ảnh nào cũng có `width`/`height` để layout không nhảy lúc ảnh tải xong.
- **Nav và footer giống nhau ở mọi trang.** So sánh các cách tránh copy:

| Cách | Ưu điểm | Nhược điểm |
|---|---|---|
| **A. HTML tĩnh**, bọc bằng `<!-- NAV:START -->…<!-- NAV:END -->`, kèm script `scripts/sync-partials.js` để chép bản gốc sang mọi trang (chạy tay khi sửa) | SEO tốt nhất. Không nháy. Trang vẫn mở được khi JS lỗi. | Có thêm một script tiện ích, chạy bằng Node. |
| B. JS chèn nav/footer lúc trang tải | Sửa một chỗ | Google đọc kém hơn. Nháy khi tải. Không có JS thì mất menu. |
| C. Server render (EJS...) | Sửa một chỗ, SEO tốt | Trang không còn là HTML thuần, và front-end phụ thuộc server. |

**Đề xuất cách A.** Trang đang dùng (`aria-current`) và nút giỏ hàng xử lý bằng thuộc tính `data-` trên `<body>`.

### CSS

- **Mọi giá trị lặp lại đều là biến trong `tokens.css`:**
  - Màu, kể cả các mức `rgba` của màu tối.
  - Font và thang cỡ chữ, ví dụ `--text-14/16/18/20/24/32` và `--display-lg: clamp(...)`.
  - Spacing, bo góc, đổ bóng.
  - Thời gian và kiểu chuyển động (`--dur-fast: .15s`, `--dur: .3s`, `--dur-slow: .4s`).
- **Breakpoint:** CSS không cho dùng biến trong `@media`, nên chỉ ghi quy ước ở đầu `tokens.css`: chỉ dùng `1280 / 1024 / 767 / 374px`.
- **BEM** (`block__element--modifier`): giữ đúng kiểu đang dùng (`nav__logo`, `accordion__panel`, `nav--light`).
- **Giữ desktop-first** (`max-width`).
  - Lý do: toàn bộ 6.521 dòng và thiết kế Figma đều đi từ desktop. Đổi sang mobile-first là viết lại gần hết và rất dễ làm lệch giao diện, trái với mục tiêu "không đổi giao diện".
  - Quy định: chỉ dùng `max-width`, không trộn `min-width`, trừ khi cần một khoảng màn hình cụ thể (đã có 3 chỗ).
- **Media query nằm cùng file với component tương ứng**, ngay dưới style của component đó.
- **Mỗi trang chỉ nạp file nó cần**, theo thứ tự `base → layout → components → pages`. Dùng nhiều thẻ `<link>`, không dùng `@import` vì chậm hơn.
- Bỏ dần `!important` và khối "SỬA LỖI…": gộp vào đúng component.

### JavaScript

- **ES modules:**
  - `<script type="module" src="assets/js/main.js">`. Không còn biến toàn cục.
  - Mỗi module `export function initX()`.
  - Lưu ý: module chỉ chạy qua server (Live Server hoặc Express), không chạy khi mở file trực tiếp bằng đường dẫn `file://`.
- **Module tự kiểm tra trước khi chạy:** `const root = document.querySelector(".filters"); if (!root) return;`
- **Gọi API:**
  - Tất cả đi qua `services/api.js`: một hàm `request()` chung, gửi cookie (`credentials: "include"`), đọc format lỗi thống nhất và ném lỗi có `message`.
  - Giao diện luôn có 3 trạng thái: **đang tải** (skeleton hoặc nút disabled), **lỗi** (dòng báo cho người dùng và nút thử lại), **có dữ liệu**.
- **Không dùng `innerHTML` với dữ liệu từ server.** Dùng `textContent`, hoặc hàm `escape()` trong `utils/dom.js`.
- Tên biến và hàm bằng tiếng Anh, rõ nghĩa. Comment tiếng Việt ngắn cho logic khó.

### Back-end

- **Chia lớp:** route → (middleware validate/auth) → controller → repository → database.
- **Validate ở server** bằng zod, cho mọi `body`, `query`, `params`. Lỗi trả đúng format ở mục 3.0, do một `error-handler` chung xử lý.
- **Mật khẩu** hash bằng bcrypt, cost 10–12. Không bao giờ trả `password_hash` ra ngoài.
- **Đăng nhập bằng session cookie**, không dùng JWT. Lý do:
  - Front-end và API chạy chung một địa chỉ, nên cookie `httpOnly` là đơn giản và an toàn nhất. JS không đọc được cookie này, nên kẻ chèn mã cũng không lấy được.
  - Đăng xuất là xoá session ngay, còn JWT thì phải đợi hết hạn.
  - Cookie: `httpOnly`, `sameSite: "lax"`, `secure` khi chạy https.
- **Phân quyền:** middleware `requireAuth` và `requireAdmin` (kiểm tra `role`).
- **Bí mật để trong `.env`:** `DATABASE_URL`, `SESSION_SECRET`... Có `.env.example` chỉ ghi tên biến. `.gitignore` chặn `.env`.
- **CORS:** vì chạy chung địa chỉ nên mặc định **tắt**. Chỉ bật cho `http://127.0.0.1:5500` khi phát triển bằng Live Server, nếu cần.
- **Chống SQL injection:** chỉ dùng câu lệnh có tham số (`pool.query("... WHERE id = $1", [id])`), không bao giờ ghép chuỗi.
- **Giới hạn đăng nhập sai:** `express-rate-limit` cho `/api/auth/login` (ví dụ 5 lần mỗi 15 phút cho mỗi IP). Thêm `helmet`.

### Chung

- **Tên file và thư mục:** kebab-case, không dấu cách, không chữ hoa. Ví dụ `Sequel Sans Roman Disp.otf` → `sequel-sans-roman.otf`.
- **`.editorconfig`:** thụt 2 dấu cách, UTF-8, LF, có dòng trống cuối file. Đã đổi toàn bộ code front-end từ 4 sang 2 (2026-12-23, commit `style:` riêng).
- **Git commit theo Conventional Commits:** `feat:` thêm tính năng · `fix:` sửa lỗi · `refactor:` sắp xếp lại không đổi chức năng · `chore:` việc lặt vặt · `docs:` tài liệu · `style:` chỉ đổi định dạng code.

---

## 6. Các giai đoạn thực hiện

> Mỗi giai đoạn: làm xong → kiểm tra theo mục 7 → commit → cập nhật REFACTOR.md và CLAUDE.md → **dừng, chờ bạn duyệt**.

### ☑ Giai đoạn 0: Sao lưu và Git (xong 2026-12-23)
- **Mục tiêu:** có điểm quay lại an toàn trước khi đụng code.
- **Việc làm:**
  - Máy **đã có Git 2.53**.
  - `git init`, tạo `.gitignore` (`node_modules/`, `.env`, `.DS_Store`, `Thumbs.db`) và `.editorconfig`.
  - Commit `chore: initial snapshot`.
  - Nén thêm một bản zip dự phòng.
  - Dời dự án sang `C:\Dev\orrin` **trước** `git init` (đã chốt Q8).
- **File ảnh hưởng:** chỉ thêm file mới.
- **Rủi ro:** OneDrive đồng bộ thư mục `.git` (và sau này `node_modules` với hàng nghìn file) có thể gây xung đột hoặc chậm.
- **Định nghĩa hoàn thành:** `git log` có 1 commit, `git status` sạch, có file zip.
- **Kết quả:**
  - Node v26.15.1, npm 11.21.3 đã cài ở `C:\Program Files\nodejs`. Cần mở lại VS Code để terminal nhận lệnh `node`.
  - Thêm `.gitignore`, `.editorconfig`, `.gitattributes` (ép LF, ảnh và font là file nhị phân).
  - Zip dự phòng: `C:\Dev\orrin-backup-2026-12-23.zip`.
  - Chưa đẩy lên GitHub.

### ☑ Giai đoạn 1: Thư mục và tên file (xong 2026-12-23)
- **Mục tiêu:** đúng cây thư mục ở mục 4, phần `frontend/`. Chưa tách CSS/JS.
- **Việc làm:**
  - Dời 6 trang HTML vào `frontend/`; dời `images/`, `fonts/` vào `frontend/assets/` (thư mục `videos/` đã xoá).
  - Đổi tên font sang kebab-case.
  - Chia lại thư mục ảnh theo section nếu cần.
  - Sửa mọi đường dẫn trong HTML, CSS, JS và `products.js`.
- **File ảnh hưởng:** tất cả HTML, style.css (đường dẫn font, ảnh nền), products.js, script.js.
- **Rủi ro:** sót một đường dẫn sẽ thành ảnh trắng hoặc 404. Live Server phải mở từ thư mục `frontend/`.
- **Kết quả:**
  - 6 trang HTML cùng `style.css`, `script.js`, `products.js` nằm trong `frontend/`. CSS và JS tạm để đó, Giai đoạn 2–3 mới dời vào `assets/css/`, `assets/js/`.
  - Font đổi tên: `sequel-sans-roman.otf`, `sequel-sans-medium.ttf`, trong `frontend/assets/fonts/`.
  - Ảnh trong `frontend/assets/images/`. Chia lại: `hero/hero-bg.jpg`, `about/about.jpg`, `logo/logo.svg` + `logo/logo-dark.svg`, `shop-page/` đổi thành `products/`. Các thư mục khác giữ tên.
  - `.vscode/settings.json` đặt gốc Live Server là `/frontend`; `launch.json` mở `frontend/index.html`.
  - Kiểm tra: 65 đường dẫn ảnh/font đều có file thật; Chrome headless mở 7 trang (kit-detail thử 2 sản phẩm): 0 lỗi console, 0 ảnh hỏng, 0 request 404.
- **Định nghĩa hoàn thành:** quét 6 trang không có 404 nào, giao diện y hệt.
- **Commit:** `refactor: restructure folders and kebab-case file names`

### ☑ Giai đoạn 2: Tách CSS (xong 2026-12-23)
- **Mục tiêu:** style.css thành các file nhỏ, dùng token, không đổi giao diện.
- **Việc làm, theo 2 bước an toàn:**
  1. **Cắt nguyên khối, giữ đúng thứ tự** thành các file theo mục 4. Mọi trang nạp đủ các file theo **cùng thứ tự cũ**. Thứ tự rất quan trọng vì CSS file sau đè file trước.
  2. Mới đến:
     - Dời media query về cạnh component.
     - Gộp khối "SỬA LỖI…" vào đúng chỗ.
     - Thay giá trị viết cứng bằng token.
     - Cho mỗi trang chỉ nạp file nó cần.
     - Đổi thụt lề sang 2 dấu cách.
- **File ảnh hưởng:** style.css (sẽ xoá sau khi tách xong), tất cả HTML (thẻ `<link>`).
- **Rủi ro:** **cao nhất trong phần front-end.** Đổi thứ tự là có thể làm lệch giao diện mà khó thấy. Cách giảm rủi ro: chụp ảnh từng trang ở 1440/768/375 **trước**, rồi so sánh **sau**.
- **Định nghĩa hoàn thành:**
  - Ảnh so sánh trước/sau không khác.
  - Hover, menu, giỏ hàng, accordion vẫn chạy.
  - Không còn mã màu hex viết cứng ngoài `tokens.css`, trừ các trường hợp có ghi chú.
- **Commit:** `refactor(css): split stylesheet into base/layout/components/pages`
- **Kết quả:**
  - 35 file trong `frontend/assets/css/` (3 base, 2 layout, 24 components, 6 pages). Component nào dùng ở 2 trang trở lên thì nằm trong `components/` (ví dụ About, Testimonial, Pricing dùng ở cả Home và Course).
  - Media query nằm ngay dưới component, xếp desktop-first (≤1280 → ≤1024 → ≤767 → ≤374). Rule trong khối "SỬA LỖI…" đã gộp về đúng component; 6 cặp rule trùng selector liền kề được gộp làm một.
  - Rule có selector của nhiều component (ví dụ `.sets__grid, .tools__body, …`) tách ra, mỗi component giữ phần của mình (26 rule).
  - 3 rule cố ý đặt sau media query vì vốn đè giá trị trong media (`.store-head--page`, `.stepper--sm`, `.nav--light .btn-outline:hover::before`), có comment giải thích.
  - Mỗi trang chỉ nạp file nó dùng (12–18 file thay vì cả 134 KB). Danh sách do trình duyệt tự dò selector nào khớp phần tử trên trang.
  - Token màu mới trong `tokens.css`: `--white`, `--gray-100/400/500/600`, `--brown-600`, `--error`, `--overlay-0/15/20/30/60/85`, `--backdrop`, `--video-shade`, `--hover-tint`. Thay 63 chỗ. Còn lại 2 chỗ có ghi chú: `#000` trong `mask-image`, màu trong SVG nhúng.
  - **Kiểm tra:** so "style đã tính" của mọi phần tử (kể cả `::before/::after`) trước/sau ở 7 trang × 11 bề rộng (1440 → 320, cả 900×450) × trạng thái thường / hover-focus / menu-accordion-giỏ hàng mở / máy cảm ứng: **0 thuộc tính khác**, 0 lỗi JS, 0 file 404.
  - **Chưa làm:** token cho cỡ chữ và thời gian chuyển động (để sau, không bắt buộc) (`style.css` đã xoá sau khi duyệt; thụt lề đã đổi sang 2, xem Q10).

### ☑ Giai đoạn 3: Chuyển JS sang ES modules (xong 2026-12-23)
- **Mục tiêu:** script.js và products.js thành các module theo mục 4.
- **Việc làm:**
  - Mỗi mục trong script.js thành một module có `init()`, gọi từ `main.js`.
  - `PRODUCTS` thành `export`. Tạm giữ làm dữ liệu cho tới Giai đoạn 6.
  - Bỏ biến toàn cục `kitProduct`: module product-detail trả dữ liệu cho cart.
  - Đổi 3 chỗ `innerHTML`.
  - Thêm `services/api.js`. Lúc này nó đọc `products.js`, để sau này chỉ cần đổi bên trong.
- **File ảnh hưởng:** script.js, products.js (xoá sau khi tách), các thẻ `<script>` trong HTML, cùng script nhỏ trong `<head>` của kit-detail.
- **Rủi ro:** module chạy **sau** khi HTML đọc xong (giống `defer`), nên có thể đổi thứ tự khởi tạo. Hiện tượng "nháy" ở kit-detail phải giữ được.
- **Định nghĩa hoàn thành:**
  - Console không lỗi ở 6 trang.
  - Chạy lại toàn bộ bài test cũ (giỏ hàng, checkout, gallery, lọc/sắp xếp, timeline, carousel, menu).
  - `window` không còn biến riêng của dự án.
- **Commit:** `refactor(js): convert script.js into ES modules`
- **Kết quả:**
  - `script.js` (1.620 dòng) và `products.js` thành 25 file trong `frontend/assets/js/`. Mọi trang nạp một dòng `<script type="module" src="assets/js/main.js">`.
  - Mỗi module `export function initX()`, tự bỏ qua khi trang không có phần tử của nó. `main.js` gọi theo đúng thứ tự cũ.
  - `kitProduct` toàn cục → `initProductDetail()` trả sản phẩm, `main.js` đưa cho `initCart(pageProduct)`.
  - 3 chỗ `innerHTML` (danh sách món, bảng giỏ, món gợi ý) đổi sang hàm `el()` trong `utils/dom.js`: chữ luôn đi qua `textContent`.
  - `services/api.js` có `getProducts()` (async sẵn), đang đọc `data/products.js`. `services/cart.js` gom dữ liệu giỏ và cách tính tiền.
  - Đã giữ hiện tượng không "nháy" ở kit-detail: script nhỏ trong `<head>` vẫn ẩn trang, `product-detail.js` điền xong mới hiện.
  - **Kiểm tra:**
    - Thêm `tools/e2e.mjs`: 50 bước bấm thử (giỏ hàng, checkout, mã giảm giá, báo lỗi form, 2 bước trên mobile, lọc/sắp xếp/phân trang, gallery, timeline, carousel, menu, nav dính, accordion, form free lesson). Code cũ 50/50, code mới 50/50.
    - So style đã tính trước/sau (7 trang × 16 tổ hợp): 0 thuộc tính khác. `tools/smoke.mjs`: 0 lỗi console, 0 file 404.
    - `window` không còn biến của dự án (code cũ: 26–27 tên như `readCart`, `nav`, `PRODUCTS`, `kitProduct`).

### ☐ Giai đoạn 3.5: Giao diện theo Figma mới (thêm 2026-12-23)
- **Mục tiêu:** front-end khớp trang "UI Design" trong Figma (bỏ qua Wireframes và layer "Old (unused)"). Chỉ giao diện, chưa có back-end.
- **Việc làm:**
  - Nav mới: Course, Shaving Kits, About us, Free lesson, Log in, giỏ hàng.
  - Thêm trang About, Log in (có "View as student" / "View as store owner", tạm chưa chạy thật), Order confirmed.
  - Chỉnh các trang cũ cho khớp Figma.
  - Chữ: làm đúng Figma. 2 câu ở khung node 4234:1890 giữ nguyên tới khi bạn quyết.
- **Chưa làm ở đây:** Admin 4 màn hình (Giai đoạn 9), Lesson Player (Giai đoạn 10).
- **Rủi ro:** việc lớn, nên chia nhỏ mỗi trang một commit `feat(ui): ...`, xong trang nào dừng cho bạn duyệt trang đó.
- **Định nghĩa hoàn thành:** từng trang so với ảnh chụp Figma ở desktop và mobile, console không lỗi, giỏ hàng và checkout vẫn chạy.
- **Tiến độ:**
  - **2026-12-24, trang Home (chưa commit, chờ duyệt).** Theo Figma node 2005-261 (desktop), 4296-1650 (mobile), 4296-2793 (menu mở).
    - Nav + footer mới trên cả 6 trang: menu phủ kín có mũi tên, 2 nút Free lesson / Log in ở đáy menu; icon giỏ hàng chỉ hiện số khi giỏ có món. Link `about.html`, `login.html` tạm thời chưa có trang.
    - Home desktop: ảnh mới (testimonial Daniel, Train the way masters do, 3 ảnh curriculum, 5 ảnh shop), sửa chữ nhỏ theo Figma, Stats bỏ `text-box: trim`.
    - Home mobile làm lại toàn bộ: lề 20px / section 64px (chỉ trang Home); Process thành accordion (dòng đầu mở sẵn, nền là poster video); Compare vừa màn hình, không cuộn ngang; Testimonial card dọc, canh trái; Shop 1 cột.
    - Chữ The Kit đổi theo Figma: "...Every set includes the full course." (ông duyệt 2026-12-24).
    - JS: `carousel.js` đọc biến CSS `--carousel-start`; `process.js` thêm accordion ≤ 767px; `nav.js`, `cart.js` chỉnh nhỏ.
    - Ảnh cũ Home không còn dùng: xem danh sách chung ở mục Course bên dưới.
  - **2026-12-24, trang Course (chưa commit, chờ duyệt).** Theo Figma node 4036-2608 (desktop), 4296-2081 (mobile), 4036-2522 (Outcomes).
    - Hero: ảnh video mới `course/hero-video.jpg`, bỏ nhãn `[the course]`, khoảng cách theo Figma.
    - Outcomes (5 bước): **bỏ tự chạy + kéo chuột**, thay bằng ghim section và cuộn trang thì băng 5 bước trượt ngang (Figma ghi "pin the section and drive the steps with scroll"). Bấm 1 bước thì trang tự cuộn tới bước đó. Từ 768px trở lên mới ghim; điện thoại là danh sách dọc. `timeline.js` viết lại.
    - Mentors: 3 ảnh mới (`elias.jpg`, `marco-portrait.jpg`, `nadia-portrait.jpg`), mobile 1 cột.
    - Pricing, Testimonial: dùng chung cách làm với Home. Phần CSS riêng `.page-home` của 2 section này dời sang `components/pricing.css` và `components/testimonial.css` (2 trang dùng chung).
    - Lessons mobile: video lên trên danh sách, dòng chú thích "Now playing" ẩn trên điện thoại.
    - FAQ: bố cục 2 cột (tiêu đề + nút Contact us bên trái, câu hỏi bên phải), bỏ 2 ảnh cũ. Nút Contact us tạm trỏ `#`.
    - Stats mobile: lưới 2×2. Nav: trang đang xem có gạch chân sẵn (ảnh hưởng cả Shaving Kits).
    - Câu của Leo T. đổi theo Figma: "I started with the Foundation Set..." (ông duyệt 2026-12-24).
    - Lệch nhỏ có từ trước: Lessons desktop thấp hơn Figma ~60px, Testimonial desktop ~20px.
  - **2026-12-24, trang Free lesson (đã commit `808f40b`).** Theo Figma node 4123-1059 (desktop), 4296-2476 (mobile).
    - Hero: bỏ nhãn `[Free lesson]`; ảnh video dùng `<picture>`: máy tính/tablet là ảnh mới `free-lesson/razor-hand.jpg` có lớp tối dần xuống đáy, điện thoại giữ `hero/hero-bg.jpg` (đúng Figma từng màn hình). Nút gửi cao 71px.
    - Điện thoại: thứ tự tiêu đề → video → danh sách tick → form; video không có nhãn "Sample lesson"; form nhỏ lại theo Figma (ô 52px, nút 56px).
    - What you'll learn: chữ giới thiệu rộng 455px; điện thoại 1 cột, không kẻ ngang giữa các chương.
    - Testimonial: bỏ 5 ngôi sao; vòng tròn LT ở trên, tên ở dưới, canh giữa; điện thoại không có vòng tròn.
    - Điện thoại dùng lề 20px / section 64px như Home, Course (`body.page-free`).
  - **2026-12-24, trang About mới `about.html` (đã commit).** Theo Figma node 4170-1481 (desktop), 4296-2649 (mobile).
    - 6 section: Hero (ảnh nền, header tối nằm trong như Home), Our Story, Stats, Values, Mentors, CTA. CSS riêng: `pages/about.css`.
    - Values dùng lại card `.feature` của Home (rê chuột: nền tối, câu mô tả trôi lên). CSS card dời từ `pages/home.css` sang `components/feature.css` (2 trang dùng chung); Home kiểm bằng style-snapshot trước/sau.
    - Mentors dùng lại component của Course, thêm biến thể nền sáng `.mentors--light` trong `components/mentors.css`. CTA dùng lại của Course, nút "Compare kits" trỏ `course.html#pricing`.
    - Ảnh mới: `about/team-hero.jpg`, `about/story-razors.jpg`, `about/razor-in-hand.jpg`. Ảnh CTA trùng `stats/stats.jpg` nên dùng lại.
    - `tools/lib/browser.mjs`: thêm `about.html` vào danh sách trang kiểm tra.
    - Theo ý ông: câu mở đầu Our Story chạy hết bề ngang rồi xuống hàng (không giới hạn 1207px như Figma); nửa sau sáng dần từng chữ khi cuộn (`data-reveal`, giống Home); khối ảnh + chữ canh giữa section.
  - **2026-12-24, trang Shaving Kits theo Figma (đã commit).** Figma node 4071-824 (desktop), 4297-2013 (mobile).
    - Ảnh set: Foundation, Expert dùng ảnh mới `shop/foundation-set.jpg`, `shop/expert-set.jpg`; Master đổi sang `shop/master-set-flatlay.jpg`. Sản phẩm 5/8" đổi sang `shop/razor-tortoise.jpg`. Ảnh cũ (`razor-large.png`, `master-set-large.png`, `master-set-small.jpg`, `razor-small.jpg`) vẫn dùng ở Kit detail / giỏ hàng nên giữ.
    - Bộ lọc: lựa chọn thành ô chip 40px, 2 cột (chọn = nền nâu đậm chữ kem), số đếm ghi "9" thay cho "(9)". Ô tick thật vẫn nằm trong chip (trong suốt) để bàn phím dùng được. Chip chỉ áp trong `.filters`, ô đồng ý ở Free lesson không đổi. Từ 1280px trở xuống cột lọc hẹp nên chip xếp 1 cột. `tools/e2e.mjs` sửa lại kiểu số đếm.
    - Nút Sort: "Sort by: Most popular" thành 1 khối chữ như Figma (nút 214×50).
    - Điện thoại (`body.page-kits`, lề 20px / section 64px): set xếp dọc không kẻ viền, nút 56px; dưới tiêu đề Individual Tools là 2 nút "Filters" và "Most popular", bấm "Filters" mới mở khung lọc (`filter-sort.js`, class `.is-open`); sản phẩm lưới 2 cột (tên → ghi chú → giá), nút 44px; không có phân trang; Benefits thành danh sách icon 32px bên trái.
    - Chiều cao so Figma: điện thoại khớp từng section (373 / 1918 / 1984 / 447); máy tính Sets 934 = Figma, Tools 2002 (Figma 2004).
    - **Thêm trang 2 + 3 (Figma 4340-2227, 4340-2491):** 18 món lẻ mới, tổng 27 (Razors 6, Brushes 5, Strops 5, Stones 5, Soaps & care 6; Alum Block xếp vào Stones cho khớp số đếm Figma). Thẻ trong `shaving-kits.html`, dữ liệu cho trang chi tiết trong `data/products.js` (30 món). Ảnh `products/<tên>.jpg` tải từ Figma. Câu mô tả + chất liệu ở trang chi tiết là chữ tạm (Figma không có).
    - **Trạng thái mở (Figma 4243-2116, 4297-2234):** máy tính: Price / Availability cũng là chip, không có số đếm; menu Sort cách nút 8px, dòng 8 × 16px. Điện thoại: khung lọc phủ kín màn hình (tiêu đề + nút X, 3 nhóm luôn mở, chip 48px, đáy "Clear all" + "Show N tools"); Esc / X / Show đều đóng, lúc mở khoá cuộn (`body.menu-open`).
    - Điện thoại vẫn hiện phân trang (27 món = 3 trang; Figma mobile chỉ vẽ trang 1). `tools/e2e.mjs`: bài "trang 2 trống" đổi thành "trang 2 có 9 sản phẩm khác trang 1".
  - **2026-12-24, bộ lọc Shaving Kits chỉ chọn 1 ô mỗi nhóm (ông yêu cầu):** chọn ô mới thì ô cũ cùng nhóm tự bỏ; bấm lại ô đang chọn thì bỏ chọn (Category về All). Áp cho cả Category, Price, Availability (`filter-sort.js`). `tools/e2e.mjs` thêm 2 bài (61 đạt).
  - **2026-12-24, trang Log in + Lesson Player theo Figma (đã commit).** Figma section 4250-2439: Log in 4250-2190 / mobile 4297-2847, Lesson Player 4127-1382 / mobile 4297-2879, 10 ảnh bài học 4346-2400…2517.
    - Trang mới `login.html` (`pages/login.css`, `modules/login-form.js`) và `lesson.html` (`pages/lesson.css`, `modules/lesson-player.js`). Thanh trên gọn dùng chung `components/topbar.css` (2 trang này không dùng menu chính).
    - Log in: bản demo chưa có tài khoản, form kiểm tra email / mật khẩu rồi báo lời nhắn. "View as student" → `lesson.html`; "View as store owner" lúc đó tạm báo "coming soon" (nay mở `admin.html`). Ảnh bên phải trùng `stats/stats.jpg` nên dùng lại.
    - Lesson Player: dữ liệu khoá học `data/lessons.js`, đọc qua `getCourse()` trong `services/api.js`. HTML tĩnh là bài 05 (như Figma); JS đổi ảnh video, tiêu đề, số bài, thời lượng, Overview, Tools used khi bấm bài; `?lesson=N` mở thẳng bài N. Next lesson, Mark as complete (chỉ trong trang, không lưu), 5 tab (← → Home End), gập / mở chương. Play và Upload báo lời nhắn (không có video thật).
    - 10 ảnh `images/lessons/lesson-01…10.jpg` (1600×900, cắt 16:9 giữa ảnh; bài 09 lấy phần dưới như Figma). Icon mới trong `images/icons/`: `chevron-down`, `chevron-left`, `circle`, `check-circle-sm`, `play-sm`, `play-cream`, `chat-rear`, `chat-front`. Biến màu mới `--white-30` (thanh thời gian video).
    - Điện thoại: tiêu đề lên trên video, nút dưới video, tab cuộn ngang, danh sách bài xuống cuối và chỉ mở chương đang học. Tablet (≤1280 / ≤1024) Figma không vẽ: cột bài hẹp lại, tiêu đề + nút xếp dọc.
    - Chiều cao so Figma: Log in 900 / 783 (Figma 899 / 783), Lesson Player 1756 / 1974 (Figma 1757 / 1975).
    - Chữ của 9 bài (trừ bài 05), các tab Notes / Tools used / Mentor feedback / Discussion là chữ tạm (Figma chỉ vẽ Overview bài 05).
    - `tools/lib/browser.mjs`: thêm 2 trang. `tools/e2e.mjs`: thêm 9 bài kiểm tra (59 đạt).
  - **2026-12-24, 4 trang Admin theo Figma (chưa commit, chờ ông xem).** Figma section 4250-2440: Overview 4217-1688, Products 4217-1908, Add / edit product 4219-1750, Orders 4219-1874 (chỉ có bản máy tính).
    - Trang mới: `admin.html`, `admin-products.html`, `admin-product.html` (`?item=<slug>` = sửa, không có = thêm mới), `admin-orders.html` (`?order=<số>` mở sẵn đơn). Khung chung `components/admin.css` (menu trái, thanh trên, nút 56px, nhãn trạng thái, chip, bảng, lời nhắn nổi); mỗi trang 1 file `pages/admin-*.css`. Trang có `noindex`.
    - JS: `admin-shell.js` (số đơn mới cạnh Orders, Customers / Free lesson emails báo "Coming soon" theo ý ông), `admin-overview.js`, `admin-products.js`, `admin-product-form.js`, `admin-orders.js`; hàm chung trong `utils/admin.js`; `svgEl()` mới trong `utils/dom.js` để vẽ biểu đồ.
    - Dữ liệu: sản phẩm vẫn là 30 món của cửa hàng (ông chọn "có bao nhiêu làm bấy nhiêu"), thêm trường `stock` trong `data/products.js` (12 món có trong Figma lấy đúng số Figma, 18 món còn lại mình đặt; ≤ 5 = Low stock). Đơn hàng mẫu `data/orders.js`: 23 đơn tháng 12 chọn món sao cho số trên Overview khớp Figma ($4,812 = kit $3,179 + món lẻ $1,633, trung bình $209, best sellers đúng thứ tự). Đọc qua `getOrders()`, `getSalesHistory()` trong `services/api.js`. Doanh thu = tiền hàng, không tính ship, bỏ đơn huỷ. Ship: dưới $150 tính $9 (giống giỏ hàng).
    - Bản xem thử (3.6.1): bấm được hết. Save chạy đủ luật trước (tên 2–60 ký tự, không trùng tên món khác; chọn loại; giá > 0, ≤ $2,000, tối đa 2 số lẻ; kho là số nguyên 0–9999; kho 0 mà vẫn "In stock" thì báo lỗi; món mới phải có ảnh JPG / PNG ≥ 800 × 800) rồi báo "Preview mode: changes are not saved." Delete, Mark as shipping / delivered, Cancel order cũng chỉ báo như vậy. Email customer mở `mailto:`.
    - Biểu đồ: SVG tự vẽ (không thư viện), khung 704 × 256 như Figma, rê chuột hoặc phím ← → hiện hộp số từng tháng. Màu tô mới `--chart-fill` trong tokens.
    - Log in: "View as store owner" giờ mở `admin.html` (bỏ lời nhắn "coming soon").
    - Màn nhỏ (Figma không vẽ, ông chọn "co giãn cơ bản"): ≤ 1024px menu trái thành thanh ngang trên cùng, bảng cuộn ngang, các khối xếp dọc; điện thoại biểu đồ vuốt ngang.
    - Chiều cao so Figma ở 1440: Overview 1197 (1198), Edit 1029 (1030); Products và Orders dài hơn vì đủ 30 món / 23 đơn (mỗi dòng đúng chiều cao Figma).
    - `tools/lib/browser.mjs`: thêm 5 địa chỉ admin. `tools/e2e.mjs`: thêm 23 bài (84 đạt).
  - **2026-12-24, rà toàn bộ front-end trước back-end:** 20 địa chỉ × 6 bề rộng (1440/1280/1024/768/375/320) đều không lỗi JS, link chết, 404, id trùng, ảnh thiếu alt; code không dùng `innerHTML`, không màu cứng, LF, không BOM. Sửa: `<title>` mặc định của `admin-product.html` thành "New product"; `.lp-tabs` cuộn ngang ở mọi bề rộng (trước chỉ ≤ 767, nên 768–900px bị tràn).
  - **Ảnh không còn dùng ở đâu (ông duyệt, đã xoá 2026-12-24):** `course/marco.jpg`, `testimonials/testimonial-2.jpg`, `guarantee/train.jpg`, `curriculum/step-1.jpg`, `step-2.jpg`, `step-6.jpg`. (Đã sửa: `shop/razor-large.png`, `shop/brushes.jpg`, `course/nadia.jpg` vẫn đang dùng ở Shaving Kits, Kit detail, Free lesson nên **giữ lại**.)

### ◐ Giai đoạn 4: HTML, SEO, nav/footer (phần SEO xong 2026-12-26)

> **Đã làm 2026-12-26:** thẻ Open Graph + Twitter ở 6 trang công khai, ảnh `assets/images/og-image.jpg` (1200×630, chụp phần đầu trang chủ); `noindex` cho checkout / login / lesson (admin có sẵn); server tự thêm tên miền vào og:image (`middleware/share-meta.js`, theo `SITE_URL` hoặc địa chỉ đang gọi); `/robots.txt` + `/sitemap.xml` tạo lúc chạy (đủ trang sản phẩm); `loading="lazy"` cho 20 ảnh dưới màn hình đầu; tiêu đề trang chủ "Orrin – Straight Razor Shaving Course & Kits". **Chưa làm (chờ ông):** các link `href="#"` (Contact, mạng xã hội, Privacy, Terms) chưa có trang; `width/height` cho ảnh (dễ làm méo, để sau).

- **Mục tiêu:** HTML sạch, đồng bộ, đủ thẻ SEO.
- **Việc làm:**
  - Thêm Open Graph và ảnh `og-image.jpg` (1200×630).
  - Thêm `loading="lazy"` và `width/height` cho ảnh còn thiếu.
  - Dời `style="..."` cắt ảnh sang CSS khi hợp lý.
  - Đồng bộ nav/footer theo cách đã chọn (Q6). Logo index trỏ `index.html`.
  - Xử lý các `href="#"` theo ý bạn (ẩn, hoặc trỏ trang "coming soon").
- **File ảnh hưởng:** 6 trang HTML, có thể thêm `scripts/sync-partials.js`.
- **Rủi ro:** thấp. Thêm `width/height` sai tỉ lệ có thể làm méo ảnh, nên CSS phải giữ `height: auto` hoặc `object-fit`.
- **Định nghĩa hoàn thành:**
  - Nav/footer khớp nhau 100% (so bằng `diff`) trừ các phần được phép khác.
  - Có đủ thẻ OG ở mọi trang.
  - Giao diện không đổi.
- **Commit:** `feat(seo): add open graph, lazy images, sync nav and footer`

### ☑ Giai đoạn 5: Khung back-end và database (xong 2026-12-25, chưa commit)

> **Kết quả thực tế** (làm trước Giai đoạn 4 theo ý ông: vào database trước, SEO làm sau):
> - **Neon:** project `noisy-voice-74162985` (tên hiển thị "my-neon-project"), vùng AWS Singapore (gần Việt Nam, Render cũng có Singapore), Postgres 18, chỉ Postgres. Máy này đăng nhập Neon bằng `neonctl auth` (profile DEFAULT).
> - **`backend/`:** Express 5, `pg`, `helmet`, `bcryptjs`. `server.js` → `src/app.js` (phục vụ `../frontend` + `/api`), `src/config/db.js` (pool, chỉ đọc `DATABASE_URL`), `src/middleware/error-handler.js` (format lỗi 3.0, JSON hỏng → 400 `BAD_JSON`, lỗi lạ → 500 không lộ chi tiết), `src/routes/health.routes.js`. Đường `/api/...` không có → 404 JSON; trang không có → 404 chữ.
> - **Lệnh (trong `backend/`):** `npm run dev` (tự chạy lại khi sửa) · `npm run db:setup` (XOÁ rồi tạo lại bảng + nạp mẫu) · `npm run db:seed-build` (tạo lại `seed.sql` từ `frontend/assets/js/data/`) · `npm run db:admin` (tạo tài khoản chủ shop từ `ADMIN_EMAIL` / `ADMIN_PASSWORD` trong `.env`, mật khẩu ≥ 12 ký tự, băm bcrypt cost 12; **chưa chạy, chờ ông đặt mật khẩu**).
> - **`.env`** (đã có, Git bỏ qua): `DATABASE_URL` bản pooled, `sslmode=verify-full`. `.env.example` được commit (thêm `!.env.example` vào `.gitignore`, trước đó bị `.env.*` chặn nhầm).
> - **Database** (`database/schema.sql`, chỉnh từ 3.7 cho khớp dữ liệu thật): `users`, `products` (6 loại như front-end, `stock`, `position`, `is_active` để "xoá mềm", phần chi tiết gom trong `details` JSONB, ảnh chính nằm luôn trong bảng nên bỏ `product_images`), `courses` → `course_modules` → `lessons`, `product_lessons`, `discount_codes` (ORRIN10), `orders` (id = số đơn, trạng thái new / shipping / delivered / cancelled như trang admin, CHECK tổng tiền), `order_items` (lưu tên + giá lúc mua), `monthly_sales` (tổng tháng 7–11 cho biểu đồ), `free_lesson_signups`. Chưa tạo: giỏ hàng, review, testimonial, enrollments, tiến độ học, session (thêm ở giai đoạn dùng tới).
> - **Dữ liệu mẫu** khớp web: 30 sản phẩm, 10 bài, 23 đơn (37 dòng món), doanh thu tháng 12 $4,812 (kit $3,179), trạng thái 2 / 3 / 17 / 1, 4 món sắp hết. Giờ đơn mẫu lưu như viết trong `orders.js`, hiểu là giờ UTC.
> - **CSP của helmet** chặn script viết thẳng trong HTML: `kit-detail.html` có 2 chỗ (ẩn trang khi đang tải, `onsubmit`), đã chuyển sang `assets/js/kit-loading.js` và `product-detail.js`, giao diện không đổi. `tools/smoke.mjs` giờ báo lỗi nếu trang có script / `on...=` viết thẳng.
> - **Session** để Giai đoạn 9 (làm cùng đăng nhập).
> - Kiểm tra: `/api/health` → `{ ok: true, db: true }`; 15 địa chỉ trang qua `http://localhost:3000` ở 1440 và 375 không lỗi, không vi phạm CSP; smoke sạch; e2e 84 đạt.

- **Mục tiêu:** server Express chạy được, có database với dữ liệu mẫu.
- **Việc làm:**
  - Cài Node.js LTS.
  - Tạo `backend/` theo mục 4: `server.js` phục vụ `frontend/`, có route `GET /api/health`.
  - Tạo database trên Neon; viết `schema.sql` và `seed.sql` (12 sản phẩm, ảnh, bài học, review, testimonial, mã ORRIN10, một tài khoản admin mẫu).
  - Viết `.env.example`; thêm error handler chung, `helmet`, session.
- **File ảnh hưởng:** chỉ thêm mới.
- **Rủi ro:** lần đầu cài đặt môi trường. Lỗi kết nối database thường do sai `DATABASE_URL` hoặc thiếu `?sslmode=require`.
- **Định nghĩa hoàn thành:**
  - `npm run dev` mở được web ở `http://localhost:3000` y như Live Server.
  - `/api/health` trả `{ ok: true, db: true }`.
  - Bảng có đủ dữ liệu mẫu.
- **Commit:** `feat(backend): scaffold express server, database schema and seed`

### ◐ Giai đoạn 6: API sản phẩm và khóa học (làm phần lớn 2026-12-25, chưa commit)

> **Kết quả thực tế:**
> - **API** (`backend/src/`: `routes/catalog.routes.js` → `controllers/catalog.controller.js` → `repositories/products.repository.js`, `courses.repository.js`; kiểm tra tham số bằng zod 4 trong `validators/catalog.js` + `middleware/validate.js`):
>   - `GET /api/products?category=&sort=popular|price_asc|price_desc&page=&limit=` (mặc định 9, tối đa 100) → `{ items, page, limit, total, totalPages }`. Tham số sai hoặc lạ → 400 kèm lỗi từng trường.
>   - `GET /api/products/:slug` → 404 nếu không có; slug sai dạng → 400.
>   - `GET /api/courses/:slug` → khoá, chương, bài. `videoUrl` chỉ trả cho bài miễn phí.
>   - Tiền trả bằng cent (`priceCents`), tên trường camelCase. Mọi `/api` có `Cache-Control: no-store`.
>   - Khi chạy ở máy, trang mở bằng Live Server (cổng 5500) được gọi API cổng 3000 (chỉ GET / HEAD, `middleware/dev-cors.js`, tắt khi `NODE_ENV=production`).
> - **Front-end:** `services/api.js` gọi API rồi đổi về đúng dạng cũ (giá theo đô, `img` / `alt`, `lessons: ["03"]`...), nên module không phải sửa. Đã so từng trường: dữ liệu từ API giống hệt `products.js` + `lessons.js`. Trang dùng API: chi tiết sản phẩm, Lesson Player, 4 trang admin (phần sản phẩm). Đơn hàng + số liệu admin vẫn đọc `data/orders.js` (API admin cần đăng nhập, Giai đoạn 9 / 11). Tiến độ học demo (`completed`, `current`) chuyển vào `api.js`.
> - **Đang tải / lỗi:** `page-loading.js` (đổi tên từ `kit-loading.js`) giấu `<main>` ở `kit-detail?item=` và `lesson?lesson=` tới khi điền xong; CSS ở `components/page-loading.css`. `main.js` chạy module cần dữ liệu qua `loadSafely()`: lỗi thì hiện khung `.load-error` (dưới đáy màn hình, nút Try again), module khác vẫn chạy. Xong hết thì gắn `<html data-ready>`.
> - **Công cụ:** `tools/lib/browser.mjs` dùng app Express thật cho `/api` + header CSP, chờ `data-ready`. Thêm `tools/api.mjs` (21 bài). e2e thêm 6 bài (server hỏng, Lesson Player theo `?lesson=`): 90 đạt.
> - **Kiểm tra:** smoke sạch; e2e 90 / 0; api 21 / 0; thử qua Live Server giả lập (cổng 5500) chạy đúng; style-snapshot HEAD (đổi tên class `kit-loading` → `page-loading` trong bản sao) so với bản mới: **0 thuộc tính khác**.
> - **Rà lại trước khi commit (2026-12-25):** thử đọc lén `.env` / `database/` qua `../` và mã hoá đường dẫn → 404; body JSON quá 100KB trước trả 500, nay 413 `PAYLOAD_TOO_LARGE` (lỗi 4xx khác của Express → `BAD_REQUEST`), thêm vào `tools/api.mjs` (22 bài). `npm run dev` giờ theo dõi `src/`, `server.js` và `.env` (đổi `.env` thì tự chạy lại). `npm audit`: 0 lỗ hổng.
> - **Tài khoản chủ shop** đã tạo (`npm run db:admin`, bcrypt cost 12). Mật khẩu database Neon đã đổi sau khi lộ trong ảnh chụp; `.env` chưa từng vào Git.
> - **Chưa làm, chờ ông:**
>   - Q7: thẻ sản phẩm ở Shaving Kits vẫn là HTML tĩnh (giá ở trang này chưa đổi theo database).
>   - Slug sai (`kit-detail.html?item=abc`) vẫn hiện Expert Set như trước; "trang lỗi đẹp" cần thiết kế.
>   - Xoá `data/products.js` và `data/lessons.js` (front-end không còn dùng; chỉ `database/build-seed.mjs` còn đọc).

- **Việc làm:**
  - Viết endpoint 3.1.
  - `kit-detail` lấy dữ liệu từ `/api/products/:slug`.
  - `shaving-kits` lấy danh sách, lọc, sắp xếp, phân trang qua API (xem Q7).
  - Có trạng thái loading và lỗi. Xoá `products.js`.
- **Định nghĩa hoàn thành:**
  - Đổi giá trong database thì web đổi theo, mà không phải sửa HTML.
  - Slug sai thì hiện trang lỗi đẹp, không hiện trang trắng.
  - `?category=abc` trả 400.
- **Commit:** `feat(products): serve products from API`

### ☑ Giai đoạn 7: Giỏ hàng (xong 2026-12-26, khác kế hoạch)

> **Đã làm:** giỏ vẫn ở trình duyệt nhưng chuyển sang `localStorage` (key `orrin-cart-3`): đóng tab mở lại vẫn còn, nhiều tab dùng chung 1 giỏ (sự kiện `storage`). Mỗi món có `slug` (+ `color` nếu chọn màu strop). Mở giỏ / vào checkout thì lấy giá, tên mới nhất từ database, bỏ món đã xoá / hết hàng (`refreshCart`). **Khác kế hoạch 3.2:** không lưu giỏ lên server, vì mỗi khách vào xem sẽ sinh 1 phiên + 1 dòng database (tốn gói Neon miễn phí, thêm cookie cho mọi người). Server vẫn là bên quyết định lúc đặt hàng (giá, tối đa 10, kho).

- **Việc làm:**
  - Viết endpoint 3.2; `cart.js` chuyển từ `sessionStorage` sang API.
  - Giữ nguyên drawer, giới hạn 10 cái, Buy now.
  - Phí ship tính ở server.
- **Định nghĩa hoàn thành:**
  - Đóng tab rồi mở lại, giỏ vẫn còn.
  - Thêm cái thứ 11 thì server trả 409 và web báo "Max 10 in cart".
- **Commit:** `feat(cart): persist cart on server`

### ☑ Giai đoạn 8: Checkout và đơn hàng (xong 2026-12-26)

> **Đã làm:** `POST /api/orders` (chỉ nhận slug + số lượng + màu; gửi kèm giá → 400), gộp dòng trùng, tối đa 10 / món, kiểm tra món còn bán + đủ kho, mã giảm giá từ bảng `discount_codes`, ship $9 dưới $150 (tính trên tiền hàng trước giảm, giống front-end), trừ kho có điều kiện trong 1 transaction (2 người mua món cuối cùng lúc → người sau 409). Lỗi: 400 từng ô, 409 `ITEM_UNAVAILABLE` / `OUT_OF_STOCK` / `TOO_MANY` kèm slug để trang checkout tự sửa giỏ. `POST /api/discounts/validate`. Mỗi IP tối đa 10 đơn thành công / 15 phút. Thông tin thẻ chỉ kiểm tra trên trang, không gửi. Trang cảm ơn hiện số đơn thật + tiền do server tính. Đơn mới là đơn thật (`is_sample = false`) nên hiện ngay ở admin của chủ shop. Test: `tools/api.mjs` (mục "Khách đặt hàng"), `tools/e2e.mjs` dùng email riêng mỗi lần chạy rồi xoá đơn + trả kho.

- **Việc làm:**
  - Viết endpoint 3.3: validate ở server, tính tiền ở server, tạo đơn trong một transaction (gói nhiều lệnh SQL, lỗi giữa chừng thì huỷ hết), xoá giỏ.
  - Trang thành công hiện mã đơn. Thêm dòng "Demo, no real payment".
- **Định nghĩa hoàn thành:**
  - Đơn xuất hiện trong database với giá đúng, kể cả khi cố tình sửa giá ở trình duyệt.
  - Dữ liệu sai trả 400 kèm lỗi từng ô.
- **Commit:** `feat(orders): create demo orders`

### ☑ Giai đoạn 9: Đăng nhập admin + chế độ xem thử (xong 2026-12-25)

> **Kết quả thực tế** (làm trước Giai đoạn 7–8 theo ý ông: quản lý sản phẩm trước, giỏ hàng sau):
> - **Phiên:** `express-session` + `connect-pg-simple` (bảng `session`, đã thêm vào `schema.sql` và tạo riêng trên Neon, không chạy lại `db:setup`). Cookie `orrin.sid`: httpOnly, sameSite lax, secure khi production, hết hạn sau 8 giờ không dùng (rolling). `SESSION_SECRET` (48 byte ngẫu nhiên) trong `.env`; `.env.example` có cách tạo. Production bật `trust proxy`.
> - **API** (`routes/auth.routes.js` → `controllers/auth.controller.js`, `repositories/users.repository.js`, `validators/auth.js`):
>   - `POST /api/auth/login` `{ email, password }` → `{ mode: "owner", canSave: true, user }`. Sai email hay sai mật khẩu đều 401 "Email or password is incorrect."; email không có vẫn so bcrypt với mã băm giả (thời gian như nhau). Chỉ `role = 'admin'` đăng nhập được.
>   - `POST /api/auth/preview` `{ role: "owner" | "student" }` → phiên `preview-owner` / `preview-student` (`canSave: false`).
>   - `POST /api/auth/logout` → 204, xoá phiên + cookie. `GET /api/auth/me` → phiên hiện tại hoặc 401; tài khoản bị xoá / hạ quyền thì phiên hết hiệu lực.
>   - Đăng nhập / vào xem thử đều đổi mã phiên (`regenerate`, chống cố định phiên).
>   - Giới hạn: sai 5 lần / 5 phút / IP → lần 6 bị 429 tới khi hết 5 phút (`express-rate-limit`, đăng nhập đúng không tính; ông đổi từ 15 xuống 5 phút, 2026-12-25); xem thử 30 lần / 15 phút.
>   - Lệnh ghi vào `/api` bắt buộc `Content-Type: application/json` (`middleware/json-only.js`, 415 nếu sai): form của trang lạ không gửi được → thêm lớp chống CSRF ngoài sameSite.
>   - Sẵn cho Giai đoạn 11: `middleware/auth.js` có `requireAdmin` (owner + preview-owner) và `previewGuard(req, wouldSave)` → 403 `PREVIEW_READ_ONLY` kèm `wouldSave`.
> - **Front-end:** `login-form.js` gọi server thật (đúng → `?next=` nếu là trang admin của web, không thì `admin.html`; sai → báo lỗi, xoá ô mật khẩu). 2 nút xem thử vẫn là link (tắt JS vẫn đi được), có JS thì xin phiên trước; xem thử chủ shop về đúng trang `?next=`. `admin-shell.js` kiểm tra phiên trước: không phải owner / preview-owner → `login.html?next=...`; xem thử → dải `.admin-preview` (CSS trong `components/admin.css`, màu `--lime-pastel`); "Log out" huỷ phiên rồi về Log in. Trang admin giấu `<main>` tới khi kiểm tra xong (`page-loading.js data-always`). Live Server: `api.js` gọi `127.0.0.1:3000` khi trang mở ở `127.0.0.1:5500` (cùng site → cookie đi kèm), `dev-cors.js` cho credentials + preflight POST.
> - **Chưa đổi:** nút Save / Delete / đổi trạng thái trong admin vẫn chỉ báo "Preview mode" cho mọi phiên, kể cả chủ shop thật. Ghi thật làm ở Giai đoạn 11.
> - **Công cụ:** `previewOwner()` trong `tools/lib/browser.mjs` (smoke, style-snapshot, e2e dùng). e2e thêm 15 bài (chưa đăng nhập bị chuyển, xem thử học viên / chủ shop, `?next=` an toàn, đăng xuất): 105 đạt. `tools/api.mjs` thêm 18 bài đăng nhập (tạo tài khoản tạm mật khẩu ngẫu nhiên, xoá trong `finally`): 40 đạt.
> - **Kiểm tra:** smoke sạch; rà 20 địa chỉ × 6 bề rộng (có trang admin trong phiên xem thử) sạch; thử qua Live Server giả lập: chuyển về Log in → xem thử → đăng xuất đúng.


> Cập nhật 2026-12-23: làm `login.html` theo Figma (Welcome Back + 2 nút xem thử). Phần đăng ký học viên tạm gác. Các mục bên dưới giữ để tham khảo khi bạn quyết.

- **Việc làm:**
  - Viết endpoint 3.4; thêm `login.html` (có phần đăng ký) và nút tài khoản trên nav.
  - Thêm rate limit cho đăng nhập.
  - Quên mật khẩu **để sau**, vì cần dịch vụ gửi email.
- **Định nghĩa hoàn thành:**
  - Đăng ký → đăng xuất → đăng nhập lại được.
  - Sai mật khẩu 6 lần thì bị 429.
  - Database chỉ có `password_hash`, không có mật khẩu gốc.
- **Commit:** `feat(auth): register, login, logout`

### ☑ Giai đoạn 10: Lesson Player (giao diện demo, xong 2026-12-24)

> Cập nhật 2026-12-23: chỉ làm giao diện theo Figma với dữ liệu mẫu, không có video, không lưu tiến độ.

- **Việc làm:** viết endpoint 3.5; thêm `account.html` gồm khóa học, tiến độ, đơn đã đặt.
- **Định nghĩa hoàn thành:** mua bộ kit thì thấy khóa học; đánh dấu bài đã xem thì tải lại trang vẫn còn; người khác không xem được (403).

### ☑ Giai đoạn 11: Dashboard admin (sản phẩm + đơn hàng xong 2026-12-26)

> **Kết quả thực tế, phần đơn hàng:**
> - `GET /api/admin/orders` (mọi đơn, mới nhất trước, món kèm tên + giá lúc mua từ `order_items`, địa chỉ ghép sẵn), `GET /api/admin/stats` (các tháng trước từ `monthly_sales`, tên tháng tạo trong SQL để khỏi lệch múi giờ), `PATCH /api/admin/orders/:id` `{ status }`.
> - Luật đổi trạng thái (khớp nút trên trang): `new → shipping | cancelled`, `shipping → delivered | cancelled`; `delivered`, `cancelled` là cuối. Sai chiều → `422 INVALID_STATUS_TRANSITION` kèm `current`, `allowed`. Ghi có điều kiện trạng thái cũ (2 người đổi cùng lúc → `409 ORDER_CHANGED`). Xem thử → `PREVIEW_READ_ONLY` + `wouldSave`.
> - Front-end: Overview / Orders tính tiền theo giá lúc mua (đổi giá sản phẩm không còn làm đổi doanh thu cũ: Overview về lại $4,812). Orders: chủ shop đổi trạng thái thật (huỷ hỏi xác nhận), số trên chip / badge đơn mới cập nhật ngay. Lượt đăng ký học thử tháng này vẫn là số demo 148 (form Free lesson chưa lưu, Giai đoạn 12).
> - `data/orders.js`, `data/products.js`, `data/lessons.js`: front-end không dùng nữa nhưng `database/build-seed.mjs` dùng làm nguồn dữ liệu mẫu, nên giữ lại.
> - Test: api thêm 13 bài đơn hàng (đơn tạm cho phần chủ shop, xoá trong `finally`; so md5 bảng orders trước / sau xem thử); e2e thêm 2 bài xem thử ở Orders; thử luồng chủ shop thật trong trình duyệt: đạt, dọn sạch.

#### Phần sản phẩm

> **Kết quả thực tế, phần sản phẩm:**
> - **API** (`routes/admin.routes.js`, `requireAdmin` cho mọi đường): `GET /api/admin/products` (mọi món, kể cả đã ẩn, có `hidden`), `POST /api/admin/products` → 201, `PATCH /api/admin/products/:slug` → 200, `DELETE /api/admin/products/:slug` → ẩn (`is_active = false`). Ảnh công khai: `GET /api/images/:id` (cache 1 năm, immutable).
> - **Thứ tự xử lý (3.6.1), giống nhau cho chủ shop và xem thử:** zod (`validators/admin-products.js`, khớp form: tên 2–60, ghi chú ≤ 40, mô tả ≤ 400, giá ≤ $2,000, kho 0–9999, kho 0 ↔ Sold out cả 2 chiều, không nhận trường lạ) → ảnh (giải mã base64, ≤ 2 MB, đọc loại + kích thước từ nội dung file thật `utils/image-info.js`, phải khớp loại khai báo, ≥ 800 × 800) → luật cần database (trùng tên món đang bán → 409 `NAME_TAKEN`; món không có / đã ẩn → 404) → tính `wouldSave` → `previewGuard` (xem thử: 403 `PREVIEW_READ_ONLY` + `wouldSave`) → `ownerTransaction` (lớp chặn thứ 2, `repositories/write-guard.js`: phiên không phải owner thì ném lỗi, không ghi).
> - **Quyết định:** ảnh tải lên lưu trong bảng `uploads` (BYTEA), vì Render miễn phí xoá ổ đĩa mỗi lần deploy; `image_url = 'api/images/<id>'`; thay ảnh thì xoá ảnh tải lên cũ trong cùng transaction. Xoá = ẩn (đơn cũ vẫn trỏ được). Slug tạo từ tên khi thêm (trùng thì `-2`, `-3`), giữ nguyên khi đổi tên. Bật Best seller → nhãn "Best seller"; tắt chỉ bỏ nhãn đó, giữ nhãn khác.
> - **Hạ tầng:** `withTransaction` trong `config/db.js`; JSON tối đa 3 MB riêng cho `/api/admin` (chỗ khác 100 KB); lỗi trong object con báo theo ô ngoài cùng (`image.data` → `image`); `toProduct` dùng chung (`controllers/product-json.js`). Bảng `uploads` đã thêm vào `schema.sql` và tạo riêng trên Neon (không chạy lại `db:setup`).
> - **Sửa lỗi phát hiện khi thử:** CSP mặc định của helmet chặn ảnh `blob:`, nên khung xem trước ảnh vừa chọn ở form admin không hiện khi chạy qua server (lỗi có từ Giai đoạn 5, Live Server không có CSP nên không thấy). Giờ `img-src 'self' data: blob:` trong `config/security.js`, server và `tools/lib/browser.mjs` dùng chung. Ảnh `/api/images` gửi `Cross-Origin-Resource-Policy: same-site` để Live Server (cổng 5500) hiện được.
> - **Front-end:** `api.js` thêm `getAdminProducts` / `createProduct` / `updateProduct` / `deleteProduct`, ảnh `api/...` đổi sang địa chỉ server. Form sản phẩm: kiểm tra trên máy trước, rồi gửi server (ảnh base64, kiểm tra ≤ 2 MB trên máy); lỗi server hiện dưới đúng ô (`description` ↔ ô `text`). Chủ shop: thêm xong sang trang sửa món mới và báo "“…” was added."; sửa → "Changes saved."; xoá hỏi `confirm()` rồi về danh sách. Xem thử: "Preview mode: everything checks out, but changes are not saved." / "… was not deleted." (không hỏi confirm). `admin-shell.js` gắn `data-admin-mode` lên `<html>`. Overview / Orders đọc cả món đã ẩn để đơn cũ vẫn có tên.
> - **Kiểm tra:** `tools/api.mjs` 73 bài (thêm 33 bài admin, có "database không đổi sau mọi lệnh xem thử" bằng md5 bảng products + số dòng uploads); e2e thêm bài kho > 0 mà Sold out, lưu / xoá ở chế độ xem thử; thử luồng chủ shop thật trong trình duyệt (thêm có ảnh → trang chi tiết cửa hàng hiện món + ảnh → sửa giá → xoá ở danh sách): đạt, dọn sạch.
> - **Sửa theo feedback ông (2026-12-26):**
>   - Cửa hàng khớp database (giải Q7): `modules/catalog-sync.js` giữ thẻ viết sẵn (ảnh thẻ theo Figma) nhưng điền tên, giá, ghi chú, nhãn, kho từ database; bỏ thẻ món đã xoá; lưới Individual Tools thêm thẻ món mới và xếp theo thứ tự database, rồi `filter-sort.js` đếm / lọc / chia trang. Ảnh thẻ chỉ đổi khi chủ shop tải ảnh mới lên. Cũng cập nhật giá thẻ set, bảng giá Home / Course, "(From $...)", thẻ "You may also like". Shaving Kits giấu nội dung tới khi khớp xong (`page-loading.js data-always`); Home / Course không cần server (lỗi thì giữ giá viết sẵn).
>   - Ảnh tải lên không hiện khi mở bằng Live Server: Chrome coi `127.0.0.1:5500` và `:3000` là khác site nên chặn `Cross-Origin-Resource-Policy: same-site`. Ảnh `/api/images` giờ gửi `cross-origin` (ảnh công khai).
>   - Admin "View store" → `shaving-kits.html`.
>   - Nhớ đăng nhập: chủ shop đăng nhập thật giữ phiên 30 ngày (rolling), xem thử vẫn 8 giờ. Nav "Log in" đổi thành tên tài khoản (`users.name`) và trỏ `admin.html` (`modules/account-link.js`; chỉ hỏi `/auth/me` khi localStorage có dấu `orrin-signed-in`). Mở `login.html` khi đã đăng nhập → vào thẳng admin. Góc trên admin hiện tên + chữ viết tắt. Đăng xuất / xem thử xoá dấu.
>   - Giá lẻ hiện đủ 2 số: admin `usd()` ("$36.50"), trang chi tiết dùng `money()`.
> - **Lưu ý test:** e2e / api so số liệu Figma của dữ liệu mẫu (30 món, giá $119...). Database hiện có dữ liệu ông sửa tay (giá Straight Razor $29, 2 món "Trọng"/"Trong") nên 9 bài e2e + 4 bài api lệch số; trả dữ liệu về mẫu thì đạt lại.
> - **Còn lại:** phần đơn hàng (đổi trạng thái, số liệu Overview đọc từ database; đơn cũ phải giữ giá lúc mua, hiện Overview tính theo giá hiện tại nên đổi giá làm đổi doanh thu cũ).
> - **Kiểm tra toàn site (2026-12-26, commit `cf9760d`):** giỏ hàng "Popular" lấy giá DB và ẩn món xoá/hết hàng; tự thêm nút trang khi >27 món; hết hàng → nút "Sold out" (thẻ shop, trang bộ kit); trang bộ kit bỏ món thiếu, slug sai → `shaving-kits.html#tools`; lọc giá `under-50` / `50-100` / `over-100` đúng với giá lẻ; tên tài khoản dài cắt "…"; bảng admin ≤1024px cuộn ngang (min-width 1040px); `requireAdmin` kiểm tra lại user mỗi request. Chưa làm: focus trap của bảng lọc mobile.
> - **Lướt thử (UX, chưa sửa, chờ duyệt):** CLS ≈ 0 mọi trang; chưa có cuộn mượt cho link `#`; `data-reveal` chỉ ở Home / About; `<main>` ẩn 0,2–0,35s lúc chờ dữ liệu ở Shaving Kits / bộ kit.
> - **Đơn mẫu / đơn thật (2026-12-26, theo góp ý):** cột `orders.is_sample`; 23 đơn seed là mẫu. Chủ shop chỉ thấy + đổi được đơn thật; xem thử chỉ thấy đơn mẫu (không lộ dữ liệu khách thật cho người lạ). `/api/admin/orders` trả thêm `period` (chủ shop: tháng hiện tại theo giờ shop `SHOP_TZ = Asia/Ho_Chi_Minh` trong `admin-orders.repository.js`; xem thử: 12/2026). Số đơn tính cả đơn huỷ, doanh thu bỏ đơn huỷ (tháng này và các tháng trước giống nhau); `/api/admin/stats` của chủ shop tính 5 tháng trước từ đơn thật + `free_lesson_signups`. Database cũ: chạy `node --env-file=.env scripts/migrate-orders-sample.js` (trong `backend/`, chạy lại không sao). Đơn thật chỉ có khi làm Giai đoạn 8 (checkout).
> - **Đã gộp vào `main`:** chuyển trang mượt + cuộn mượt; `assets/js/view-transition.js` (script thường trong `<head>` cả 13 trang) nuốt lỗi "Transition was aborted" khi trình duyệt huỷ hiệu ứng. Menu điện thoại đang mở thì nav không giữ riêng khi chuyển trang (`.nav.is-open`). Hiện dần khi cuộn: `scroll-fade.js` trượt từng item bên trong `main > section` (Home: `body > section`), mỗi section một hàng chờ, item cách nhau 90ms theo thứ tự (đợt dài thì nén nhịp, tối đa 700ms), 0.7s ease-in-out; ẩn ngay rồi khung hình sau mới gắn transition (đổi 2026-12-26 theo góp ý: trước đó trượt cả section), in trang thì hiện hết (bỏ Outcomes, Process), tắt khi giảm chuyển động.
> - **Sửa bố cục (2026-12-26, theo agent rà):** bảng admin nằm trong `.admin-table-wrap` (`overflow-x: auto` + bóng mép bằng nền `local`/`scroll`), bỏ `overflow-x` ở khung ngoài; `.admin-preview` lề 24px (≤1024) / 20px (≤767); `.admin-form__row > * { flex: none }` khi xếp dọc; `.lp-tabs` bóng mép trên mobile; `.course-hero__media` và ảnh lớn `.shop__grid` giới hạn `max-height` theo `100svh` (mobile `none`); `login__panel` gọn lại ở màn thấp.
> - **Theo trả lời của ông (2026-12-27):** lề mobile 20px cho mọi trang (`--pad-x` trong `tokens.css`, bỏ 5 chỗ gán lại ở từng trang; khung ảnh kit, thông báo checkout, trang 404 dùng `var(--pad-x)`). Ảnh trang chi tiết co giãn theo % bề ngang cột (vuông, bỏ giới hạn `svh`), tablet giữ 2 cột. Ảnh testimonial `object-fit: cover`. © 2026. Đã quét 6 trang × 26 độ rộng (320–1920): 0 ảnh méo.
> - **Trang chi tiết mobile theo Figma 4297:2286 (2026-12-29):** thanh Back rút gọn, ảnh tràn mép, bộ chọn bộ `.set-pick` (chỉ điện thoại, JS tạo từ danh sách bộ), giá ở nút Buy now, In the box + You May Also Like 2 cột, Lessons/Reviews đúng cỡ Figma; chiều cao từng phần lệch Figma ≤ 2px. `flashAdded()` dùng `replaceChildren(label())` để nhãn có thể là phần tử.
> - **Bản thử chuyển trang:** nhánh `try/page-transitions` (commit `499e094`): `@view-transition { navigation: auto; }` trong `base/reset.css`, mờ ra / hiện vào + trượt 12px, `.nav` và `.admin-side` có `view-transition-name` riêng nên đứng yên, tắt khi `prefers-reduced-motion`, kèm `scroll-behavior: smooth`. Chưa gộp vào `main`.

- **Việc làm:** viết endpoint 3.6; làm `admin.html` theo 4 màn hình Figma đã thiết kế.
- **Định nghĩa hoàn thành:**
  - Tài khoản thường gọi `/api/admin/*` bị 403. Admin đổi trạng thái đơn và sửa giá sản phẩm được.
  - Chế độ xem thử: bấm được mọi nút; dữ liệu sai báo lỗi từng ô giống hệt chủ shop; dữ liệu đúng trả `PREVIEW_READ_ONLY` kèm `wouldSave`.
  - Database không đổi sau khi chạy hết test ở chế độ xem thử, kể cả gửi request thẳng tới API (so số dòng và nội dung các bảng trước/sau).
  - Có test tự động cho mọi luật ở mục 3.6.1, kể cả đổi trạng thái đơn sai chiều.

### ◐ Giai đoạn 12 (tuỳ chọn): Form free lesson và email (phần lưu đăng ký xong 2026-12-26)

> **Đã làm:** `POST /api/free-lesson` lưu tên, email, đồng ý nhận tin vào `free_lesson_signups` (email không trùng: gửi lại thì cập nhật). Overview của chủ shop đếm lượt đăng ký thật trong tháng. **Chưa làm:** gửi email (bài học, xác nhận đơn) — cần dịch vụ gửi mail (vd Resend, gói miễn phí) và tên miền; trang admin "Free lesson emails" / "Customers" vẫn báo "sắp có".

- **Việc làm:** lưu đăng ký vào `free_lesson_signups`; gửi email bài học, kèm quên mật khẩu, bằng Resend nếu bạn muốn (Q12).

### ◐ Giai đoạn cuối: README, deploy, kiểm tra tổng thể (chuẩn bị xong 2026-12-26)

> **Đã làm:** `README.md` (tiếng Anh, cho người xem GitHub), `render.yaml` (Render Blueprint: `NODE_ENV=production`, `SESSION_SECRET` tự sinh, `DATABASE_URL` + `SITE_URL` tự dán), `npm run db:migrate` (cập nhật database đang chạy, không xoá dữ liệu), trang `404.html` (server trả cho mọi trang không có). **Còn lại (cần ông):** repo GitHub riêng tư (ông chốt 2026-12-26, nên giữ font Sequel Sans), tạo repo + push, tạo service trên Render, chạy lại checklist trên link thật.

- **Việc làm:**
  - README tiếng Anh gồm: giới thiệu, ảnh chụp, link demo, tài khoản demo, công nghệ, tính năng, cách chạy ở máy, cấu trúc thư mục, những gì đã học.
  - Deploy: Render (back-end, phục vụ luôn front-end) + Neon (database).
  - Thêm trang 404.
  - Xem lại các mục ghi tạm ở mục 8 (ví dụ nút "Exit preview") và quyết làm hay bỏ.
  - Chạy lại toàn bộ checklist mục 7 trên link thật.
- **Định nghĩa hoàn thành:** người lạ mở link, xem sản phẩm, thêm giỏ, đặt đơn demo, đăng nhập bằng tài khoản demo được, không lỗi console.
- **Commit:** `docs: add README` · `chore: deploy config`

---

### Rà soát 2026-12-29 (nội dung + khách / admin / bảo mật)
- Nội dung: 16 đề xuất đã sửa (xem NHAT-KY 2026-12-29). Reviews có 6 lời đánh giá + mũi tên (`modules/reviews.js`).
- `backend/scripts/migrate.js`: bỏ dấu xung đột git, thêm bước sửa mô tả ảnh Bismarck.
- Server: huỷ đơn trả kho (`updateOrderStatus`), giới hạn 10 tính theo món, ảnh phải trọn vẹn và ≤ 6000 px, doanh thu thật trừ giảm giá.
- Front-end: giỏ hàng tự sửa dữ liệu hỏng, nút + theo kho, mã giảm giá đổi thì bỏ mã cũ, `money()` có dấu phẩy, admin đơn hiện Subtotal / Discount / Phone, link sai có báo.
- Test mới trong `tools/api.mjs`: huỷ đơn trả kho, 2 màu cộng lại quá 10, ảnh cụt, ảnh khai kích thước quá lớn.
- Còn mở: khôi phục sản phẩm đã ẩn, khoá đăng nhập theo tài khoản, kiểm tra Origin phía server, trang Privacy / Terms.

### Rà khoảng cách với Figma 2026-12-30
- Nhãn `.pill` và `.admin-tag--new/--low` đổi sang nâu (`--dark` / `--brown-600`).
- Sửa khoảng cách theo Figma: `feature.css` (row-gap 0, card mobile 28px), `lessons.css`, `step.css`, `pricing.css`, `shop-grid.css`, `cta.css`, `kit.css`, `checkout.css`, `order.css`, `course.css` (FAQ + bài học mobile), `home.css`.
- Lighthouse (web thật): SEO 100 các trang nội dung, 66 ở trang noindex (cố ý). Ảnh: bản `.webp` cạnh mỗi `.jpg/.png`, `backend/src/middleware/webp.js` gửi bản WebP khi `Accept` có `image/webp` (+ `Vary: Accept`). Kit detail: tiêu đề accordion h3 → h2.
- Người dùng chọn: Testimonial giữ 112px; thêm `.set-pick` cho desktop/tablet (Figma 4269:6397, các bước đánh số khi có ô chọn bộ); `.nav__cart-count` và `.admin-preview` nền `--brown-600`.

## 7. Cách kiểm tra (checklist sau mỗi giai đoạn)

**Front-end**
- [ ] 6 trang mở được, **console không lỗi**, không file nào 404 (tab Network).
- [ ] Giao diện giữ nguyên ở **1440px, 768px, 375px**. Chỉ chụp so sánh chỗ vừa sửa.
- [ ] Hover nút, hover card features, hover process (desktop), chạm process (mobile).
- [ ] Menu hamburger mở/đóng, Tab không thoát ra ngoài menu, nav dính khi cuộn.
- [ ] Testimonial kéo được, timeline outcomes chạy, accordion mở/đóng.
- [ ] Giỏ hàng: thêm, sửa số lượng, xoá, Buy now, giới hạn 10, tải lại trang vẫn còn.
- [ ] Shaving Kits: lọc, sắp xếp, phân trang. Kit detail: đổi ảnh, nút Back, đúng sản phẩm theo `?item=`.
- [ ] Checkout: báo lỗi khi bỏ trống hay sai email, mã ORRIN10, đặt hàng xong.
- [ ] Bật "giảm chuyển động" trong máy thì hiệu ứng tắt đúng.

**Back-end** (thử bằng tab Network hoặc file `.http` trong VS Code)
- [ ] Mỗi endpoint mới: gửi đúng → mã 200/201 và dữ liệu đúng.
- [ ] Gửi thiếu hoặc sai → 400 với format lỗi chung. Slug không có → 404.
- [ ] Gọi endpoint 🔒 khi chưa đăng nhập → 401. User thường gọi endpoint 🛡️ → 403.
- [ ] Không có giá trị bí mật nào trong code đã commit (`git grep -i "password\|secret"`).

---

## 8. Việc nên làm sau (không tự làm)

- Nén ảnh sang **WebP/AVIF**, dùng `<picture>` có ảnh dự phòng.
- Đổi font sang **.woff2** (nhẹ hơn khoảng 30–50%).
- Đo **Lighthouse** (hiệu năng, khả năng truy cập, SEO), mục tiêu ≥ 90.
- Test trên **điện thoại thật** (iPhone Safari và Android Chrome).
- Trang **404** riêng.
- Dòng chú thích **"Demo portfolio, not a real store"** ở footer và checkout.
- Thay 4 video process và video bài học khi bạn có nội dung.
- Trang About, Blog/Contact/Privacy/Terms, link mạng xã hội.
- Quyết định font Reckless: mua bản quyền, hoặc bỏ hẳn và dùng Georgia.
- **Nút "Exit preview" (ghi tạm 2026-12-23, chưa chốt):** nút trên dải báo chế độ xem thử, bấm là thoát phiên xem thử và về Home. Xem Figma đã vẽ chưa ở Giai đoạn 3.5; quyết định làm hay không ở Giai đoạn cuối.
- **Trước khi đẩy repo public:** `fonts/` đang chứa Sequel Sans (font có bản quyền). Đẩy lên là phát tán lại font, cần quyết định bỏ ra khỏi repo (thêm vào `.gitignore` và gỡ khỏi lịch sử Git) hay thay font khác.

---

## 9. Câu hỏi cho bạn (cần trả lời trước khi bắt đầu)

**Trước Giai đoạn 0**

> ✅ Đã trả lời 2026-12-23: Q8 dời sang `C:\Dev\orrin`, Q9 public (dọn code trước khi đẩy), Q13 đã dọn, Q1 xem mục 0 (đăng ký học viên tạm gác), Q2 chọn (a), Q3 cài Node LTS, Q4 có, Q5 xem mục 0.

- **Q8. Dời thư mục ra khỏi OneDrive?**
  - Đề xuất dời sang `C:\Dev\orrin`. OneDrive đồng bộ `.git` và `node_modules` dễ gây xung đột và rất chậm.
  - Có thể giữ OneDrive làm bản sao lưu zip.
- **Q9. Repo GitHub để public hay private?**
  - Portfolio thường để **public**, để nhà tuyển dụng xem code.
  - Trước đây bạn từng hỏi về việc giữ code riêng tư.
- **Q13. Danh sách xoá ở mục 1.5:** bạn có duyệt xoá `scissors.png`, `.tag--lime`, các dòng gọi 4 video chưa có, và `CLAUDE.md` rỗng (thay bằng bản có nội dung) không?

**Trước phần front-end (Giai đoạn 1–4)**

- **Q6. Nav/footer:** chọn cách A (HTML tĩnh + script đồng bộ, đề xuất), B (JS chèn) hay C (server render)?
- ~~**Q10. Đổi thụt lề từ 4 sang 2 dấu cách?**~~ **Đã chốt: đổi sang 2** (2026-12-23). Làm một lần trong commit riêng `style:`; `git diff -w` trống (chỉ đổi khoảng trắng), e2e 50/50, smoke sạch, style 0 khác. `tools/` vốn đã thụt 2; file `.md` giữ nguyên vì thụt lề trong Markdown ảnh hưởng danh sách.
- **Q11. Các link `href="#"`:** tạm ẩn đi, hay trỏ tới một trang "Coming soon" chung?

**Trước phần back-end (Giai đoạn 5 trở đi)**

- **Q1. Tài khoản học viên và dashboard học viên.**
  - Trước đây bạn đã quyết định: *không có tài khoản khách hàng, không có dashboard học viên; bài học miễn phí gửi qua email; chỉ có dashboard admin*.
  - Bản yêu cầu mới lại có đăng ký/đăng nhập và dashboard học viên.
  - Bạn muốn theo hướng nào? Nếu bỏ phần tài khoản khách thì bỏ Giai đoạn 9–10 (chỉ giữ đăng nhập admin) và dự án ngắn hơn nhiều.
- **Q2. Công nghệ back-end:** a, b hay c? Điền vào ô "MÌNH SẼ CHỌN" ở mục 2.
- **Q3. Cho phép cài Node.js LTS** lên máy? Cần cho lựa chọn (a), và cho script đồng bộ nav/footer.
- **Q4. Khách chưa đăng nhập có được đặt hàng không** (guest checkout)? Đề xuất: **có**, giống web hiện tại. Đăng nhập chỉ để xem lại đơn và khóa học.
- **Q5. Khóa học bán thế nào?**
  - Nội dung hiện tại nói "khóa học đi kèm mọi bộ kit".
  - Vậy mua bộ kit nào thì tự có quyền học? Có bán khóa học riêng không?
  - Mua dụng cụ lẻ thì có quyền học không?
- **Q7. Thẻ sản phẩm ở Shaving Kits:** render bằng JS từ API, đề xuất vì hết cảnh dữ liệu lặp 2 nơi (Google vẫn đọc được, chỉ kém hơn một chút)? Hay giữ HTML tĩnh?
- **Q12. Email** (bài học miễn phí, quên mật khẩu): làm luôn trong dự án (cần tài khoản Resend miễn phí và một tên miền để gửi ổn định), hay để sau?
- **Q14. Video bài học:** nếu sau này có video, bạn muốn để ở đâu (YouTube để chế độ không công khai, Cloudinary...)? Việc này chỉ ảnh hưởng cột `video_url`.
- **Q15. Ngôn ngữ README:** đề xuất **tiếng Anh**, kèm một đoạn tóm tắt tiếng Việt nếu bạn muốn.
