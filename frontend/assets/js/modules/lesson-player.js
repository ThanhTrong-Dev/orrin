/* ==========================================================
   LESSON PLAYER (lesson.html)
   - Bấm 1 bài ở cột trái: đổi ảnh video, tiêu đề, số bài, thời lượng,
     nội dung tab Overview / Tools used; đường dẫn đổi thành ?lesson=N
   - "Next lesson": sang bài kế tiếp. "Mark as complete": bật / tắt đã học
     (bản demo: chỉ giữ trong trang, tải lại là mất)
   - Tab: bấm hoặc dùng phím ← → để chuyển
   - Chương: bấm tiêu đề để gập / mở. Điện thoại chỉ mở sẵn chương đang học
   - Play / Upload: báo lời nhắn vì bản demo không có video thật
   ========================================================== */
import { getCourse } from "../services/api.js";
import { el } from "../utils/dom.js";

const pad = (n) => String(n).padStart(2, "0");

export async function initLessonPlayer() {
  const root = document.querySelector("[data-lesson-player]");
  if (!root) return;

  const course = await getCourse();
  const total = Object.keys(course.lessons).length;
  const done = new Set(course.completed);
  const q = (sel) => root.querySelector(sel);
  const qa = (sel) => document.querySelectorAll(sel);

  const rows = root.querySelectorAll(".lp-lesson");
  const img = q("[data-lesson-img]");
  const meta = q("[data-lesson-meta]");
  const heading = q("[data-lesson-heading]");
  const text = q("[data-lesson-text]");
  const takeaways = q("[data-lesson-takeaways]");
  const time = q("[data-lesson-time]");
  const note = q("[data-lesson-note]");
  const nextBtn = q("[data-lesson-next]");
  const doneBtn = q("[data-lesson-complete]");

  // Bài đang mở: lấy từ ?lesson=N, không hợp lệ thì dùng bài mặc định
  const fromUrl = Number(new URLSearchParams(location.search).get("lesson"));
  let current = course.lessons[fromUrl] ? fromUrl : course.current;

  // Lời nhắn trên video, tự tắt sau 4 giây
  let noteTimer;
  const say = (box, message, restore) => {
    clearTimeout(noteTimer);
    box.textContent = message;
    noteTimer = setTimeout(() => { box.textContent = restore ?? ""; }, 4000);
  };

  // Tiến độ khoá học: thanh trên cùng + chữ "4 of 10"
  function renderProgress() {
    const pct = Math.round((done.size / total) * 100);
    qa("[data-progress-done]").forEach((node) => { node.textContent = done.size; });
    qa("[data-progress-pct]").forEach((node) => { node.textContent = pct; });
    document.querySelector("[data-progress-bar]")?.style.setProperty("--pct", `${pct}%`);
    rows.forEach((row) => row.classList.toggle("is-done", done.has(Number(row.dataset.lesson))));
    const isDone = done.has(current);
    doneBtn.setAttribute("aria-pressed", String(isDone));
    doneBtn.textContent = isDone ? "Completed ✓" : "Mark as complete";
  }

  // Thời gian đã xem: bài mặc định giống Figma (06:12), bài khác bắt đầu từ 00:00
  function renderTime(lesson, seconds) {
    const length = lesson.minutes * 60;
    const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
    time.textContent = `${mmss(seconds)} / ${mmss(length)}`;
    qa("[data-lesson-played]").forEach((bar) => {
      bar.style.setProperty("--played", `${(seconds / length) * 100}%`);
    });
  }

  function show(n, { scroll = false, initial = false } = {}) {
    const lesson = course.lessons[n];
    current = n;

    img.src = lesson.img;
    meta.textContent = `Lesson ${pad(n)} of ${total}  ·  ${lesson.minutes} min`;
    heading.textContent = lesson.heading;
    text.textContent = lesson.text;
    takeaways.replaceChildren(...lesson.takeaways.map((t) => el("li", { class: "lp-takeaways__item" }, t)));
    qa("[data-lesson-tools]").forEach((list) => {
      list.replaceChildren(...lesson.tools.map((t) => el("li", { class: "lp-chip" }, t)));
    });
    renderTime(lesson, n === course.current ? 372 : 0);
    note.textContent = "";

    rows.forEach((row) => {
      if (Number(row.dataset.lesson) === n) row.setAttribute("aria-current", "step");
      else row.removeAttribute("aria-current");
    });
    // Mở chương chứa bài đang học (nếu đang gập)
    const module = root.querySelector(`.lp-lesson[data-lesson="${n}"]`).closest(".lp-module");
    setModule(module, true);

    nextBtn.disabled = n >= total;
    renderProgress();
    document.title = `${lesson.heading} – The Orrin Course`;
    if (!initial) history.replaceState(null, "", `?lesson=${n}`);
    if (scroll) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Chương gập / mở
  function setModule(module, open) {
    module.classList.toggle("is-open", open);
    module.querySelector(".lp-module__btn").setAttribute("aria-expanded", String(open));
  }

  root.querySelectorAll(".lp-module__btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const module = btn.closest(".lp-module");
      setModule(module, !module.classList.contains("is-open"));
    });
  });

  // Điện thoại: chỉ mở chương đang học (Figma mobile)
  if (matchMedia("(max-width: 767px)").matches) {
    root.querySelectorAll(".lp-module").forEach((module) => setModule(module, false));
  }

  rows.forEach((row) => {
    row.addEventListener("click", () => {
      show(Number(row.dataset.lesson), { scroll: matchMedia("(max-width: 767px)").matches });
    });
  });

  nextBtn.addEventListener("click", () => {
    if (current < total) show(current + 1, { scroll: true });
  });

  doneBtn.addEventListener("click", () => {
    if (done.has(current)) done.delete(current);
    else done.add(current);
    renderProgress();
  });

  q("[data-lesson-play]").addEventListener("click", () => {
    say(note, "Demo store: lesson videos are not included.");
  });

  const upload = q("[data-lesson-upload]");
  const uploadNote = q("[data-lesson-upload-note]");
  const uploadText = uploadNote.textContent;
  upload.addEventListener("click", () => {
    say(uploadNote, "Uploads are turned off in this demo.", uploadText);
  });

  initTabs(root);
  show(current, { initial: true });
  document.documentElement.classList.remove("page-loading"); // điền xong → hiện trang
}

// Tab có bàn phím: ← → chuyển tab, Home / End về đầu / cuối
function initTabs(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')];

  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      select(tabs[(keys[event.key] + tabs.length) % tabs.length], true);
    });
  });
}
