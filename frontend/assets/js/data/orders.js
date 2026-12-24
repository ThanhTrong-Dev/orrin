/* ==========================================================
   ĐƠN HÀNG MẪU cho trang admin (bản demo). Chỉ đọc qua services/api.js.
   Giai đoạn back-end sẽ thay bằng đơn thật trong database.

   23 đơn tháng 12/2026, chọn món sao cho số trên trang Overview khớp Figma:
   doanh thu $4,812 (bộ kit $3,179 + món lẻ $1,633), best sellers
   Expert Set 9 · 5/8" Razor 7 · Badger Brush 6 · Shaving Soap 14.
   Doanh thu = tiền hàng, không tính phí ship và đơn đã huỷ.

   items  : [tên sản phẩm (slug trong products.js), số lượng]
   status : new | shipping | delivered | cancelled
   ========================================================= */

export const ORDERS = [
  { id: 1048, date: "2026-12-17T15:20", status: "new", name: "Marcus Hale", email: "marcus@example.com", address: "12 Elm Road, Austin, TX 78701", items: [["expert-set", 1]] },
  { id: 1047, date: "2026-12-17T09:42", status: "new", name: "Sofia Lindqvist", email: "sofia@example.com", address: "48 Birch Street, Portland, OR 97205", items: [["straight-razor", 1], ["badger-brush", 1]] },
  { id: 1046, date: "2026-12-15T18:05", status: "shipping", name: "James Okoro", email: "james@example.com", address: "7 Harbor Lane, Boston, MA 02110", items: [["master-set", 1]] },
  { id: 1045, date: "2026-12-14T11:30", status: "delivered", name: "Elena Petrova", email: "elena@example.com", address: "301 Pine Avenue, Denver, CO 80202", items: [["coticule-whetstone", 1], ["tension-strop", 1], ["razor-oil", 1]] },
  { id: 1044, date: "2026-12-12T16:48", status: "delivered", name: "Tom Becker", email: "tom@example.com", address: "55 Oak Court, Chicago, IL 60601", items: [["expert-set", 1]] },
  { id: 1043, date: "2026-12-11T10:12", status: "delivered", name: "Aiko Tanaka", email: "aiko@example.com", address: "9 Cedar Way, Seattle, WA 98101", items: [["foundation-set", 1]] },
  { id: 1042, date: "2026-12-09T14:26", status: "delivered", name: "Daniel Kerr", email: "daniel@example.com", address: "120 Maple Drive, Columbus, OH 43215", items: [["straight-razor", 1], ["badger-brush", 1], ["shaving-soap", 2]] },
  { id: 1041, date: "2026-12-08T08:55", status: "cancelled", name: "Nina Costa", email: "nina@example.com", address: "4 River Street, Miami, FL 33130", items: [["bismarck-razor", 1]] },
  { id: 1040, date: "2026-12-07T19:10", status: "shipping", name: "Lucas Moreau", email: "lucas@example.com", address: "88 Grove Street, Atlanta, GA 30303", items: [["expert-set", 1]] },
  { id: 1039, date: "2026-12-07T12:34", status: "shipping", name: "Priya Shah", email: "priya@example.com", address: "16 Lake View, Minneapolis, MN 55401", items: [["straight-razor", 1], ["badger-brush", 1], ["shaving-soap", 1]] },
  { id: 1038, date: "2026-12-06T17:02", status: "delivered", name: "Oliver Grant", email: "oliver@example.com", address: "230 Hill Road, Nashville, TN 37201", items: [["expert-set", 1]] },
  { id: 1037, date: "2026-12-06T09:18", status: "delivered", name: "Mia Fischer", email: "mia@example.com", address: "71 Park Place, Phoenix, AZ 85004", items: [["shaving-soap", 3]] },
  { id: 1036, date: "2026-12-05T20:41", status: "delivered", name: "Noah Williams", email: "noah@example.com", address: "5 Bay Street, San Diego, CA 92101", items: [["expert-set", 1]] },
  { id: 1035, date: "2026-12-05T13:07", status: "delivered", name: "Chloe Martin", email: "chloe@example.com", address: "39 Market Street, Philadelphia, PA 19106", items: [["straight-razor", 1], ["shaving-soap", 2]] },
  { id: 1034, date: "2026-12-04T15:55", status: "delivered", name: "Ethan Brooks", email: "ethan@example.com", address: "142 Union Avenue, Dallas, TX 75201", items: [["expert-set", 1]] },
  { id: 1033, date: "2026-12-04T10:23", status: "delivered", name: "Hana Kim", email: "hana@example.com", address: "27 Garden Lane, San Jose, CA 95113", items: [["badger-brush", 1], ["shaving-soap", 2], ["aftershave-balm", 1]] },
  { id: 1032, date: "2026-12-03T18:37", status: "delivered", name: "Leo Turner", email: "leo@example.com", address: "64 Mill Road, Raleigh, NC 27601", items: [["expert-set", 1]] },
  { id: 1031, date: "2026-12-03T11:14", status: "delivered", name: "Grace Liu", email: "grace@example.com", address: "18 Spring Street, Salt Lake City, UT 84101", items: [["straight-razor", 1], ["badger-brush", 1]] },
  { id: 1030, date: "2026-12-02T16:50", status: "delivered", name: "Samuel Reyes", email: "samuel@example.com", address: "95 Canal Street, New Orleans, LA 70112", items: [["shaving-soap", 3], ["leather-balm", 1]] },
  { id: 1029, date: "2026-12-02T09:31", status: "delivered", name: "Isla Murphy", email: "isla@example.com", address: "3 Forest Hill, Pittsburgh, PA 15222", items: [["expert-set", 1]] },
  { id: 1028, date: "2026-12-01T19:46", status: "delivered", name: "Victor Hughes", email: "victor@example.com", address: "210 Sunset Boulevard, Los Angeles, CA 90028", items: [["straight-razor", 1], ["shaving-soap", 1]] },
  { id: 1027, date: "2026-12-01T14:03", status: "delivered", name: "Ava Jensen", email: "ava@example.com", address: "46 North Street, Kansas City, MO 64105", items: [["expert-set", 1]] },
  { id: 1026, date: "2026-12-01T08:27", status: "delivered", name: "Ryan Cole", email: "ryan@example.com", address: "77 Stone Avenue, Detroit, MI 48226", items: [["straight-razor", 1], ["badger-brush", 1]] },
];

/* Số các tháng trước (chưa có đơn chi tiết): biểu đồ "Revenue by month"
   và dòng "vs November" trên các ô số liệu. Tháng 12 tính từ ORDERS ở trên. */
export const HISTORY = {
  months: [
    { label: "Jul", name: "July 2026", kits: 1250, tools: 850 },
    { label: "Aug", name: "August 2026", kits: 1200, tools: 1500 },
    { label: "Sep", name: "September 2026", kits: 1890, tools: 1160 },
    { label: "Oct", name: "October 2026", kits: 2000, tools: 1500 },
    { label: "Nov", name: "November 2026", kits: 2778, tools: 1480 },
  ],
  november: { revenue: 4258, orders: 19, signups: 117 },
  // Lượt đăng ký học thử tháng 12 (trang Free lesson emails chưa làm)
  signups: 148,
};
