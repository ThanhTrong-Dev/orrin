/* =========================================================
   DANH SÁCH SẢN PHẨM — services/api.js đọc từ đây.
   Địa chỉ trang: kit-detail.html?item=<tên bên trái>, vd ?item=razor-oil
   (không có ?item thì hiện Expert Set).

   Giai đoạn 6 sẽ chuyển 30 sản phẩm này vào database.
   Đổi tên / giá ở đây thì nhớ đổi cả thẻ bên shaving-kits.html.

   img, alt   : ảnh chính + mô tả ảnh
   more       : (bộ kit) lấy thêm ảnh của các món này cho gallery
   colors     : có chọn màu dây strop
   included   : mục "What's included" (món lẻ không có)
   box        : phần "In the box": [món lấy ảnh, tên, mô tả]
   lessons    : các bài học hiện ở phần "Lessons That Use This Kit"
   reviews    : true = hiện số sao + phần Reviews
   stock      : số lượng còn trong kho (trang admin; ≤ 5 = sắp hết)
   ========================================================= */
export const PRODUCTS = {
  /* --- Bộ kit --- */
  "foundation-set": {
    name: "Foundation Set", price: 199, note: "Course + 2 tools", category: "sets", stock: 11,
    img: "assets/images/shop/razor-large.png", alt: "Straight razor with a dark wooden handle",
    more: ["straight-razor", "coticule-whetstone"],
    text: "Everything a beginner needs to start — plus lifetime access to the full 10-part Orrin course, so you learn to use every piece properly.",
    included: [
      "Lifetime access to the 10-part online course + eBook",
      "5/8\" straight razor, carbon steel",
      "Coticule whetstone, 8000 grit",
    ],
    materials: "Carbon steel blade with a full hollow grind and an 8000 grit Belgian coticule.",
    lessons: ["03", "06"],
  },
  "expert-set": {
    name: "Expert Set", price: 289, note: "Course + 6 tools", category: "sets", stock: 16, pill: "Most popular",
    img: "assets/images/shop/master-set-large.png", alt: "Expert Set: razor, strop, brush, whetstones, soap and balm laid out together",
    more: ["straight-razor", "leather-strop", "badger-brush"],
    colors: true,
    text: "The complete toolkit for daily shaving — plus lifetime access to the full 10-part Orrin course, so you learn to use every piece properly.",
    included: [
      "Lifetime access to the 10-part online course + eBook",
      "5/8\" straight razor, carbon steel",
      "Coticule whetstone, 8000 grit",
      "Badger brush + leather strop",
      "Shaving soap & aftershave balm",
    ],
    materials: "Carbon steel blade with a full hollow grind, 8000 grit Belgian coticule, pure badger hair and full-grain leather.",
    box: [
      ["straight-razor", "5/8\" Straight Razor", "Carbon steel, full hollow grind. Your everyday blade."],
      ["coticule-whetstone", "Coticule Whetstone", "8000 grit Belgian stone that keeps the edge keen."],
      ["leather-strop", "Brush & Leather Strop", "Pure badger for rich lather, leather for a polished edge."],
      ["shaving-soap", "Soap & Balm", "Sandalwood soap before, unscented balm after."],
    ],
    lessons: ["03", "04", "06"],
    reviews: true,
  },
  "master-set": {
    name: "Master Set", price: 379, note: "Course + 9 tools", category: "sets", stock: 7,
    img: "assets/images/shop/master-set-small.jpg", alt: "Master Set: razor, case, strop, brush, razor oil and care products",
    more: ["bismarck-razor", "tension-strop", "razor-oil"],
    colors: true,
    text: "For those who want every detail perfected — plus lifetime access to the full 10-part Orrin course, so you learn to use every piece properly.",
    included: [
      "Lifetime access to the 10-part online course + eBook",
      "5/8\" straight razor + 6/8\" Bismarck razor",
      "Coticule whetstone, 8000 grit",
      "Badger brush, leather strop + tension strop",
      "Shaving soap, aftershave balm & razor oil",
    ],
    materials: "Two carbon steel blades, 8000 grit Belgian coticule, pure badger hair and full-grain leather.",
    box: [
      ["bismarck-razor", "Two Straight Razors", "A 5/8\" for every day, a wider 6/8\" Bismarck when you want more blade."],
      ["coticule-whetstone", "Coticule Whetstone", "8000 grit Belgian stone that keeps the edge keen."],
      ["tension-strop", "Brush & Two Strops", "Pure badger for rich lather, leather and tension strops for a polished edge."],
      ["razor-oil", "Soap, Balm & Oil", "Soap before, balm after, oil to keep the blades from rusting."],
    ],
    lessons: ["03", "04", "06"],
  },

  /* --- Món lẻ --- */
  "straight-razor": {
    name: "5/8\" Straight Razor", price: 119, note: "Carbon steel", category: "razors", stock: 24, pill: "Best seller",
    img: "assets/images/shop/razor-small.jpg", alt: "Open straight razor with a tortoiseshell handle",
    text: "Your everyday blade. The 5/8\" width is easy to steer around the jaw and chin, which makes it a good first straight razor.",
    materials: "Carbon steel, 5/8\" wide, full hollow grind. Wipe it dry after every shave.",
  },
  "bismarck-razor": {
    name: "6/8\" Bismarck Razor", price: 169, note: "Carbon steel", category: "razors", stock: 12,
    img: "assets/images/products/bismarck-razor.jpg", alt: "Wide straight razor with a walnut handle and brass pins",
    text: "A wider blade with a little more weight behind it, for shavers who already feel at home with a straight razor.",
    materials: "Carbon steel, 6/8\" wide. Wipe it dry after every shave.",
  },
  "badger-brush": {
    name: "Badger Brush", price: 59, note: "Best badger hair", category: "brushes", stock: 31,
    img: "assets/images/shop/brushes.jpg", alt: "Four badger brushes with wooden handles",
    text: "Soft badger hair that holds plenty of warm water and works your soap into a rich lather.",
    materials: "Best badger hair with a wooden handle. Sold as one brush. Rinse it and let it air-dry after use.",
  },
  "leather-strop": {
    name: "Leather Strop", price: 45, note: "Black · Brown", category: "strops", stock: 18,
    img: "assets/images/products/leather-strop.jpg", alt: "Black leather strop with a brass clip",
    colors: true,
    text: "A few laps before every shave polish and align the edge, so the razor glides instead of tugging.",
    materials: "Full-grain leather with a brass clip for hanging. Choose black or brown.",
  },
  "tension-strop": {
    name: "Tension Strop", price: 65, note: "Brown", category: "strops", stock: 9, pill: "New",
    img: "assets/images/products/tension-strop.jpg", alt: "Brown paddle strop with a wooden handle",
    text: "A strop with its own handle, so you can keep the edge polished without a hook on the wall.",
    materials: "Brown leather with a wooden handle.",
  },
  "coticule-whetstone": {
    name: "Coticule Whetstone", price: 79, note: "8000 grit", category: "stones", stock: 3,
    img: "assets/images/products/coticule-whetstone.jpg", alt: "Two-layer whetstone",
    text: "The Belgian stone that brings a tired edge back and keeps it keen between shaves.",
    materials: "Belgian coticule, 8000 grit.",
  },
  "shaving-soap": {
    name: "Shaving Soap", price: 18, note: "Sandalwood", category: "care", stock: 56,
    img: "assets/images/products/shaving-soap.jpg", alt: "Shaving soap in a black bowl",
    text: "A sandalwood soap that lathers thick under the brush and helps the blade glide.",
    materials: "Sandalwood scent. Use it with a damp brush and warm water.",
  },
  "aftershave-balm": {
    name: "Aftershave Balm", price: 22, note: "Unscented", category: "care", stock: 40,
    img: "assets/images/products/aftershave-balm.jpg", alt: "Amber jar of aftershave balm",
    text: "An unscented balm to finish the shave and leave the skin feeling calm.",
    materials: "Unscented. Smooth a small amount over clean skin after shaving.",
  },
  "razor-oil": {
    name: "Razor Oil", price: 12, note: "30 ml", category: "care", stock: 47,
    img: "assets/images/products/razor-oil.jpg", alt: "Amber dropper bottle of razor oil",
    text: "A drop on a dry blade helps protect carbon steel from rust between shaves.",
    materials: "30 ml bottle with a dropper.",
  },

  /* --- Món lẻ trang 2 + 3 (Figma 4340-2227, 4340-2491) --- */
  "square-point-razor": {
    name: "Square Point Razor", price: 149, note: "Olive wood", category: "razors", stock: 8,
    img: "assets/images/products/square-point-razor.jpg", alt: "Straight razor with a square point and an olive wood handle",
    text: "A square point gives you a precise corner for edging sideburns and the line under the nose.",
    materials: "Carbon steel blade with an olive wood handle. Wipe it dry after every shave.",
  },
  "safety-razor": {
    name: "Safety Razor", price: 69, note: "Brushed brass", category: "razors", stock: 22,
    img: "assets/images/products/safety-razor.jpg", alt: "Brass safety razor with a knurled handle",
    text: "A double-edge safety razor for the days you want a quick, close shave without stropping.",
    materials: "Brushed brass with a knurled grip. Takes any standard double-edge blade.",
  },
  "ebony-brush": {
    name: "Ebony Brush", price: 65, note: "Silvertip badger", category: "brushes", stock: 6,
    img: "assets/images/products/ebony-brush.jpg", alt: "Silvertip badger brush with a black handle",
    text: "Silvertip badger is the softest grade of hair. It holds lots of water and feels gentle on the face.",
    materials: "Silvertip badger hair with a black resin handle. Rinse it and let it air-dry after use.",
  },
  "chrome-brush": {
    name: "Chrome Brush", price: 49, note: "Synthetic fibre", category: "brushes", stock: 27,
    img: "assets/images/products/chrome-brush.jpg", alt: "Shaving brush with white synthetic fibres and a chrome handle",
    text: "Synthetic fibres dry fast and build lather quickly, a good choice if you shave every day or travel.",
    materials: "Synthetic fibre with a chrome-plated handle. Rinse and let it air-dry.",
  },
  "wide-strop": {
    name: "Wide Strop", price: 75, note: "Black", category: "strops", stock: 10,
    img: "assets/images/products/wide-strop.jpg", alt: "Wide black leather strop with metal rings",
    text: "A wider strop gives the whole blade room to move, so each lap is steady and even.",
    materials: "Black full-grain leather, 3\" wide, with metal rings for hanging.",
  },
  "canvas-strop": {
    name: "Canvas Strop", price: 39, note: "Natural cotton", category: "strops", stock: 19,
    img: "assets/images/products/canvas-strop.jpg", alt: "Natural cotton canvas strop with leather ends and a brass clip",
    text: "Use the canvas before the leather. It cleans the edge and gets it ready for a final polish.",
    materials: "Natural cotton canvas with leather ends and a brass clip.",
  },
  "combination-stone": {
    name: "Combination Stone", price: 59, note: "3000 / 8000 grit", category: "stones", stock: 14,
    img: "assets/images/products/combination-stone.jpg", alt: "Two-sided whetstone with a smaller stone on top",
    text: "Two grits in one stone. The 3000 side sets the edge and the 8000 side refines it.",
    materials: "3000 / 8000 grit combination stone. Soak it in water before use.",
  },
  "alum-block": {
    name: "Alum Block", price: 14, note: "100 g", category: "stones", stock: 60,
    img: "assets/images/products/alum-block.jpg", alt: "White alum block",
    text: "Glide the wet block over the skin after shaving. It soothes the skin and helps small nicks close.",
    materials: "Natural alum, 100 g. Rinse and let it dry after use.",
  },
  "leather-balm": {
    name: "Leather Balm", price: 16, note: "50 ml", category: "care", stock: 35,
    img: "assets/images/products/leather-balm.jpg", alt: "White jar of leather balm",
    text: "A thin coat now and then keeps your strop soft and stops the leather from cracking.",
    materials: "50 ml jar. Rub a small amount into the leather and let it soak in overnight.",
  },
  "horn-razor": {
    name: "7/8\" Horn Razor", price: 199, note: "Carbon steel", category: "razors", stock: 4,
    img: "assets/images/products/horn-razor.jpg", alt: "Straight razor with a wide blade and a horn handle",
    text: "A wide 7/8\" blade with real weight to it, for experienced shavers who like a heavy razor.",
    materials: "Carbon steel, 7/8\" wide, with a horn handle. Wipe it dry after every shave.",
  },
  "shavette-razor": {
    name: "Shavette Razor", price: 35, note: "Matte black", category: "razors", stock: 30,
    img: "assets/images/products/shavette-razor.jpg", alt: "Matte black shavette razor",
    text: "Feels like a straight razor but uses replaceable blades, so you never need to hone it.",
    materials: "Matte black handle. Takes half double-edge blades.",
  },
  "travel-brush": {
    name: "Travel Brush", price: 45, note: "With steel tube", category: "brushes", stock: 12,
    img: "assets/images/products/travel-brush.jpg", alt: "Shaving brush next to its steel travel tube",
    text: "A compact brush that screws into its own steel tube, so it travels dry and in shape.",
    materials: "Synthetic fibre with a steel handle and travel tube.",
  },
  "beard-brush-comb": {
    name: "Beard Brush & Comb", price: 29, note: "Two in one", category: "brushes", stock: 25,
    img: "assets/images/products/beard-brush-comb.jpg", alt: "Beard brush with a comb on the other side",
    text: "Brush on one side, comb on the other. Keeps your beard tidy between shaves.",
    materials: "Boar bristle and a fine-tooth comb in one handle.",
  },
  "bench-strop": {
    name: "Bench Strop", price: 55, note: "Walnut · Brown", category: "strops", stock: 5,
    img: "assets/images/products/bench-strop.jpg", alt: "Brown leather bench strop on a walnut base",
    text: "A strop on a solid base that sits on the table, so you can polish the edge without a hook.",
    materials: "Brown leather on a walnut base.",
  },
  "black-finishing-stone": {
    name: "Black Finishing Stone", price: 95, note: "12000 grit", category: "stones", stock: 2,
    img: "assets/images/products/black-finishing-stone.jpg", alt: "Black finishing stone in a wooden base",
    text: "A very fine stone for the last step of honing. It leaves the edge smooth and keen.",
    materials: "12000 grit stone in a wooden base.",
  },
  "slurry-stones": {
    name: "Slurry Stones", price: 25, note: "Set of 2", category: "stones", stock: 15,
    img: "assets/images/products/slurry-stones.jpg", alt: "Two small slurry stones",
    text: "Rub one on your whetstone to make a fine paste that speeds up honing.",
    materials: "Set of 2 slurry stones. Rinse after use.",
  },
  "lather-bowl": {
    name: "Lather Bowl", price: 42, note: "White ceramic", category: "care", stock: 20,
    img: "assets/images/products/lather-bowl.jpg", alt: "White ceramic lather bowl with a handle",
    text: "A ridged bowl that helps you whip soap into a thick, warm lather.",
    materials: "White ceramic with a handle. Warm it with hot water before use.",
  },
  "shaving-cream": {
    name: "Shaving Cream", price: 20, note: "100 ml", category: "care", stock: 45,
    img: "assets/images/products/shaving-cream.jpg", alt: "Silver tube of shaving cream",
    text: "A rich cream that lathers quickly with a brush. Good for travel or busy mornings.",
    materials: "100 ml tube. Use a small amount with a damp brush.",
  },
};
