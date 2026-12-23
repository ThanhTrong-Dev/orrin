/* =========================================================
   DANH SÁCH SẢN PHẨM — services/api.js đọc từ đây.
   Địa chỉ trang: kit-detail.html?item=<tên bên trái>, vd ?item=razor-oil
   (không có ?item thì hiện Expert Set).

   Giai đoạn 6 sẽ chuyển 12 sản phẩm này vào database.
   Đổi tên / giá ở đây thì nhớ đổi cả thẻ bên shaving-kits.html.

   img, alt   : ảnh chính + mô tả ảnh
   more       : (bộ kit) lấy thêm ảnh của các món này cho gallery
   colors     : có chọn màu dây strop
   included   : mục "What's included" (món lẻ không có)
   box        : phần "In the box": [món lấy ảnh, tên, mô tả]
   lessons    : các bài học hiện ở phần "Lessons That Use This Kit"
   reviews    : true = hiện số sao + phần Reviews
   ========================================================= */
export const PRODUCTS = {
    /* --- Bộ kit --- */
    "foundation-set": {
        name: "Foundation Set", price: 199, note: "Course + 2 tools", category: "sets",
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
        name: "Expert Set", price: 289, note: "Course + 6 tools", category: "sets", pill: "Most popular",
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
        name: "Master Set", price: 379, note: "Course + 9 tools", category: "sets",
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
        name: "5/8\" Straight Razor", price: 119, note: "Carbon steel", category: "razors", pill: "Best seller",
        img: "assets/images/shop/razor-small.jpg", alt: "Open straight razor with a tortoiseshell handle",
        text: "Your everyday blade. The 5/8\" width is easy to steer around the jaw and chin, which makes it a good first straight razor.",
        materials: "Carbon steel, 5/8\" wide, full hollow grind. Wipe it dry after every shave.",
    },
    "bismarck-razor": {
        name: "6/8\" Bismarck Razor", price: 169, note: "Carbon steel", category: "razors",
        img: "assets/images/products/bismarck-razor.jpg", alt: "Straight razor with a dark wooden handle",
        text: "A wider blade with a little more weight behind it, for shavers who already feel at home with a straight razor.",
        materials: "Carbon steel, 6/8\" wide. Wipe it dry after every shave.",
    },
    "badger-brush": {
        name: "Badger Brush", price: 59, note: "Best badger hair", category: "brushes",
        img: "assets/images/shop/brushes.jpg", alt: "Four badger brushes with wooden handles",
        text: "Soft badger hair that holds plenty of warm water and works your soap into a rich lather.",
        materials: "Best badger hair with a wooden handle. Sold as one brush. Rinse it and let it air-dry after use.",
    },
    "leather-strop": {
        name: "Leather Strop", price: 45, note: "Black · Brown", category: "strops",
        img: "assets/images/products/leather-strop.jpg", alt: "Black leather strop with a brass clip",
        colors: true,
        text: "A few laps before every shave polish and align the edge, so the razor glides instead of tugging.",
        materials: "Full-grain leather with a brass clip for hanging. Choose black or brown.",
    },
    "tension-strop": {
        name: "Tension Strop", price: 65, note: "Brown", category: "strops", pill: "New",
        img: "assets/images/products/tension-strop.jpg", alt: "Brown paddle strop with a wooden handle",
        text: "A strop with its own handle, so you can keep the edge polished without a hook on the wall.",
        materials: "Brown leather with a wooden handle.",
    },
    "coticule-whetstone": {
        name: "Coticule Whetstone", price: 79, note: "8000 grit", category: "stones",
        img: "assets/images/products/coticule-whetstone.jpg", alt: "Two-layer whetstone",
        text: "The Belgian stone that brings a tired edge back and keeps it keen between shaves.",
        materials: "Belgian coticule, 8000 grit.",
    },
    "shaving-soap": {
        name: "Shaving Soap", price: 18, note: "Sandalwood", category: "care",
        img: "assets/images/products/shaving-soap.jpg", alt: "Shaving soap in a black bowl",
        text: "A sandalwood soap that lathers thick under the brush and helps the blade glide.",
        materials: "Sandalwood scent. Use it with a damp brush and warm water.",
    },
    "aftershave-balm": {
        name: "Aftershave Balm", price: 22, note: "Unscented", category: "care",
        img: "assets/images/products/aftershave-balm.jpg", alt: "Amber jar of aftershave balm",
        text: "An unscented balm to finish the shave and leave the skin feeling calm.",
        materials: "Unscented. Smooth a small amount over clean skin after shaving.",
    },
    "razor-oil": {
        name: "Razor Oil", price: 12, note: "30 ml", category: "care",
        img: "assets/images/products/razor-oil.jpg", alt: "Amber dropper bottle of razor oil",
        text: "A drop on a dry blade helps protect carbon steel from rust between shaves.",
        materials: "30 ml bottle with a dropper.",
    },
};
