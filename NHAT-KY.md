# Nhật ký dự án Orrin

Mỗi ngày làm việc ghi một mục, ngày mới nhất ở trên cùng.
Kế hoạch đầy đủ nằm trong [REFACTOR.md](REFACTOR.md), file này chỉ tóm tắt.

---

## 2026-12-30

**Nhãn nâu + rà khoảng cách với Figma**
- Ảnh dao cạo lớn ở mục Shop trang chủ giờ cách đường kẻ 24px.
- Nhãn vàng (New, Best seller, Most popular, Low stock) đổi sang nâu. Trong Admin, nhãn New / Low stock nâu, Shipping nâu đậm hơn để vẫn phân biệt được.
- Đo lại từng section trên 9 trang (desktop 1440 + mobile 375) với Figma, sửa các chỗ lệch do khoảng cách:
  - Trang chủ: 2 hàng card Overview sát nhau; mobile card cao 212px, Curriculum, bảng giá, Shop.
  - Course: danh sách bài desktop đúng 1881px, mobile mỗi bài 85px; FAQ mobile mỗi câu 68px.
  - Free lesson: số chương cao 21px. CTA mobile: tiêu đề line-height 1.1.
  - Kit detail: các mục accordion cao 79px (mục mở 286px).
  - Checkout mobile: thanh trên 60px, thanh "Order summary" 60px, các nhóm cách 36px, ZIP + Country chung một hàng.
- Đã khớp sẵn: Log in, Lesson Player, form Admin (dư 48px chỉ vì thanh Preview).
- Chỗ lệch do nội dung (đã thống nhất đổi chữ) thì giữ nguyên. Phân trang Shaving Kits mobile cũng giữ (Figma không vẽ nhưng cần cho 27 sản phẩm).
- Ông trả lời: Testimonial giữ 112px cả hai trang.
- Kit detail desktop có thêm ô "Your set" (Foundation / Expert / Master) theo Figma, đánh số 1 Your set, 2 Strop colour. Tablet: tên trên, giá dưới cho khỏi chạm mép.
- Số đếm giỏ hàng và thanh Preview trong Admin đổi sang nâu (số giỏ có viền kem mảnh để thấy rõ trên ảnh tối).

**Chấm điểm Lighthouse trên web thật + làm nhẹ ảnh**
- SEO 100 ở mọi trang nội dung. Log in / Checkout / Lesson 66 vì cố ý chặn Google (noindex), đúng như mong muốn. Best Practices 100 ở tất cả các trang.
- Ảnh: mỗi ảnh .jpg / .png có thêm bản .webp nằm cạnh (77 ảnh: 6,9MB → 3,4MB). Server tự gửi bản .webp cho trình duyệt nào nhận được, trình duyệt cũ vẫn nhận ảnh gốc. Không sửa HTML hay database. Ví dụ ảnh Expert Set: 338KB → 85KB.
- Kit detail: tiêu đề các mục đóng/mở đổi h3 → h2 (đúng thứ tự tiêu đề, giao diện không đổi).
- Giữ nguyên: Lighthouse báo "chữ mờ" ở hiệu ứng chữ sáng dần khi cuộn và các bước Outcomes chưa tới lượt (thiết kế cố ý).
- Test: smoke không lỗi, e2e 112/112, api 124/124 (thêm 2 test ảnh WebP).
- Test: smoke không lỗi, e2e 112/112, api 122/122.
---

## 2026-12-29

**Khuya 29/12: web chạy thật**
- Code đã lên GitHub (repo riêng tư `ThanhTrong-Dev/orrin`).
- Web chạy trên Render: https://orrin-b2y2.onrender.com. Mỗi lần push lên `main`, Render tự cập nhật.
- Đã kiểm tra trên web thật: các trang, API, database, header bảo mật, xem thử admin không lưu được, chặn yêu cầu từ trang khác.
- Bản miễn phí ngủ sau 15 phút không ai vào, lần mở đầu chờ khoảng 50 giây.
- Web thật dùng chung database Neon với máy ông: sửa ở đâu cũng thấy ở cả hai.

**Tối 29/12: chọn làm những gì đáng làm cho portfolio**
- Server giờ kiểm tra lệnh ghi (đặt hàng, sửa sản phẩm, đổi trạng thái) phải đến từ chính trang Orrin; trang khác gửi tới bị chặn (403). Có 3 test mới.
- README có thêm mục Security và Known limitations (ghi rõ những gì cố ý bỏ qua vì là demo).
- Không làm: khôi phục sản phẩm đã xoá, khoá theo tài khoản, trang Privacy / Terms.
- Test: e2e 112/112, api 122/122, smoke không lỗi.

**Sửa hết 16 đề xuất nội dung + rà lỗi như khách thật / chủ shop / bảo mật (chiều 29/12)**
- Nội dung: học thử giờ mở bài ngay trên trang (không hứa gửi email), Log in ghi rõ chỉ dành cho chủ shop, checkout có gợi ý mã ORRIN10, bỏ "trả lời trong 1 ngày", số liệu About không trùng trang chủ, tiêu đề pricing / testimonial không lặp giữa các trang, "YouTube", chữ ship "từ $150 (dưới đó $9)".
- Trang sản phẩm: 2 mũi tên Reviews giờ chạy thật (6 lời đánh giá, số 01–06 đổi theo).
- Lỗi lớn tìm thấy: file `migrate.js` bị dính dấu xung đột git từ 26/12 nên `npm run db:migrate` không chạy được. Đã sửa, chạy lại được.
- 2 agent đóng vai khách và chủ shop: không có lỗ hổng nặng (xem thử không lưu được gì, không chèn được script, không vượt quyền). Đã sửa:
  - Huỷ đơn giờ trả hàng về kho.
  - Giới hạn 10 cái tính cả món (trước đây chia 2 màu là mua được 12).
  - Giỏ bị sửa tay (số âm, số lẻ, màu lạ) được sửa lại thay vì làm hỏng checkout.
  - Nút + dừng ở số hàng còn trong kho.
  - Sửa mã giảm giá sau khi áp thì bỏ mã cũ.
  - Giá có dấu phẩy ($3,468).
  - Admin: đơn hiện Subtotal + Discount (mã) + số điện thoại; link đơn / sản phẩm sai có báo; doanh thu trừ giảm giá; biểu đồ tự nới trục khi quá $4K; ảnh cụt hoặc quá lớn bị chặn (trước bị lỗi 500).
- Test bảo mật: npm audit 0 lỗ hổng, lịch sử git không có mật khẩu, 11 kiểu SQL injection đều bị chặn (400), file bí mật đều 404, không lộ lỗi server.
- Chưa làm (cần ông quyết): khôi phục sản phẩm đã xoá, khoá đăng nhập theo tài khoản (giờ theo IP), kiểm tra Origin ở server, trang Privacy / Terms.
- Test: smoke không lỗi, e2e 112/112, api 119/119.

**Trang chi tiết sản phẩm trên điện thoại làm lại theo Figma "Expert Set – Mobile"**
- Hôm trước mình tìm sót khung này nên tưởng Figma không có; lẽ ra phải tìm kỹ và làm theo luôn.
- Thanh trên chỉ còn "‹ Shaving Kits"; ảnh chính tràn mép; có thêm ô chọn bộ Foundation / Expert / Master (bấm là sang bộ đó); giá hiện ở nút "Buy now · $289" và đổi theo số lượng.
- In the box và You May Also Like: 2 cột. Lessons, Reviews: đúng cỡ chữ, thứ tự Figma.
- So từng phần với Figma: chiều cao lệch nhiều nhất 2px. Máy tính / tablet giữ nguyên (chỉ bỏ khoảng trống 15px dưới header ở tablet).

**Agent rà nội dung: danh sách đề xuất đang chờ ông chọn** (xem tin nhắn cùng ngày).

## 2026-12-27

**Làm theo câu trả lời 8 câu hỏi**
- Câu 1, 2: giữ nguyên.
- Câu 3: ảnh trang chi tiết co giãn theo % bề ngang, luôn vuông. Tablet (768–1024) giữ 2 cột như máy tính nên ảnh luôn chiếm khoảng nửa màn hình; điện thoại ảnh rộng hết. Đã thử 18 cỡ màn từ 320 đến 2560. Quét thêm 6 trang × 26 cỡ màn (2.111 lượt ảnh): tìm ra ảnh testimonial bị kéo méo ~8% ở tablet, đã sửa, giờ 0 ảnh méo.
- Câu 4: mọi trang trên điện thoại cách mép 20px như Figma (trước đó trang chi tiết, checkout, 404 còn 12px).
- Câu 6: footer đổi thành © 2026.
- Câu 8: mentor trên điện thoại đã khớp Figma (cao 1946px so với 1947px của Figma), không cần sửa.
- Câu 5, 7: chờ ông trả lời sau khi mình giải thích.

## 2026-12-26

**Sửa lỗi bố cục agent tìm ra (tối 26/12, mỗi phần 1 commit)**
- Admin ở tablet / điện thoại: cả trang không còn trượt ngang, chỉ bảng tự cuộn trong khung (có bóng mờ ở mép báo còn cột). Tên sản phẩm ở "Latest orders" không bị cắt nữa.
- Dải "Preview mode" thẳng lề với tiêu đề ở màn 768–1024 và điện thoại.
- Form sửa sản phẩm trên điện thoại: 2 ô "In stock / Sold out" về đúng cao 52px (trước bị bóp còn 26px).
- Lesson trên điện thoại: hàng tab có bóng mờ ở mép phải để biết còn tab khuất.
- Ảnh Course hero (màn lớn) và ảnh lớn ở "Ritual Essentials" (màn 768–1024) không cao quá màn hình nữa; điện thoại giữ như Figma.
- Log in trên laptop màn thấp (1280×720, 1024×768): 2 nút "View as…" nằm trong màn đầu.
- Đã chạy lại: smoke không lỗi, e2e 112/112, api 114/114.

**Sửa theo góp ý lần 2 (tối 26/12, mỗi phần 1 commit)**
- Link chưa có trang (Contact, mạng xã hội, Privacy, Terms, "Contact us" ở FAQ): vẫn có hover, bấm vào không làm gì (trước đây cuộn ngược lên đầu trang).
- Trang chi tiết sản phẩm: màn lớn thì khung ảnh vừa 1 màn hình và dính lại khi cuộn đọc thông tin; màn 1024 trở xuống ảnh vuông đặt giữa, tên sản phẩm hiện ngay màn đầu. Điện thoại giữ như Figma.
- Admin ở tablet / điện thoại: thanh trên cùng có logo, số đơn mới và nút menu 2 gạch; bấm mở menu phủ kín có đủ các mục, View store, Log out.
- Thẻ mentor và ảnh Stats (Home + About) vừa 1 màn hình ở màn từ 768px; điện thoại giữ như Figma. Ô trống trong lưới mentor là bố cục Figma, chưa đổi (đang hỏi ông).
- Câu 4 (nút nhỏ trên điện thoại): giữ nguyên theo ý ông.

- Overview: vạch dọc giữa ô "Free lesson sign-ups" và khối "Best sellers" giờ thẳng hàng ở mọi cỡ màn hình (ô số liệu thứ 4 rộng đúng bằng khối Best sellers).
- Hiệu ứng cuộn: không trượt cả section nữa mà trượt từng item bên trong (nhãn, heading, đoạn văn, nút, thẻ). Trong mỗi section item hiện lần lượt cách nhau 0,09 giây, mỗi item 0,7 giây, kiểu ease-in-out. Đã sửa: thẻ đầu từng trượt cùng lúc với heading; item từng mờ dần đi lúc mở trang.
- Shaving Kits, "Start With A Set": set mới thêm trong admin tự hiện. Hơn 3 set thì máy tính / tablet thành slider (nút ← → cạnh "Compare sets", kéo chuột / vuốt trackpad); điện thoại vẫn xếp dọc như Figma. Ảnh thẻ set thấp lại theo màn hình để cả thẻ nằm gọn trong 1 màn hình. Admin đếm cả set là đúng (admin quản lý mọi sản phẩm).
- Badge số đơn mới cạnh "Orders" bị chớp: do số "2" viết cứng trong HTML (trùng số đơn mẫu của chế độ xem thử), chủ shop thật có 0 đơn mới nên mỗi lần mở trang admin hiện "2" rồi mới ẩn. Đã bỏ số cứng, nhớ số gần nhất trong tab và điền trước khi trang hiện. Lỗi này có từ lúc làm trang admin, mình đã không thử chuyển trang bằng tài khoản chủ shop thật.
- Agent rà UX, đã sửa: nút "View as…" trang Log in bị bẹp 26px ở màn 768–1024; bấm Tab trong bộ lọc điện thoại lọt ra sản phẩm phía sau; logo dính chữ ADMIN ở màn 1024.
- Agent rà UX, chưa sửa (cần ông chọn vì đụng tới thiết kế Figma): ảnh chính trang chi tiết quá to ở màn 1024 (nút mua tụt xuống ~1940px); thanh menu admin ở màn 768–1024 / điện thoại bị cắt mất "View store / Log out"; link "#" ở footer bấm vào thì cuộn lên đầu trang; nút nhỏ trên điện thoại (giỏ hàng 22px, phân trang 21px); thẻ mentor cao bằng màn hình; ảnh stats trang About cao hơn màn hình.

**Làm nốt các giai đoạn (tối 26/12)**
- Giá Straight Razor đã về $119.
- Giỏ hàng: đóng tab mở lại vẫn còn; mở 2 tab thì dùng chung 1 giỏ. Giá trong giỏ tự cập nhật theo database khi mở giỏ / vào checkout; món đã xoá hoặc hết hàng tự bị bỏ và có báo.
- Checkout đặt hàng thật: đơn vào database, server tự tính giá, giảm giá (ORRIN10), phí ship, trừ kho. Sửa giá trong trình duyệt không có tác dụng. Số thẻ không gửi đi đâu. Trang cảm ơn hiện số đơn thật. Đơn hiện ngay trong admin của ông.
- Form học thử lưu tên + email thật (cùng email gửi lại không bị trùng). Overview đếm số đăng ký thật.
- SEO: dán link lên Facebook / Zalo sẽ hiện ảnh + tiêu đề; có robots.txt, sitemap.xml; ảnh dưới trang tải khi cuộn tới.
- Trang 404 có giao diện. README tiếng Anh cho GitHub, file `render.yaml` để đưa lên Render.
- Chưa làm: gửi email thật (cần đăng ký dịch vụ gửi mail), trang Customers / Free lesson emails trong admin, các link Contact / mạng xã hội / Privacy / Terms (chưa có trang).

**Đã chốt:** repo GitHub để **riêng tư** (font Sequel Sans có bản quyền giữ nguyên trong repo). Push sau khi ông check xong.

**Sửa theo góp ý buổi sáng**
- "All 27" ở Shaving Kits và "All (30)" ở admin đều đúng: admin đếm cả 3 bộ kit (Sets), lưới Shaving Kits chỉ có món lẻ (27); 3 bộ kit nằm ở khối riêng phía trên.
- Tự thêm trang khi đầy: đã có từ hôm qua (mỗi trang 9 món, món thứ 28 tự sinh trang 4).
- Đơn hàng: chủ shop giờ chỉ thấy đơn khách đặt thật; chế độ xem thử thấy 23 đơn mẫu. Đơn thật có tên, email, địa chỉ khách nên không hiện cho người xem thử. Hiện chưa có đơn thật vì trang Checkout chưa lưu đơn (Giai đoạn 8), nên Orders / Overview của chủ shop đang trống.
- 2 đơn mẫu #1046, #1048 ông bấm đổi trạng thái lúc test đã trả về như cũ (đơn mẫu giờ chỉ để xem thử).
- "Tháng này" trong Overview tính theo giờ Việt Nam (trước tính theo giờ UTC nên đơn đặt 0–7 giờ sáng ngày 1 bị tính sang tháng trước).
- Agent kiểm tra lại từ nhiều góc (khách, chủ shop, xem thử; 4 cỡ màn hình; nhảy tới mục, back/forward, giảm chuyển động, bàn phím): sửa thêm số đơn / trung bình đơn so với tháng trước bị lệch vì đơn huỷ, Home chưa có hiệu ứng hiện dần, menu điện thoại đè lên trang mới lúc chuyển trang, in trang bị trống phần chưa cuộn tới.
- Chuyển trang mượt + cuộn mượt: đã gộp vào `main`. Các phần trong trang hiện dần khi cuộn tới (mọi trang khách, trừ admin / Log in / Lesson).

**Giai đoạn 11, phần sản phẩm: chủ shop thêm / sửa / xoá thật (đã commit)**
- Đăng nhập bằng tài khoản chủ shop thì nút Save, Delete trong admin lưu thật vào database: thêm món mới (có ảnh), sửa giá, kho, tên..., xoá.
- Xoá thì món bị ẩn khỏi cửa hàng chứ không mất hẳn, để đơn hàng cũ vẫn còn tên món. Trước khi xoá có hỏi lại.
- Ảnh tải lên lưu ngay trong database (tối đa 2 MB, JPG/PNG, ít nhất 800 × 800). Server tự đọc file để chắc đó là ảnh thật, không chỉ tin đuôi file.
- "View as store owner": vẫn bấm được mọi nút. Server kiểm tra đủ mọi luật như chủ shop thật, nhập sai thì báo lỗi đúng ô, nhập đúng thì báo "everything checks out, but changes are not saved". Có 2 lớp chặn ghi, test đã so database trước và sau: không đổi gì.
- Sửa thêm 1 lỗi cũ: chạy qua server thì khung xem trước ảnh vừa chọn không hiện (bị lớp bảo mật chặn). Giờ đã hiện.

**Giai đoạn 11, phần đơn hàng (xong, đã commit)**
- Trang Orders: chủ shop bấm "Mark as shipping / delivered", "Cancel order" là lưu thật. Đổi sai thứ tự (vd đơn đã giao mà huỷ) server không cho.
- Đơn cũ giữ đúng giá lúc mua: ông đổi giá Straight Razor thành $29 làm Overview tụt còn $4,182, giờ về lại $4,812 đúng như Figma.
- Số "Free lesson sign-ups" 148 vẫn là số mẫu, vì form học thử chưa lưu thật.

**Sửa theo góp ý của ông**
- Trang Shaving Kits giờ khớp database: sửa giá, thêm, xoá ở admin là cửa hàng đổi theo (số món, giá, nhãn, hết hàng). Ảnh thẻ vẫn đúng Figma, trừ món ông tự tải ảnh lên. Giá các bộ kit ở Home, Course cũng lấy từ database.
- Ảnh tải lên bị "mất" khi mở bằng Live Server: ảnh vẫn còn trong database, chỉ là trình duyệt chặn hiện vì khác cổng. Đã sửa.
- Nút View store trong admin giờ mở trang Shaving Kits.
- Đăng nhập chủ shop được nhớ 30 ngày. Chữ "Log in" trên nav đổi thành tên tài khoản, bấm vào là vào admin luôn; mở trang Log in khi đã đăng nhập cũng vào thẳng admin.
- Giá lẻ hiện đủ 2 số ($36.50 thay vì $36.5).

**Kiểm tra toàn site lúc ông ngủ (đã commit `cf9760d`)**
Mình và một agent đóng vai khách và chủ shop, tìm được rồi sửa:
- Gợi ý "Popular" trong giỏ hàng luôn hiện $119 → giờ lấy giá thật, món đã xoá hoặc hết hàng thì ẩn.
- Có hơn 27 món thì trang 4 không có nút → giờ tự thêm nút trang.
- Món hết hàng vẫn bấm mua được → nút thành "Sold out", không bấm được.
- Trang bộ kit lỗi trắng khi một món trong bộ bị xoá; link `?item=` sai không báo gì → giờ bỏ món thiếu, link sai thì quay về Shaving Kits.
- Lọc giá bỏ sót giá có số lẻ (vd $49.50) → đã sửa.
- Tên tài khoản dài đè lên nav → cắt bằng dấu "…".
- Bảng sản phẩm admin trên tablet 768px bị chật → cho cuộn ngang.
- Tài khoản chủ shop bị xoá thì phiên đăng nhập cũ mất quyền ngay.

**Việc ông cần check (mai mình hỏi lại)**
- [ ] Sửa giá / thêm / xoá ở admin → Shaving Kits đổi theo.
- [ ] Ảnh tải lên hiện cả khi mở bằng Live Server (5500) lẫn server (3000).
- [ ] Nav hiện tên tài khoản; tắt trình duyệt mở lại vẫn còn đăng nhập.
- [ ] View store mở Shaving Kits.
- [ ] Orders: Mark as shipping → delivered; đơn đã giao không huỷ được.
- [ ] Đặt kho một món = 0 → cửa hàng hiện "Sold out".
- [ ] Bảng admin trên tablet.

**Câu hỏi cho ông**
1. Trả database về dữ liệu gốc? (Straight Razor về $119, xoá 2 món thử "Trọng" và "Trong"). Hiện 4 test e2e + 4 test api báo sai chỉ vì dữ liệu ông sửa tay, code không lỗi.
2. Đổi tên tài khoản chủ shop từ "Store owner" sang tên ông?
3. Duyệt các đề xuất giao diện bên dưới không?
4. Làm Giai đoạn 12 (form học thử lưu thật, thay số 148)?
5. Lưu ý khi lên Render: phải đặt `NODE_ENV=production`.
6. Chưa sửa: bảng lọc trên mobile chưa giữ phím Tab bên trong (focus trap), mức nhỏ.

**Lướt web thấy gì (chưa sửa, chờ ông duyệt)**
- Không có trang nào bị giật bố cục (CLS gần 0).
- Bấm link trong trang (vd "#pricing") thì nhảy cái rụp, chưa cuộn mượt.
- Hiệu ứng hiện dần khi cuộn chỉ có ở Home và About, các trang khác hiện cứng.
- Shaving Kits và trang bộ kit trống khoảng 0,2–0,35 giây lúc chờ dữ liệu. Có thể giữ như cũ hoặc làm khung xám (skeleton).

**Nghiên cứu: chuyển trang mượt (View Transitions)**
- Trình duyệt giờ tự làm hiệu ứng chuyển giữa 2 trang HTML thường, chỉ cần vài dòng CSS (`@view-transition { navigation: auto; }`), không cần JS hay framework. Hợp với site mình.
- Chạy trên Chrome / Edge 126+, Safari 18.2+. Firefox chưa có, khi đó trang tải như bình thường, không lỗi.
- Người bật "giảm chuyển động" trong máy thì tắt hiệu ứng.
- Mình làm bản thử trên nhánh riêng `try/page-transitions`, chưa đụng `main`: trang cũ mờ đi, trang mới hiện lên và trượt nhẹ; thanh nav và menu admin đứng yên; bấm link trong trang thì cuộn mượt. Đã chạy smoke test, không lỗi.
- Cách xem: `git switch try/page-transitions`, mở web bằng Chrome, bấm qua lại các trang. Quay lại: `git switch main`. Thích thì mình gộp vào.
- Nguồn: css-tricks.com/cross-document-view-transitions-part-1, webperfclinic.com/article/cross-document-view-transitions-mpa-2026, motionlab.one/journal/page-transitions-with-the-view-transitions-api, xictron.com/en/blog/view-transitions-api-page-transitions-shop-2026

---

## 2026-12-25

**Giai đoạn 5: dựng server và database (chưa commit)**
- Database Neon ở Singapore đã có đủ dữ liệu như web: 30 sản phẩm, 10 bài học, 23 đơn mẫu, mã ORRIN10. Số liệu khớp trang admin ($4,812).
- Thư mục mới `backend/` (server) và `database/` (cấu trúc bảng + dữ liệu mẫu).
- Server chạy được: mở http://localhost:3000 là thấy web y như Live Server. Địa chỉ http://localhost:3000/api/health báo server và database đều ổn.
- Server có thêm lớp bảo mật chặn mã lạ chèn vào trang. Trang chi tiết sản phẩm có 2 đoạn mã viết thẳng trong HTML bị chặn nhầm, mình đã chuyển sang file JS, giao diện không đổi.
- Trang web **chưa** đọc dữ liệu từ database. Việc đó là Giai đoạn 6.
- Mật khẩu database nằm trong `backend/.env`, không lên Git.

**Giai đoạn 6: web lấy sản phẩm và khoá học từ database (làm phần lớn, chưa commit)**
- Server có 3 đường dữ liệu: danh sách sản phẩm (lọc, sắp xếp, chia trang), chi tiết 1 sản phẩm, khoá học. Gửi sai thì báo lỗi rõ ràng.
- Trang chi tiết sản phẩm, Lesson Player và phần sản phẩm ở trang admin giờ đọc từ database. Mình đã so: dữ liệu giống hệt trước, giao diện giống hệt (0 khác biệt).
- Server hỏng hoặc mất mạng: hiện khung "We couldn't load..." có nút Try again; giỏ hàng, menu vẫn chạy.
- Từ giờ phải bật server (`npm run dev` trong `backend`) thì các trang trên mới có dữ liệu. Live Server vẫn dùng được, miễn server đang chạy.
- Database Neon miễn phí ngủ sau 5 phút không ai dùng, lần mở đầu tiên sau đó chậm 1–3 giây. Trang đã ẩn nội dung trong lúc chờ nên không bị chớp.
- Chưa làm (chờ ông): trang Shaving Kits vẫn là thẻ HTML viết sẵn (Q7); đường dẫn sản phẩm sai vẫn hiện Expert Set; xoá 2 file dữ liệu cũ.

**Bảo mật và rà lại**
- Ông đã đổi mật khẩu database Neon (mật khẩu cũ lộ trong ảnh chụp). File `.env` chưa từng lên Git.
- Đã tạo tài khoản chủ shop, mật khẩu lưu dạng mã hoá.
- Rà kỹ trước khi commit: sửa 1 lỗi (gửi dữ liệu quá lớn trả "lỗi server" thay vì "dữ liệu quá lớn"). Mọi bộ kiểm tra đều qua.

**Giai đoạn 9: đăng nhập chủ shop thật (xong)**
- Trang Log in giờ đăng nhập thật bằng tài khoản chủ shop của ông. Sai email hay sai mật khẩu đều báo cùng một câu, để người lạ không dò được email nào có tài khoản.
- Sai 5 lần trong 5 phút thì bị khoá tạm 5 phút (ông chọn 5 phút).
- "View as store owner": vào admin ở chế độ xem thử, có dải vàng "Preview mode" trên đầu trang, bấm gì cũng không lưu. "View as student": vào khoá học.
- Chưa đăng nhập mà mở trang admin thì bị chuyển về Log in, đăng nhập xong quay lại đúng trang đang mở.
- Log out ở trang admin: đăng xuất thật.
- Chưa làm: nút Save / Delete trong admin vẫn chỉ báo "Preview mode", kể cả khi ông đăng nhập thật. Lưu thật là việc tiếp theo (Giai đoạn 11).

### Việc của ông
- Đăng nhập thử bằng tài khoản của ông ở http://localhost:3000/login.html (nhớ bật server).
- Xoá giá trị `ADMIN_PASSWORD` trong `backend/.env` (tài khoản đã tạo xong).
- Duyệt để làm Giai đoạn 6: web lấy sản phẩm từ database.

## 2026-12-24

### Hôm nay đã làm được gì

**Giai đoạn 3.5: trang Home theo Figma mới (đã commit)**
- Nav và footer mới, đổi trên cả 6 trang. Menu điện thoại phủ kín màn hình, có mũi tên và 2 nút Free lesson / Log in ở đáy.
- Icon giỏ hàng chỉ hiện số khi giỏ có món, giỏ trống thì chỉ có icon như Figma.
- Home máy tính: thay ảnh mới (testimonial, Train the way masters do, curriculum, shop), sửa vài chữ nhỏ theo Figma.
- Home điện thoại làm lại từng section cho khớp Figma. Process thành dạng bấm mở (accordion), dòng đầu mở sẵn. Bảng so sánh vừa màn hình, không phải vuốt ngang nữa.
- Câu The Kit đổi theo Figma như ông chọn.
- Kiểm tra: smoke và e2e đều qua (50 đạt, 0 lỗi), console không lỗi.

- Menu điện thoại mở ra kiểu kéo tấm màn xuống, chạy mượt (ease-in-out 0.6s).

**Giai đoạn 3.5: trang Course theo Figma mới (đã commit)**
- Section 5 bước (Outcomes): cuộn trang thì section đứng yên, 5 bước trượt ngang qua, cuộn hết thì đi tiếp. Bấm 1 bước thì trang tự cuộn tới bước đó. Điện thoại thì là danh sách dọc.
- Thay ảnh hero và 3 ảnh mentor theo Figma. Testimonial và bảng giá giống Home.
- FAQ thành 2 cột, có nút Contact us. Điện thoại làm lại từng section cho khớp Figma.
- Kiểm tra: smoke và e2e đều qua (50 đạt, 0 lỗi), trang Home vẫn đúng.
- Xoá 6 ảnh cũ không còn dùng (ông đã duyệt).
- Câu testimonial của Leo T. đổi theo Figma (ông đã duyệt).

**Giai đoạn 3.5: trang Free lesson theo Figma mới (đã commit)**
- Ảnh video ở máy tính đổi sang ảnh tay cầm dao cạo; điện thoại giữ ảnh thợ cạo râu, đúng như Figma từng màn hình.
- Điện thoại: video lên ngay dưới tiêu đề, form nhỏ gọn lại.
- Lời nhận xét của Leo T.: bỏ 5 ngôi sao, vòng tròn chữ cái nằm trên tên.
- Kiểm tra: smoke và e2e đều qua (50 đạt, 0 lỗi).

**Giai đoạn 3.5: trang About mới (đã commit)**
- Làm mới hoàn toàn `about.html` theo Figma: Hero, Our Story, con số, 3 giá trị, Mentors, CTA.
- 3 ô giá trị rê chuột thì nền tối lại và câu mô tả trôi lên, giống ô ở trang chủ (dùng chung code).
- Mentors dùng lại của trang khoá học nhưng bản nền sáng.
- Link "About us" trên menu và footer giờ đã mở được trang.

**Giai đoạn 3.5: trang Shaving Kits theo Figma (đã commit)**
- Đổi ảnh 3 bộ set và ảnh dao cạo 5/8" cho giống Figma.
- Bộ lọc Category thành các ô chip bấm được, ô đang chọn nền nâu đậm.
- Điện thoại: 2 nút "Filters" và "Most popular" dưới tiêu đề, bấm Filters mới hiện bộ lọc; sản phẩm 2 cột; phần cam kết thành danh sách có icon bên trái.
- Kiểm tra: smoke và e2e đều qua (50 đạt, 0 lỗi).
- Thêm 18 sản phẩm ở trang 2 và 3 theo Figma (tổng 27), bấm từng loại trong bộ lọc là ra đúng món. Mỗi món có trang chi tiết riêng.
- Điện thoại: bấm Filters mở khung lọc phủ kín màn hình, có nút "Show N tools" để xem kết quả.

**Giai đoạn 3.5: trang Log in + Lesson Player (đã commit)**
- Trang Log in mới (`login.html`): form email + mật khẩu, 2 nút vào bản demo. Bản demo chưa có tài khoản thật, bấm Log in chỉ hiện lời nhắn. "View as student" mở trang bài học. "View as store owner" tạm báo "sắp có" (làm cùng back-end).
- Trang Lesson Player mới (`lesson.html`): 10 bài trong 3 chương. Bấm bài nào thì ảnh video đổi sang ảnh của bài đó (10 ảnh ông để trong Figma), tiêu đề và nội dung cũng đổi theo.
- Nút Next lesson, Mark as complete (thanh tiến độ tăng theo), 5 tab, gập / mở từng chương. Điện thoại: danh sách bài nằm cuối trang, chỉ mở chương đang học.
- Chiều cao so Figma: Log in khớp (899 / 783), Lesson Player lệch 1px.
- Kiểm tra: smoke và e2e đều qua (59 đạt, 0 lỗi).

**Bộ lọc Shaving Kits chỉ chọn 1 ô mỗi nhóm (đã commit)**

**Giai đoạn 3.5: 4 trang Admin (chưa commit)**
- Overview: 4 ô số liệu, biểu đồ doanh thu 6 tháng (rê chuột xem số từng tháng), 4 món bán chạy, 4 đơn mới nhất. Số khớp Figma ($4,812, 23 đơn, $209).
- Products: đủ 30 sản phẩm của cửa hàng, lọc theo loại, tìm theo tên, nhãn In stock / Low stock.
- Thêm / sửa sản phẩm: điền sẵn khi sửa, bấm Save thì kiểm tra đủ luật (giá, kho, trùng tên, ảnh...) rồi báo "Preview mode" vì bản demo không lưu thật.
- Orders: 23 đơn mẫu, lọc theo trạng thái, bấm đơn nào thì chi tiết hiện bên phải.
- Trang Log in: nút "View as store owner" giờ mở trang admin.
- Customers và Free lesson emails: bấm thì báo "Coming soon". Điện thoại: co giãn cơ bản (Figma không vẽ).
- Kiểm tra: smoke và e2e đều qua (84 đạt, 0 lỗi).

**Rà lại toàn bộ trước khi nối database**
- Chạy 20 địa chỉ trang ở 6 bề rộng (1440 → 320): không lỗi JS, không link chết, không file 404, không trùng id, ảnh nào cũng có alt.
- Sửa 2 lỗi: tab trình duyệt của trang thêm sản phẩm ghi "Edit product" (giờ là "New product"); thanh tab Lesson Player tràn ngang ở bề rộng tablet 768px (giờ cuộn ngang được).

### Việc của ông
- Xem 4 trang admin (vào Log in → "View as store owner").
- Xem số lượng kho của 18 món mới (mình tự đặt) và tên / địa chỉ khách trong đơn mẫu.
- Đọc lại chữ của 9 bài học (trừ bài 05) và 18 món mới.
- Khi sẵn sàng thì bắt đầu phần back-end (nối database).

---

## 2026-12-23

### Hôm nay đã làm được gì

**Chuẩn bị (Giai đoạn 0)**
- Dời dự án ra khỏi OneDrive sang `C:\Dev\orrin`. Có bản sao lưu zip ở `C:\Dev\orrin-backup-2026-12-23.zip`.
- Cài Node.js v26.15.1.
- Tạo kho Git trên nhánh `main`, kèm `.gitignore`, `.editorconfig`, `.gitattributes`.
- Commit đứng tên email ẩn danh của GitHub (noreply), nên email thật không lộ ra khi đẩy code lên.
- GitHub đã bật "Keep my email addresses private" và "Block command line pushes that expose my email".
- **Chưa đẩy lên GitHub.** Việc này để làm sau cùng.

**Giai đoạn 1: sắp lại thư mục**
- Code giao diện nằm trong `frontend/`. Ảnh nằm trong `frontend/assets/images/`, font nằm trong `frontend/assets/fonts/`.
- Live Server mở thư mục `/frontend`.
- Xoá các file không dùng, đã được ông duyệt trước.

**Giai đoạn 2: tách CSS**
- Tách `style.css` thành 35 file nhỏ theo nhóm: `base`, `layout`, `components`, `pages`.
- Mỗi trang chỉ nạp file nó cần. Trước đây trang nào cũng nạp cả 134 KB.
- Đưa các màu viết cứng vào `tokens.css`.
- Sau khi tách thì xoá `style.css`.

**Giai đoạn 3: tách JS**
- Tách `script.js` (1.620 dòng) và `products.js` thành 25 file trong `frontend/assets/js/`. Mỗi trang chỉ cần một dòng nạp `main.js`.
- Mỗi chức năng là một file riêng, gồm giỏ hàng, checkout, lọc sản phẩm, gallery, menu, v.v.
- Không còn biến toàn cục.
- Dữ liệu chỉ đi qua `services/`, nên lúc nối back-end chỉ cần sửa chỗ đó.
- Sau khi tách thì xoá `script.js` và `products.js`.

**Đổi thụt lề**
- Toàn bộ code giao diện chuyển từ thụt 4 dấu cách sang 2 dấu cách.
- Lần đổi này chỉ thay dấu cách, không đụng ký tự nào khác.

**Bộ công cụ kiểm tra** (thư mục `tools/`, cách dùng xem [tools/README.md](tools/README.md))
- `smoke.mjs`: mở mọi trang để bắt lỗi console, ảnh hỏng và file 404.
- `e2e.mjs`: chạy 50 bước bấm thử như người dùng thật, gồm giỏ hàng, checkout, mã giảm giá, lọc, gallery, menu, form.
- `style-snapshot.mjs` và `style-compare.mjs`: lưu style đã tính của mọi phần tử ở 11 bề rộng màn hình rồi so hai lần lưu. Dùng để chứng minh giao diện không đổi.

**Kết quả kiểm tra sau mỗi giai đoạn**
- Giao diện: 0 thuộc tính khác so với bản gốc.
- Chức năng: 50/50 bước đạt.
- Không lỗi console, không có file 404.

**Đã chốt với ông**
- Thứ tự làm: dọn cấu trúc (xong) → giao diện Figma mới → HTML/SEO → back-end → đẩy GitHub sau cùng.
- Chữ trên web làm đúng như Figma. Riêng 2 câu "khóa học bán riêng" (Home "The Kit" và lời khen của Leo T.) giữ nguyên chờ ông bàn với bạn.
- Mở web là vào Home, khách đi đâu tuỳ ý, mua hàng không cần đăng nhập.
- Chế độ xem admin ("View as store owner"):
  - Bấm được mọi thứ như admin thật.
  - Khi lưu hoặc xoá, server vẫn kiểm tra dữ liệu đầy đủ rồi mới từ chối, báo "Preview mode, changes are not saved".
  - Mục đích là cho nhà tuyển dụng thấy logic bên trong, không chỉ giao diện.
- Nút "Exit preview": mới ghi tạm, gần cuối dự án xem lại.

### Lịch sử commit hôm nay (cũ → mới)
1. `chore: initial snapshot`: bản gốc trước khi sửa.
2. Vài commit `docs:` cho kế hoạch.
3. `refactor: move front-end into frontend/ and tidy asset paths`: Giai đoạn 1.
4. `refactor(css): split stylesheet into base/layout/components/pages`: Giai đoạn 2.
5. `chore: remove unused style.css`
6. `chore(tools): add smoke check and computed-style snapshot tools`
7. `test: add functional end-to-end checks`
8. `refactor(js): convert script.js into ES modules`: Giai đoạn 3.
9. `style: switch indentation from 4 to 2 spaces`

### Việc ông cần làm
- [ ] Khởi động lại VS Code. Sau đó terminal mới tìm thấy lệnh `node` và Live Server mới mở đúng thư mục `/frontend`.
- [ ] Bấm Go Live và thử: thêm vào giỏ, đổi số lượng, checkout, lọc sản phẩm, gallery, menu trên điện thoại.

### Tiếp theo là làm gì

**Bước kế tiếp: Giai đoạn 3.5, làm giao diện theo Figma mới** (chờ ông đồng ý)
- Nav mới: Course, Shaving Kits, About us, Free lesson, Log in, giỏ hàng.
- Thêm 3 trang mới:
  - About;
  - Log in, có 2 nút "View as student" và "View as store owner" (chưa chạy thật);
  - Order confirmed.
- Chỉnh các trang cũ cho khớp Figma.
- Làm từng trang một, xong trang nào dừng cho ông duyệt trang đó.

**Sau đó**
- Giai đoạn 4: HTML sạch, thẻ SEO (Open Graph), ảnh tải chậm (lazy), đồng bộ nav/footer giữa các trang.
- Giai đoạn 5–8: back-end (Node.js + Express + PostgreSQL), API sản phẩm, giỏ hàng, lưu đơn hàng vào database.
- Giai đoạn 9: đăng nhập admin và chế độ xem thử.
- Giai đoạn 10: Lesson Player (giao diện demo).
- Giai đoạn 11: trang quản lý sản phẩm cho admin.
- Giai đoạn cuối: README, đưa lên mạng (Render + Neon, miễn phí), đẩy lên GitHub.

### Câu hỏi còn chờ ông trả lời
- **Trước Giai đoạn 4:**
  - Q6: cách đồng bộ nav/footer giữa các trang.
  - Q11: các link `href="#"` chưa có trang thì ẩn đi hay trỏ về một trang "Coming soon".
- **2 câu "khóa học bán riêng":** sửa hay giữ nguyên, chờ ông bàn với bạn.
- **Trước khi đẩy lên GitHub:** thư mục `fonts/` đang chứa Sequel Sans, font có bản quyền. Cần quyết định bỏ font này ra khỏi repo hay thay font khác.
- **Trước phần back-end:**
  - Q4: khách có được đặt hàng mà không cần đăng nhập không.
  - Q5: khóa học bán kèm kit hay bán riêng.
  - Q7: thẻ sản phẩm ở trang Shaving Kits tạo bằng JS hay giữ HTML tĩnh.
  - Q12: gửi email.
  - Q14: nơi để video.
  - Q15: ngôn ngữ của README.
