/* ==========================================================
   DỮ LIỆU KHOÁ HỌC (trang lesson.html): 3 chương, 10 bài.
   Chỉ module đọc qua services/api.js (getCourse), không import thẳng file này.
   Bài 05 lấy chữ đúng Figma; các bài khác là chữ mẫu, chờ duyệt.
   ========================================================== */

export const COURSE = {
  title: "The Orrin Course",
  // Bài đã học xong lúc mở trang (bản demo, không lưu)
  completed: [1, 2, 3, 4],
  // Bài mở mặc định khi không có ?lesson= trên đường dẫn
  current: 5,
  modules: [
    { name: "Module 1 · Foundations", lessons: [1, 2, 3, 4] },
    { name: "Module 2 · The Shave", lessons: [5, 6, 7] },
    { name: "Module 3 · Care & Ritual", lessons: [8, 9, 10] },
  ],
  lessons: {
    1: {
      title: "Understanding straight razors",
      heading: "Understanding Straight Razors",
      minutes: 18,
      img: "assets/images/lessons/lesson-01.jpg",
      text: "What a straight razor is made of, why the edge behaves the way it does and how a single blade can last a lifetime.",
      takeaways: ["Know the parts: blade, spine, tang and scales", "A fine edge needs care, not force", "One good razor outlasts a drawer of cartridges"],
      tools: ["Straight razor"],
    },
    2: {
      title: "Choosing your first razor",
      heading: "Choosing Your First Razor",
      minutes: 21,
      img: "assets/images/lessons/lesson-02.jpg",
      text: "Blade width, point shape and grind explained, so you can pick a first razor that is easy to learn on.",
      takeaways: ["A 5/8\" blade is the easiest size to learn on", "A round point is more forgiving than a square one", "Buy shave-ready so you start with a true edge"],
      tools: ["5/8\" razor", "Round point blade"],
    },
    3: {
      title: "Honing a straight razor",
      heading: "Honing a Straight Razor",
      minutes: 22,
      img: "assets/images/lessons/lesson-03.jpg",
      text: "When a razor needs the stone, how to set the angle with the spine and the stroke that brings a dull edge back.",
      takeaways: ["Let the spine set the angle for you", "Light, even strokes beat pressure", "Most razors need the stone only a few times a year"],
      tools: ["Whetstone", "Water"],
    },
    4: {
      title: "Stropping a straight razor",
      heading: "Stropping a Straight Razor",
      minutes: 18,
      img: "assets/images/lessons/lesson-04.jpg",
      text: "The quick routine before every shave: keeping the strop taut, flipping on the spine and finding a steady rhythm.",
      takeaways: ["Keep the strop taut and flat", "Always flip the blade on its spine", "Thirty light passes are enough"],
      tools: ["Leather strop", "Straight razor"],
    },
    5: {
      title: "Prep: soap, lather & hot towel",
      heading: "Prep: Soap, Lather & Hot Towel",
      minutes: 24,
      img: "assets/images/lessons/lesson-05.jpg",
      text: "How to prepare your skin and beard before every shave: the hot towel, building a protective lather and the order of each step.",
      takeaways: ["Warm, damp skin makes every pass smoother", "Build lather in the bowl, not on your face", "Two minutes of prep saves most irritation"],
      tools: ["Badger brush", "Shaving soap", "Hot towel"],
    },
    6: {
      title: "The shave: angles & stretches",
      heading: "The Shave: Angles & Stretches",
      minutes: 31,
      img: "assets/images/lessons/lesson-06.jpg",
      text: "Your first full pass: holding the razor at about 30 degrees, stretching the skin and moving with the grain.",
      takeaways: ["Keep the blade at roughly 30 degrees", "Stretch the skin with your free hand", "Short strokes give more control"],
      tools: ["Straight razor", "Shaving soap"],
    },
    7: {
      title: "Against the grain & touch-ups",
      heading: "Against the Grain & Touch-ups",
      minutes: 27,
      img: "assets/images/lessons/lesson-07.jpg",
      text: "When you are ready for a closer shave: the second pass across and against the grain, then the small touch-ups.",
      takeaways: ["Only go against the grain after two clean passes", "Re-lather before every new pass", "Touch up with the tip of the blade"],
      tools: ["Straight razor", "Badger brush"],
    },
    8: {
      title: "Skincare after shaving",
      heading: "Skincare After Shaving",
      minutes: 20,
      img: "assets/images/lessons/lesson-08.jpg",
      text: "What to do in the minutes after the shave: a cold rinse, an alum block for small nicks and a balm that calms the skin.",
      takeaways: ["Finish with cold water to close the skin", "Alum stops small nicks in seconds", "Choose a balm without alcohol"],
      tools: ["Alum block", "Aftershave balm"],
    },
    9: {
      title: "Equipment care & storage",
      heading: "Equipment Care & Storage",
      minutes: 25,
      img: "assets/images/lessons/lesson-09.jpg",
      text: "Keeping blade, brush and strop in shape for years: drying, oiling and storing each tool the right way.",
      takeaways: ["Dry the blade fully before closing it", "A drop of oil keeps rust away", "Hang the brush bristles down"],
      tools: ["Razor oil", "Brush stand"],
    },
    10: {
      title: "Building your daily ritual",
      heading: "Building Your Daily Ritual",
      minutes: 24,
      img: "assets/images/lessons/lesson-10.jpg",
      text: "Putting every step together into a shave you can do in fifteen calm minutes, and keep enjoying every morning.",
      takeaways: ["Lay out every tool before you start", "Keep the same order every day", "Speed comes on its own with practice"],
      tools: ["Full kit"],
    },
  },
};
