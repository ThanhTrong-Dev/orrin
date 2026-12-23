/* =========================================================
   HIỆU ỨNG: CHỮ SÁNG DẦN KHI CUỘN
   Áp dụng cho mọi phần tử có thuộc tính data-reveal
   ========================================================= */

const revealBlocks = document.querySelectorAll("[data-reveal]");

// 1. Tách đoạn văn thành từng chữ, mỗi chữ bọc trong <span class="word">
revealBlocks.forEach((block) => {
    const words = block.textContent.trim().split(/\s+/);

    block.textContent = ""; // xoá chữ cũ

    words.forEach((word, index) => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = word;
        block.append(span);

        // thêm dấu cách giữa các chữ (trừ chữ cuối)
        if (index < words.length - 1) block.append(" ");
    });

    block.classList.add("is-split");
});

// 2. Tính xem đoạn văn đã được cuộn qua bao nhiêu phần trăm,
//    rồi thắp sáng số chữ tương ứng
function updateReveal() {
    const screenHeight = window.innerHeight;

    revealBlocks.forEach((block) => {
        const box = block.getBoundingClientRect();

        // Bắt đầu sáng khi đỉnh đoạn văn chạm 85% chiều cao màn hình,
        // sáng hết khi đáy đoạn văn lên tới 50% màn hình
        const start = screenHeight * 0.85;
        const end = screenHeight * 0.5;
        const distance = start - end + box.height;

        let progress = (start - box.top) / distance;
        progress = Math.min(Math.max(progress, 0), 1); // giữ trong khoảng 0 → 1

        const words = block.querySelectorAll(".word");
        const litCount = Math.round(progress * words.length);

        words.forEach((word, index) => {
            word.classList.toggle("is-lit", index < litCount);
        });
    });
}

// 3. Người dùng bật "giảm chuyển động" trong máy → thắp sáng hết, không chạy hiệu ứng
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduceMotion) {
    document.querySelectorAll("[data-reveal] .word").forEach((word) => {
        word.classList.add("is-lit");
    });
} else {
    // Chỉ tính lại tối đa 1 lần mỗi khung hình cho mượt
    let ticking = false;

    function onScroll() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            updateReveal();
            ticking = false;
        });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateReveal(); // chạy 1 lần lúc tải trang
}


/* =========================================================
   PROCESS: video chỉ chạy khi rê chuột / chọn vào dòng
   (không chạy cả 4 video cùng lúc → nhẹ máy, đỡ tốn mạng)
   ========================================================= */

// Máy cảm ứng: đánh dấu <html class="is-touch"> để CSS bỏ hiệu ứng rê chuột
// (rê chuột trên điện thoại hay "dính", làm dòng bên cạnh mở nhầm)
document.addEventListener("touchstart", () => document.documentElement.classList.add("is-touch"), { once: true, passive: true });

const processItems = document.querySelectorAll(".process-item");
processItems.forEach((item) => {
    // Chạm 1 dòng → mở dòng đó, đóng dòng khác; chạm lại → đóng
    item.addEventListener("click", () => {
        if (!document.documentElement.classList.contains("is-touch")) return;
        const open = !item.classList.contains("is-open");
        processItems.forEach((other) => {
            other.classList.toggle("is-open", other === item && open);
            other.querySelector("video")?.[other === item && open ? "play" : "pause"]()?.catch(() => {});
        });
    });

    const video = item.querySelector("video");
    if (!video) return;

    const play = () => {
        if (reduceMotion) return; // người dùng tắt chuyển động → chỉ hiện ảnh tĩnh
        video.play().catch(() => {}); // chưa có file video → bỏ qua, vẫn hiện ảnh poster
    };
    const pause = () => video.pause();

    item.addEventListener("mouseenter", play);
    item.addEventListener("mouseleave", pause);
    item.addEventListener("focus", play);
    item.addEventListener("blur", pause);
});


/* =========================================================
   SLIDESHOW VÒNG LẶP (Testimonial)
   Ý tưởng: nhân bản 3 card thành 3 bộ  [1 2 3][1 2 3][1 2 3]
   Luôn đứng ở bộ giữa. Khi trượt ra bộ bên cạnh, chờ trượt xong
   rồi "nhảy" ngầm về card giống hệt ở bộ giữa → người xem không nhận ra.
   ========================================================= */

const carousel = document.querySelector("[data-carousel]");
if (carousel) setupCarousel(carousel);

function setupCarousel(carousel) {
    const track = carousel.querySelector("[data-carousel-track]");
    const section = carousel.closest("section");
    const prevBtn = section.querySelector("[data-carousel-prev]");
    const nextBtn = section.querySelector("[data-carousel-next]");

    const originals = Array.from(track.children);
    const total = originals.length; // = 3

    // 1. Tạo bản sao: 1 bộ đặt trước, 1 bộ đặt sau
    const makeClone = (card) => {
        const clone = card.cloneNode(true);
        clone.setAttribute("aria-hidden", "true"); // trình đọc màn hình bỏ qua bản sao
        clone.inert = true;
        return clone;
    };
    track.prepend(...originals.map(makeClone));
    track.append(...originals.map(makeClone));

    // 2. Vị trí hiện tại: card số 1 của bộ giữa (vị trí thứ 3, đếm từ 0)
    let index = total;
    let isMoving = false;

    let currentX = 0; // vị trí hiện tại của băng chuyền (px), dùng cho kéo thả

    // 3. Trượt băng chuyền sao cho card thứ "i" nằm giữa màn hình
    function moveTo(i, animate) {
        const card = track.children[0];
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const step = card.offsetWidth + gap; // 1 bước = 1 card + khoảng cách
        const offset = (carousel.clientWidth - card.offsetWidth) / 2 - i * step;

        track.classList.toggle("is-animating", animate);
        track.style.transform = `translateX(${offset}px)`;
        currentX = offset;

        if (!animate) void track.offsetWidth; // ép trình duyệt áp dụng ngay, không trượt
    }

    // 4. Nếu đã trượt ra bộ trước/sau → nhảy ngầm về card tương ứng ở bộ giữa
    function jumpBackToMiddle() {
        if (index >= total * 2) index -= total;
        if (index < total) index += total;
        moveTo(index, false);
    }

    // 5. Bấm nút: đi 1 bước (dir = 1 là tới, -1 là lui)
    function go(dir) {
        if (isMoving) return; // đang trượt thì bỏ qua cú bấm
        index += dir;

        if (reduceMotion) {
            jumpBackToMiddle(); // không chạy hiệu ứng, chuyển thẳng
            return;
        }

        isMoving = true;
        moveTo(index, true);

        // Dự phòng: lỡ trình duyệt không báo "trượt xong" thì sau 0.8s tự kết thúc
        clearTimeout(fallbackTimer);
        fallbackTimer = setTimeout(onSlideEnd, 800);
    }

    // 6. Trượt xong → kiểm tra có cần nhảy về bộ giữa không
    let fallbackTimer;

    function onSlideEnd() {
        if (!isMoving) return;
        isMoving = false;
        clearTimeout(fallbackTimer);
        jumpBackToMiddle();
    }

    track.addEventListener("transitionend", (event) => {
        if (event.target === track) onSlideEnd();
    });

    nextBtn.addEventListener("click", () => go(1));
    prevBtn.addEventListener("click", () => go(-1));

    // 7. KÉO THẢ: nắm card kéo qua trái/phải (chuột, ngón tay, bút đều dùng chung)
    let isDragging = false;
    let startX = 0;     // vị trí con trỏ lúc bắt đầu nắm
    let startTime = 0;  // thời điểm bắt đầu nắm (để tính tốc độ vuốt)
    let baseX = 0;      // vị trí băng chuyền lúc bắt đầu nắm
    let dragDistance = 0;

    track.addEventListener("pointerdown", (event) => {
        if (isMoving) return;               // đang trượt thì chưa cho nắm
        if (event.button !== 0) return;     // chỉ nhận chuột trái

        isDragging = true;
        startX = event.clientX;
        startTime = performance.now();
        baseX = currentX;
        dragDistance = 0;

        track.classList.remove("is-animating"); // băng chuyền bám sát con trỏ, không trễ
        track.classList.add("is-dragging");
        try {
            track.setPointerCapture(event.pointerId); // kéo ra ngoài card vẫn nhận được
        } catch (error) {
            // một số trình duyệt cũ không hỗ trợ → bỏ qua, vẫn kéo được
        }
    });

    track.addEventListener("pointermove", (event) => {
        if (!isDragging) return;
        dragDistance = event.clientX - startX;
        track.style.transform = `translateX(${baseX + dragDistance}px)`;
    });

    function endDrag() {
        if (!isDragging) return;
        isDragging = false;
        track.classList.remove("is-dragging");

        const cardWidth = track.children[0].offsetWidth;
        const elapsed = performance.now() - startTime;
        const speed = Math.abs(dragDistance) / elapsed; // px mỗi mili-giây

        // Chuyển card nếu: kéo quá 1/5 card, HOẶC vuốt nhanh (dù kéo ngắn)
        const farEnough = Math.abs(dragDistance) > cardWidth * 0.2;
        const fastFlick = speed > 0.5 && Math.abs(dragDistance) > 30;

        if (farEnough || fastFlick) {
            go(dragDistance < 0 ? 1 : -1); // kéo sang trái = card tiếp theo
        } else if (dragDistance !== 0) {
            go(0); // kéo chưa đủ → trượt về chỗ cũ
        }
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    // Chặn trình duyệt "kéo ảnh" ra ngoài (hành vi mặc định của <img>)
    track.addEventListener("dragstart", (event) => event.preventDefault());

    // Đổi kích thước cửa sổ → canh giữa lại
    window.addEventListener("resize", () => {
        if (isMoving) onSlideEnd(); // đang trượt dở thì kết thúc luôn
        moveTo(index, false);
    });

    // Bắt đầu
    carousel.classList.add("is-ready");
    moveTo(index, false);
}

/* ==========================================================
   4. MENU TRÊN TABLET / ĐIỆN THOẠI (nút 2 gạch)
   Bấm nút → thêm class "is-open" cho header → CSS hiện menu phủ kín.
   Đóng khi: bấm lại nút, bấm 1 link trong menu, nhấn phím Esc,
   hoặc khi màn hình nới rộng về desktop.
   ========================================================== */
const nav = document.querySelector(".nav");
const navToggle = document.querySelector(".nav__toggle");

if (nav && navToggle) {
    // Khoá (inert) mọi thứ ngoài header để phím Tab không chạy ra trang phía sau
    function lockOutside(lock) {
        for (let el = nav; el && el !== document.body; el = el.parentElement) {
            [...el.parentElement.children].forEach((sibling) => {
                if (sibling !== el && sibling.tagName !== "SCRIPT") sibling.inert = lock;
            });
        }
    }

    function setMenu(open) {
        lockOutside(open);
        nav.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-open", open); // khoá cuộn trang
        navToggle.setAttribute("aria-expanded", String(open));
        navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    navToggle.addEventListener("click", () => {
        setMenu(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll(".nav__link").forEach((link) => {
        link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
            setMenu(false);
            navToggle.focus();
        }
    });

    // Xoay ngang / kéo rộng cửa sổ lên desktop thì tự đóng menu
    window.matchMedia("(min-width: 1025px)").addEventListener("change", (e) => {
        if (e.matches) setMenu(false);
    });
}


/* ==========================================================
   4b. NAV DÍNH (giống hiệu ứng "scroll animation" của Framer)
   - Đầu trang: nav nằm yên, cuộn đi cùng trang như bình thường.
   - Nav đã ra khỏi khung hình → chuyển sang "dính" nhưng nấp sẵn phía trên.
   - Lăn lên → nav trượt xuống; lăn xuống → trượt lên giấu đi.
   - Về tận đầu trang → nav trở lại nằm yên như ban đầu.
   ========================================================== */
if (nav) {
    let lastY = Math.max(window.scrollY, 0);
    let ticking = false;

    const isSticky = () => nav.classList.contains("is-sticky");
    const isHidden = () => nav.classList.contains("is-hidden");

    // Đổi class mà không chạy hiệu ứng trượt (dùng khi nav đang khuất, người xem không thấy)
    function switchInstantly(change) {
        nav.classList.add("no-anim");
        change();
        void nav.offsetHeight; // ép trình duyệt vẽ xong trước khi bật lại hiệu ứng
        nav.classList.remove("no-anim");
    }

    // Trả nav dính về nav gốc (nằm yên trong trang). Ở đầu trang 2 vị trí trùng nhau nên
    // không thấy nhảy; nền nâu thì mờ dần nhờ transition trong CSS.
    // Nếu nav còn đang trượt xuống dở thì đợi trượt xong mới đổi, tránh bị giật.
    let unstickTimer = null;
    function unstickWhenSettled() {
        clearTimeout(unstickTimer);
        const sliding = getComputedStyle(nav).transform !== "none";
        unstickTimer = setTimeout(() => {
            if (window.scrollY <= 0 && !isHidden()) nav.classList.remove("is-sticky");
        }, sliding ? 460 : 0); // 460ms ≈ thời gian trượt 0.45s trong CSS
    }

    function updateNav() {
        ticking = false;
        const y = Math.max(window.scrollY, 0); // iPhone kéo quá đầu trang → y âm, coi như 0
        const delta = y - lastY;
        const navH = nav.offsetHeight;

        if (Math.abs(delta) < 4 && y > 0) return; // bỏ qua rung nhỏ để nav không nhấp nháy
        lastY = y;

        if (nav.classList.contains("is-open")) return; // menu điện thoại đang mở → giữ nguyên

        if (!isSticky()) {
            // Nav đang nằm yên trong trang: đợi nó cuộn khuất hẳn rồi mới "dính" (nấp sẵn phía trên)
            if (y > navH) {
                switchInstantly(() => nav.classList.add("is-sticky", "is-hidden"));
            }
            return;
        }

        if (y <= 0) {
            // Về tận đầu trang: hiện nav (nếu đang nấp) rồi trả về nav gốc
            nav.classList.remove("is-hidden");
            unstickWhenSettled();
        } else if (delta > 0) {
            nav.classList.add("is-hidden");    // đang lăn xuống → trượt lên giấu đi
        } else {
            nav.classList.remove("is-hidden"); // vừa lăn lên → trượt xuống
        }
    }

    // Gom các lần cuộn vào 1 khung hình để đỡ nặng máy
    window.addEventListener("scroll", () => {
        if (!ticking) {
            requestAnimationFrame(updateNav);
            ticking = true;
        }
    }, { passive: true });

    // Bấm Tab tới link trong nav khi nav đang nấp → hiện ra cho thấy
    nav.addEventListener("focusin", () => nav.classList.remove("is-hidden"));

    updateNav();
}


/* ==========================================================
   5. TRANG KHOÁ HỌC — OUTCOMES: dòng thời gian 5 bước
   - Tự chạy: vạch sáng bò từ chấm này sang chấm kế, CHẠM chấm thì
     bước đó mới sáng, dừng 1 chút rồi chạy tiếp.
   - Tới bước 05: vạch chạy tiếp ra khỏi mép phải màn hình, mờ đi,
     cả khung trượt lùi về đầu để thấy bước 01, rồi chạy lại từ đầu.
   - Bấm 1 bước / kéo thả: vạch chạy tới bước đó, nhanh lúc đầu, chậm dần
     ở ~20% cuối; quãng càng dài chạy càng lâu.
   ========================================================== */
const timeline = document.querySelector("[data-timeline]");

if (timeline) {
    const track = timeline.querySelector("[data-timeline-track]");
    const steps = [...track.children];
    const LAST = steps.length - 1;

    const SPEED = 0.192;   // tốc độ vạch khi tự chạy: px mỗi mili-giây (480px ≈ 2.5 giây)
    const HOLD = 1200;     // dừng ở mỗi bước (ms)
    const RESUME = HOLD;   // sau khi bấm / kéo: chờ bằng lúc tự chạy (1.2 giây) rồi chạy tiếp
    const FADE = 400;      // vạch mờ đi khi chạy ra khỏi màn hình (ms) — khớp CSS
    const SLIDE_BACK = 900; // khung trượt lùi về bước 01 (ms) — khớp CSS

    // Nhanh lúc đầu, chậm dần về cuối (~80% quãng đường trong 1/3 thời gian)
    const easeOut = (t) => 1 - Math.pow(1 - t, 4);
    const EASE_CSS = "cubic-bezier(0.25, 1, 0.5, 1)"; // cùng kiểu, cho băng trượt

    let active = 0;      // bước đang sáng
    let progress = 0;    // độ dài vạch sáng (px)
    let shift = 0;       // băng đang trượt sang trái bao nhiêu (px)
    let waitUntil = 0;   // thời điểm được phép tự chạy tiếp
    let anim = null;     // chuyển động khi bấm / kéo: { from, to, start, dur, target }
    let restartTimers = [];
    let inView = false;
    let dragging = false;
    let last = performance.now();

    // Mép phải chấm vuông (11px) của bước i, tính từ đầu băng
    const dotX = (i) => steps[i].offsetLeft + 11;
    // offsetWidth: chiều dài thật của băng (không tính phần vạch sáng tràn ra ngoài)
    const maxShift = () => Math.max(0, track.offsetWidth - timeline.clientWidth);
    const clamp = (v) => Math.min(Math.max(v, 0), maxShift());

    // Trượt băng; dur = thời gian (ms) khi bấm, bỏ trống = tốc độ mặc định trong CSS
    function setShift(value, dur) {
        shift = clamp(value);
        track.style.transitionDuration = dur ? dur + "ms" : "";
        track.style.transitionTimingFunction = dur ? EASE_CSS : "";
        track.style.setProperty("--shift", shift + "px");
    }

    // Làm sáng bước i (chỉ đổi màu, không trượt băng)
    function highlight(i) {
        active = i;
        steps.forEach((step, n) => {
            step.classList.toggle("is-active", n === i);
            const btn = step.querySelector("button");
            if (n === i) btn.setAttribute("aria-current", "step");
            else btn.removeAttribute("aria-current");
        });
    }

    // Bước cuối cùng mà vạch đã chạm tới
    function stepAt(p) {
        let found = 0;
        steps.forEach((step, n) => {
            if (dotX(n) <= p + 0.5) found = n;
        });
        return found;
    }

    // Vạch đã ra khỏi màn hình → mờ đi → khung lùi về 01 → vạch hiện lại
    function restart(now) {
        track.classList.add("line-out");
        waitUntil = now + FADE + SLIDE_BACK + HOLD;

        restartTimers = [
            setTimeout(() => {
                progress = dotX(0); // đặt lại vạch lúc nó đang ẩn
                highlight(0);
                setShift(0);        // khung trượt lùi về đầu
            }, FADE),
            setTimeout(() => track.classList.remove("line-out"), FADE + SLIDE_BACK),
        ];
    }

    // Huỷ màn "quay về đầu" nếu người dùng bấm / kéo giữa chừng
    function cancelRestart() {
        restartTimers.forEach(clearTimeout);
        restartTimers = [];
        track.classList.remove("line-out");
    }

    // Bấm / kéo: vạch + băng cùng chạy tới bước i
    function animateTo(i) {
        cancelRestart();
        const from = Math.min(progress, dotX(LAST)); // vạch đang tràn ra ngoài thì tính từ chấm 05
        const to = dotX(i);
        const dur = Math.min(1800, 500 + Math.abs(to - from) * 0.4); // quãng dài → lâu hơn
        anim = { from, to, start: performance.now(), dur, target: i };
        setShift(steps[i].offsetLeft, dur);
    }

    // Vòng lặp vẽ ~60 lần/giây
    function loop(now) {
        const dt = Math.min(now - last, 50); // tab bị ẩn lâu cũng không nhảy cóc
        last = now;

        if (anim) {
            // Đang chạy tới bước được bấm: các bước đi ngang qua cũng sáng lần lượt
            const t = Math.min((now - anim.start) / anim.dur, 1);
            progress = anim.from + (anim.to - anim.from) * easeOut(t);
            const passed = stepAt(progress);
            if (passed !== active) highlight(passed);

            if (t === 1) {
                highlight(anim.target);
                anim = null;
                waitUntil = now + RESUME;
            }
        } else if (inView && !dragging && !reduceMotion && now >= waitUntil) {
            if (active === LAST) {
                // Bước 05: vạch chạy tiếp tới hết băng (= mép phải màn hình)
                const end = track.offsetWidth;
                progress = Math.min(progress + SPEED * dt, end);
                if (progress === end) restart(now);
            } else {
                const target = dotX(active + 1);
                progress = Math.min(progress + SPEED * dt, target);
                if (progress === target) {
                    highlight(active + 1);              // vạch chạm chấm → bước mới sáng
                    setShift(steps[active].offsetLeft); // rồi băng trượt bước đó về đầu
                    waitUntil = now + HOLD;
                }
            }
        }

        track.style.setProperty("--progress", progress + "px");
        requestAnimationFrame(loop);
    }

    /* --- Kéo (drag) --- */
    let downX = 0;
    let startShift = 0;
    let pointerDown = false;
    let moved = false;

    timeline.addEventListener("pointerdown", (e) => {
        pointerDown = true;
        moved = false;
        downX = e.clientX;
        startShift = shift;
    });

    timeline.addEventListener("pointermove", (e) => {
        if (!pointerDown) return;
        const dx = e.clientX - downX;

        // Lệch > 6px mới tính là kéo (nhỏ hơn thì vẫn là bấm)
        if (!moved && Math.abs(dx) > 6) {
            moved = true;
            dragging = true;
            anim = null; // dừng chuyển động đang chạy, vạch đứng yên tại chỗ
            cancelRestart();
            timeline.setPointerCapture(e.pointerId);
            track.classList.add("is-dragging"); // băng bám theo tay, không trễ
        }
        if (moved) setShift(startShift - dx);
    });

    function endDrag(e) {
        if (!pointerDown) return;
        pointerDown = false;
        if (!moved) return;

        dragging = false;
        track.classList.remove("is-dragging");

        // Bước có mép trái gần vị trí băng nhất; kéo mạnh tay (> 60px) thì ít nhất sang bước kế
        const dx = e.clientX - downX;
        let nearest = 0;
        steps.forEach((step, i) => {
            if (Math.abs(clamp(step.offsetLeft) - shift) < Math.abs(clamp(steps[nearest].offsetLeft) - shift)) nearest = i;
        });
        if (dx < -60) nearest = Math.max(nearest, Math.min(active + 1, LAST));
        if (dx > 60) nearest = Math.min(nearest, Math.max(active - 1, 0));

        animateTo(nearest);
    }

    timeline.addEventListener("pointerup", endDrag);
    timeline.addEventListener("pointercancel", endDrag);

    // Vừa kéo xong thì nhả chuột không được tính là "bấm"
    timeline.addEventListener("click", (e) => {
        if (moved) {
            e.preventDefault();
            e.stopPropagation();
            moved = false;
        }
    }, true);

    timeline.addEventListener("dragstart", (e) => e.preventDefault());

    /* --- Bấm 1 bước --- */
    steps.forEach((step, i) => {
        step.querySelector("button").addEventListener("click", () => animateTo(i));
    });

    // Chỉ tự chạy khi section đang hiện trên màn hình
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
    }, { threshold: 0.3 }).observe(timeline);

    // Đổi cỡ màn hình: đặt lại vị trí cho khớp
    window.addEventListener("resize", () => {
        anim = null;
        track.classList.add("no-anim");
        setShift(steps[active].offsetLeft);
        progress = Math.max(progress, dotX(active));
        void track.offsetWidth;
        track.classList.remove("no-anim");
    });

    // Bắt đầu từ bước 01
    highlight(0);
    setShift(0);
    progress = dotX(0);
    waitUntil = performance.now() + HOLD;
    requestAnimationFrame(loop);
}


/* ==========================================================
   6. TRANG KHOÁ HỌC — LESSONS: bấm 1 bài → ô video đổi tên bài
   ========================================================== */
const lessons = document.querySelectorAll(".lesson");
const nowNum = document.querySelector("[data-now-num]");
const nowTitle = document.querySelector("[data-now-title]");

lessons.forEach((lesson) => {
    lesson.addEventListener("click", () => {
        lessons.forEach((l) => {
            l.classList.toggle("is-active", l === lesson);
            l.setAttribute("aria-pressed", String(l === lesson));
        });

        // Tên bài = chữ trong .lesson__name, bỏ phần số "01"
        const name = lesson.querySelector(".lesson__name").lastChild.textContent.trim();
        if (nowNum) nowNum.textContent = "Now playing · Lesson " + lesson.dataset.num;
        if (nowTitle) nowTitle.textContent = name;
    });
});


/* ==========================================================
   7. TRANG KHOÁ HỌC — FAQ: accordion, mỗi lần chỉ mở 1 câu
   Bấm câu đang mở → đóng lại.
   ========================================================== */
document.querySelectorAll("[data-accordion]").forEach((accordion) => {
    const items = accordion.querySelectorAll(".accordion__item");

    items.forEach((item) => {
        const btn = item.querySelector(".accordion__btn");

        btn.addEventListener("click", () => {
            const willOpen = !item.classList.contains("is-open");

            items.forEach((other) => {
                const open = other === item && willOpen;
                other.classList.toggle("is-open", open);
                other.querySelector(".accordion__btn").setAttribute("aria-expanded", String(open));
            });
        });
    });
});

/* ==========================================================
   8. COMPARE — thanh cuộn ngang tự làm cho bảng (mobile)
   Tay nắm dài theo tỉ lệ phần bảng đang thấy, chạy theo khi vuốt bảng.
   Kéo tay nắm (hoặc bấm vào rãnh) cũng cuộn được bảng.
   ========================================================== */
document.querySelectorAll(".compare").forEach((section) => {
    const wrap = section.querySelector(".compare__wrap");
    const bar = section.querySelector(".compare__bar");
    const thumb = section.querySelector(".compare__thumb");
    if (!wrap || !bar || !thumb) return;

    // Cập nhật độ dài + vị trí tay nắm theo vị trí cuộn của bảng
    function update() {
        const barW = bar.clientWidth;
        const ratio = wrap.clientWidth / wrap.scrollWidth; // phần bảng đang thấy
        const thumbW = Math.max(ratio * barW, 32);
        const maxScroll = wrap.scrollWidth - wrap.clientWidth;
        const p = maxScroll > 0 ? wrap.scrollLeft / maxScroll : 0;
        thumb.style.width = thumbW + "px";
        thumb.style.transform = `translateX(${p * (barW - thumbW)}px)`;
        bar.style.visibility = maxScroll > 1 ? "visible" : "hidden"; // bảng vừa khít → khỏi hiện
    }

    // Kéo tay nắm / bấm vào rãnh → cuộn bảng tương ứng
    let dragging = false;
    let startX = 0;
    let startScroll = 0;

    function scrollPerPx() {
        const free = bar.clientWidth - thumb.offsetWidth; // quãng tay nắm chạy được
        return free > 0 ? (wrap.scrollWidth - wrap.clientWidth) / free : 0;
    }

    bar.addEventListener("pointerdown", (e) => {
        if (e.target !== thumb) {
            // Bấm vào rãnh: nhảy tay nắm tới chỗ bấm (giữa tay nắm)
            const rect = bar.getBoundingClientRect();
            const x = e.clientX - rect.left - thumb.offsetWidth / 2;
            wrap.scrollLeft = x * scrollPerPx();
        }
        dragging = true;
        startX = e.clientX;
        startScroll = wrap.scrollLeft;
        bar.setPointerCapture(e.pointerId);
        thumb.style.cursor = "grabbing";
    });

    bar.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        wrap.scrollLeft = startScroll + (e.clientX - startX) * scrollPerPx();
    });

    function stopDrag() {
        dragging = false;
        thumb.style.cursor = "";
    }
    bar.addEventListener("pointerup", stopDrag);
    bar.addEventListener("pointercancel", stopDrag);

    wrap.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
});


/* ==========================================================
   9. TRANG FREE LESSON — gửi form xong thì đổi sang thẻ cảm ơn
   Bản tĩnh: CHƯA gửi dữ liệu đi đâu, chỉ đổi giao diện.
   ========================================================== */
const freeForm = document.querySelector("[data-free-form]");
const freeThanks = document.querySelector("[data-free-thanks]");

if (freeForm && freeThanks) {
    freeForm.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault(); // không tải lại trang
        freeForm.hidden = true;
        freeThanks.hidden = false;
        freeThanks.focus(); // để trình đọc màn hình đọc thẻ cảm ơn
    });
}


/* ==========================================================
   9b. TRANG CHI TIẾT — HIỆN ĐÚNG SẢN PHẨM ĐÃ BẤM + NÚT BACK
   Đọc ?item=... trên địa chỉ rồi lấy thông tin trong products.js.
   Phải nằm TRƯỚC mục 10 (giỏ hàng) và 13 (gallery) vì 2 mục đó
   đọc tên, giá, ảnh từ trang.
   ========================================================== */
const kitPage = document.querySelector(".kit");
let kitProduct = null; // sản phẩm đang xem, mục 10d dùng để bỏ vào giỏ

if (kitPage) {
    const findProduct = (slug) => (Object.hasOwn(PRODUCTS, slug) ? PRODUCTS[slug] : null);
    const asked = new URLSearchParams(location.search).get("item");
    const slug = findProduct(asked) ? asked : "expert-set";
    const product = PRODUCTS[slug];
    const isSet = product.category === "sets";
    kitProduct = product;

    const find = (selector) => document.querySelector(selector);
    const setText = (selector, text) => { find(selector).textContent = text; };

    // Tên, giá, mô tả
    document.title = `${product.name} – Orrin`;
    setText(".breadcrumb [aria-current]", product.name);
    setText(".kit__title", product.name);
    setText(".kit__price", "$" + product.price);
    setText(".kit__text", product.text);
    setText(".kit__cart", "Add to cart · $" + product.price);
    setText("#kit-materials .accordion__answer", product.materials);
    if (product.pill) setText(".kit__pill", product.pill);
    else find(".kit__pill").remove();
    if (!product.colors) find(".swatches").remove();

    // Menu chỉ sáng "Expert Set" khi đang xem đúng bộ đó
    if (slug !== "expert-set") find(".nav__link[aria-current]")?.removeAttribute("aria-current");

    // Ảnh: ảnh chính + ảnh các món trong bộ
    const photos = [product, ...(product.more || []).map((other) => PRODUCTS[other])];
    const mainImg = find(".kit__main > img");
    mainImg.src = product.img;
    mainImg.alt = product.alt;

    if (photos.length > 1) {
        const list = find(".kit__thumbs");
        const sample = list.querySelector("li");
        list.replaceChildren(...photos.map((photo, i) => {
            const li = sample.cloneNode(true);
            const btn = li.querySelector("button");
            const img = li.querySelector("img");
            btn.setAttribute("aria-label", `Photo ${i + 1}: ${photo.alt}`);
            btn.classList.toggle("is-current", i === 0);
            if (i > 0) btn.removeAttribute("aria-current");
            img.src = photo.img;
            img.dataset.alt = photo.alt;
            return li;
        }));
        setText(".kit__count", `01 / 0${photos.length}`);
    } else {
        // Chỉ có 1 ảnh → bỏ mũi tên, số đếm và hàng ảnh nhỏ
        document.querySelectorAll(".kit__arrows, .kit__count, .kit__thumbs").forEach((el) => el.remove());
    }

    // "What's included": món lẻ không có → mở sẵn "Details & materials"
    const includedItem = find("#kit-included").closest(".accordion__item");
    if (product.included) {
        const list = includedItem.querySelector(".check-list");
        const sample = list.querySelector("li");
        list.replaceChildren(...product.included.map((text) => {
            const li = sample.cloneNode(true);
            li.lastChild.textContent = " " + text;
            return li;
        }));
    } else {
        includedItem.remove();
        find("#kit-materials").closest(".accordion__item").classList.add("is-open");
        find("#kit-materials-q").setAttribute("aria-expanded", "true");
    }

    // Món lẻ không kèm khoá học
    if (!isSet) {
        setText(".kit__note", "Free shipping over $150 · 30-day returns");
        setText("#kit-returns .accordion__answer", "Try it for 30 days. Not for you? Send it back for a full refund.");
    }

    // In the box
    if (product.box) {
        document.querySelectorAll(".box-item").forEach((item, i) => {
            const [photoOf, name, text] = product.box[i];
            item.querySelector("img").src = PRODUCTS[photoOf].img;
            item.querySelector(".box-item__name").textContent = name;
            item.querySelector(".box-item__text").textContent = text;
        });
    } else {
        find(".in-box").remove();
    }

    // Lessons: chỉ giữ bài có dùng bộ này
    if (product.lessons) {
        document.querySelectorAll(".kit-lesson").forEach((lesson) => {
            const num = lesson.querySelector(".kit-lesson__tag").textContent.replace("Lesson ", "");
            if (!product.lessons.includes(num)) lesson.remove();
        });
    } else {
        find(".kit-lessons").remove();
    }

    // Đánh giá hiện có là của Expert Set
    if (!product.reviews) {
        find(".kit__rating").remove();
        find(".reviews").remove();
    }

    // You may also like: trùng sản phẩm đang xem → thay bằng Expert Set
    document.querySelectorAll(".related .product").forEach((card) => {
        const link = card.querySelector(".product__img");
        if (new URL(link.href).searchParams.get("item") !== slug) return;
        const other = PRODUCTS["expert-set"];
        link.href = "kit-detail.html?item=expert-set";
        link.setAttribute("aria-label", "View " + other.name);
        link.querySelector("img").src = other.img;
        card.querySelector(".product__name").textContent = other.name;
        card.querySelector(".product__price").textContent = "$" + other.price;
        card.querySelector(".product__note").textContent = other.note;
    });

    document.documentElement.classList.remove("kit-loading"); // điền xong → hiện trang

    /* --- Nút "‹ Back": về đúng trang, đúng chỗ vừa bấm --- */
    const back = find(".breadcrumb__back");
    const fromOrrin = document.referrer.startsWith(location.origin + "/");
    if (fromOrrin) back.href = document.referrer;
    else if (!isSet) back.href = "shaving-kits.html#tools"; // vào thẳng bằng link → về danh sách sản phẩm

    back.addEventListener("click", (e) => {
        if (!fromOrrin || history.length < 2 || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        history.back(); // trình duyệt tự nhớ vị trí cuộn của trang trước
    });

    // Link nhảy trong trang (vd "312 reviews") không tính là 1 bước, để Back không bị hụt
    document.querySelectorAll("main a[href^='#']").forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            location.replace(link.hash);
        });
    });
}


/* ==========================================================
   10. GIỎ HÀNG
   Giỏ được nhớ khi chuyển trang, đóng tab thì về 0 (sessionStorage).
   Mỗi món trong giỏ: { name, note, price, qty, img }
   ========================================================== */

/* --- 10a. Dữ liệu + tính tiền (trang nào cũng dùng được) --- */
const CART_KEY = "orrin-cart-2";
const MAX_QTY = 10;        // tối đa 10 cái mỗi món
const FREE_SHIP_FROM = 150; // đơn từ $150 thì miễn phí ship
const SHIP_FEE = 9;         // đơn nhỏ hơn thì ship $9

function readCart() {
    try {
        return JSON.parse(sessionStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
    document.dispatchEvent(new Event("cart:change")); // báo cho icon giỏ, bảng giỏ, trang checkout vẽ lại
}

// Trả về false nếu món đó đã đủ 10 cái, không thêm được nữa
function addToCart(item) {
    const cart = readCart();
    const same = cart.find((other) => other.name === item.name && other.note === item.note);
    if (same && same.qty >= MAX_QTY) return false;
    if (same) same.qty = Math.min(same.qty + item.qty, MAX_QTY); // đã có món này → cộng thêm số lượng
    else cart.push(item);
    saveCart(cart);
    return true;
}

// "Buy now": đảm bảo giỏ có ít nhất ngần ấy cái, KHÔNG cộng dồn
// (bấm 2 lần hoặc quay lại bấm nữa vẫn chỉ là số lượng đã chọn)
function putInCart(item) {
    const cart = readCart();
    const same = cart.find((other) => other.name === item.name && other.note === item.note);
    if (same) same.qty = Math.max(same.qty, item.qty);
    else cart.push(item);
    saveCart(cart);
}

const countItems = (cart) => cart.reduce((sum, item) => sum + item.qty, 0);

// 214 → "$214", 192.6 → "$192.60"
const money = (number) => "$" + (Number.isInteger(number) ? number : number.toFixed(2));

// discount: 0.1 nghĩa là giảm 10%
function getTotals(cart, discount = 0) {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const off = Math.round(subtotal * discount * 100) / 100;
    const shipping = subtotal === 0 || subtotal >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
    return { subtotal, off, shipping, total: subtotal - off + shipping };
}

/* --- 10b. Danh sách món (bảng giỏ hàng và trang checkout dùng chung) --- */
function createCartLine(item, index) {
    const li = document.createElement("li");
    li.className = "cart-line";
    li.dataset.index = index;
    li.innerHTML = `
        <div class="cart-line__img"><img alt=""></div>
        <div class="cart-line__info">
            <div class="cart-line__row">
                <p class="cart-line__name"></p>
                <p class="cart-line__price"></p>
            </div>
            <p class="cart-line__note"></p>
            <div class="cart-line__row cart-line__row--actions">
                <div class="stepper stepper--sm" role="group">
                    <button type="button" data-act="minus"><img src="assets/images/icons/minus.svg" alt="" width="12" height="12"></button>
                    <span class="stepper__value" aria-live="polite"></span>
                    <button type="button" data-act="plus"><img src="assets/images/icons/plus.svg" alt="" width="12" height="12"></button>
                </div>
                <button class="text-link" type="button" data-act="remove">Remove</button>
            </div>
        </div>`;

    const find = (selector) => li.querySelector(selector);
    find(".cart-line__img img").src = item.img;
    find(".cart-line__name").textContent = item.name;
    find(".cart-line__note").textContent = item.note;
    find(".cart-line__price").textContent = money(item.price * item.qty);
    find(".stepper__value").textContent = item.qty;
    find(".stepper").setAttribute("aria-label", `Quantity of ${item.name}`);

    const minus = find("[data-act='minus']");
    const plus = find("[data-act='plus']");
    minus.setAttribute("aria-label", `One less ${item.name}`);
    plus.setAttribute("aria-label", `One more ${item.name}`);
    minus.disabled = item.qty <= 1;
    plus.disabled = item.qty >= MAX_QTY;
    find("[data-act='remove']").setAttribute("aria-label", `Remove ${item.name}`);
    return li;
}

function renderCartLines(list) {
    // Nhớ nút đang được chọn để vẽ lại xong vẫn đứng ở nút đó (cho người dùng bàn phím)
    const active = list.contains(document.activeElement) ? document.activeElement : null;
    const index = active && active.closest(".cart-line").dataset.index;
    const act = active && active.dataset.act;

    list.replaceChildren(...readCart().map(createCartLine));

    if (active) {
        const line = list.children[Math.min(index, list.children.length - 1)];
        const same = line && line.querySelector(`[data-act='${act}']`);
        const next = same && same.disabled ? line.querySelector("[data-act]:not(:disabled)") : same;
        if (next) next.focus();
    }
}

// Bấm − / + / Remove trong danh sách
function listenCartLines(list) {
    list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn) return;
        const index = Number(btn.closest(".cart-line").dataset.index);
        const cart = readCart();
        if (!cart[index]) return;
        if (btn.dataset.act === "remove") cart.splice(index, 1);
        else cart[index].qty += btn.dataset.act === "plus" ? 1 : -1;
        saveCart(cart);
    });
}

/* --- 10c. Icon giỏ trên nav + bảng giỏ hàng trượt từ bên phải --- */
const cartBtn = document.querySelector(".nav__cart");

if (cartBtn) {
    const cartCount = cartBtn.querySelector(".nav__cart-count");
    cartBtn.setAttribute("aria-haspopup", "dialog");

    // Bảng giỏ hàng viết ở đây để các trang khỏi phải chép lại HTML
    const drawer = document.createElement("dialog");
    drawer.className = "cart";
    drawer.setAttribute("aria-labelledby", "cart-title");
    drawer.innerHTML = `
        <div class="cart__head">
            <h2 class="cart__title" id="cart-title" tabindex="-1"></h2>
            <button class="cart__close" type="button">Close</button>
        </div>

        <div class="cart__filled">
            <ul class="cart__list"></ul>
            <div class="cart__foot">
                <dl class="totals">
                    <div class="totals__row"><dt>Shipping</dt><dd data-cart="shipping"></dd></div>
                    <div class="totals__row totals__row--big"><dt>Subtotal</dt><dd data-cart="subtotal"></dd></div>
                </dl>
                <a href="checkout.html" class="btn-lime cart__btn"><span class="btn-lime__label" data-cart="checkout"></span></a>
            </div>
        </div>

        <div class="cart__empty">
            <div class="cart__empty-text">
                <p class="cart__empty-title">Your cart is empty</p>
                <p>Not sure where to begin? <br>Every set includes the full 10-part course.</p>
                <a href="shaving-kits.html#sets" class="btn-lime cart__browse"><span class="btn-lime__label">Browse the kits</span></a>
            </div>
            <p class="section-label cart__label">[popular right now]</p>
            <ul class="cart__popular"></ul>
        </div>`;
    document.body.append(drawer);

    const list = drawer.querySelector(".cart__list");
    const title = drawer.querySelector(".cart__title");
    const slot = (name) => drawer.querySelector(`[data-cart='${name}']`);

    // 2 món gợi ý khi giỏ trống
    const popular = [
        { name: "Expert Set", note: "Black strop", price: 289, qty: 1, img: "assets/images/shop/master-set-large.png" },
        { name: "5/8\" Straight Razor", note: "Carbon steel", price: 119, qty: 1, img: "assets/images/shop/razor-small.jpg" },
    ];
    popular.forEach((item) => {
        const li = document.createElement("li");
        li.className = "cart-line cart-line--small";
        li.innerHTML = `
            <div class="cart-line__img"><img alt=""></div>
            <div class="cart-line__info"><p class="cart-line__name"></p><p class="cart-line__note"></p></div>
            <button class="text-link" type="button">Add</button>`;
        li.querySelector("img").src = item.img;
        li.querySelector(".cart-line__name").textContent = item.name;
        li.querySelector(".cart-line__note").textContent = money(item.price);
        const add = li.querySelector("button");
        add.setAttribute("aria-label", `Add ${item.name} to cart`);
        add.addEventListener("click", () => {
            addToCart({ ...item });
            title.focus(); // nút "Add" vừa biến mất → đưa con trỏ lên tiêu đề
        });
        drawer.querySelector(".cart__popular").append(li);
    });

    function renderCart() {
        const cart = readCart();
        const count = countItems(cart);
        const { subtotal, shipping } = getTotals(cart);

        cartCount.textContent = count > 99 ? "99+" : count;
        cartBtn.setAttribute("aria-label", `Cart, ${count} ${count === 1 ? "item" : "items"}`);

        title.textContent = `Cart (${count})`;
        drawer.querySelector(".cart__filled").hidden = count === 0;
        drawer.querySelector(".cart__empty").hidden = count > 0;
        renderCartLines(list);
        if (count === 0 && drawer.open && document.activeElement === document.body) title.focus();

        slot("shipping").textContent = shipping === 0 ? "Free" : `${money(shipping)} · free from ${money(FREE_SHIP_FROM)}`;
        slot("subtotal").textContent = money(subtotal);
        slot("checkout").textContent = `Checkout · ${money(subtotal + shipping)}`;
    }

    function openCart() {
        // Khoá cuộn trang phía sau; bù đúng bề rộng thanh cuộn để trang không bị giật ngang
        document.body.style.paddingRight = window.innerWidth - document.documentElement.clientWidth + "px";
        document.body.classList.add("menu-open");
        drawer.showModal(); // <dialog> tự giữ phím Tab ở trong bảng
        title.focus();
    }

    function closeCart() {
        if (!drawer.open || drawer.classList.contains("is-closing")) return;
        drawer.classList.add("is-closing"); // CSS trượt bảng ra ngoài rồi mới đóng thật
        setTimeout(() => drawer.close(), reduceMotion ? 0 : 280);
    }

    drawer.addEventListener("close", () => {
        drawer.classList.remove("is-closing");
        document.body.classList.remove("menu-open");
        document.body.style.paddingRight = "";
    });
    drawer.addEventListener("cancel", (e) => { // phím Esc
        e.preventDefault();
        closeCart();
    });
    drawer.addEventListener("click", (e) => {
        if (e.target === drawer) closeCart(); // bấm ra vùng tối bên ngoài
    });
    drawer.querySelector(".cart__close").addEventListener("click", closeCart);
    drawer.querySelector(".cart__browse").addEventListener("click", closeCart);
    cartBtn.addEventListener("click", openCart);

    listenCartLines(list);
    document.addEventListener("cart:change", renderCart);
    window.addEventListener("pageshow", renderCart); // bấm nút Back của trình duyệt → cập nhật lại
    renderCart();

    // Từ checkout bấm "Back to cart" (…#cart) → mở sẵn bảng giỏ hàng
    if (location.hash === "#cart") {
        history.replaceState(null, "", location.pathname);
        openCart();
    }

    /* --- 10d. Các nút "Add to cart" --- */

    // Cho người dùng thấy số vừa tăng: nav đang nấp thì trượt xuống, số nảy nhẹ
    function showAdded() {
        nav.classList.remove("is-hidden");
        if (reduceMotion) return;
        cartCount.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }],
            { duration: 300, easing: "ease-out" }
        );
    }

    // Nút đổi thành "Added" trong 1.2 giây rồi trở lại chữ cũ (đủ 10 cái thì báo "Max 10")
    function flashAdded(btn, label, added = true) {
        clearTimeout(btn.addedTimer);
        btn.textContent = added ? "Added ✓" : `Max ${MAX_QTY} in cart`;
        btn.addedTimer = setTimeout(() => { btn.textContent = label(); }, 1200);
    }

    // Thẻ sản phẩm (trang Shaving Kits + mục "You may also like")
    document.querySelectorAll(".product__btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const product = btn.closest(".product");
            const text = (selector) => product.querySelector(selector).textContent;
            const added = addToCart({
                name: text(".product__name"),
                note: text(".product__note"),
                price: Number(text(".product__price").replace("$", "")),
                qty: 1,
                img: product.querySelector(".product__img img").getAttribute("src"),
            });
            if (added) showAdded();
            flashAdded(btn, () => "Add to cart", added);
        });
    });

    // Trang chi tiết: nút − / +, màu strop, "Add to cart" và "Buy now"
    const kitCart = document.querySelector(".kit__cart");
    if (kitCart) {
        const qtyText = document.querySelector(".kit__actions .stepper__value");
        const [minus, plus] = document.querySelectorAll(".kit__actions .stepper button");
        const colorText = document.querySelector(".swatches__label span");
        const photo = document.querySelector(".kit__main > img").getAttribute("src"); // ảnh chính, lấy trước khi gallery đổi ảnh
        const price = kitProduct.price;
        let qty = 1;

        const label = () => `Add to cart · $${price * qty}`;
        const currentColor = () => document.querySelector("input[name='strop']:checked").getAttribute("aria-label");

        // Ghi chú trong giỏ: có chọn màu thì ghi màu, không thì ghi như thẻ sản phẩm
        function cartNote() {
            if (!kitProduct.colors) return kitProduct.note;
            return kitProduct.category === "sets" ? `${currentColor()} strop` : currentColor();
        }

        function setQty(value) {
            qty = Math.min(Math.max(value, 1), MAX_QTY);
            qtyText.textContent = qty;
            kitCart.textContent = label();
        }

        const kitItem = () => ({
                name: document.querySelector(".kit__title").textContent,
                note: cartNote(),
                price,
                qty,
                img: photo,
            });

        minus.addEventListener("click", () => setQty(qty - 1));
        plus.addEventListener("click", () => setQty(qty + 1));

        document.querySelectorAll("input[name='strop']").forEach((input) => {
            input.addEventListener("change", () => { colorText.textContent = "— " + currentColor(); });
        });

        kitCart.addEventListener("click", () => {
            const added = addToCart(kitItem());
            if (added) showAdded();
            flashAdded(kitCart, label, added);
        });

        // Buy now: bỏ vào giỏ rồi đi thẳng tới trang thanh toán
        document.querySelector(".kit__buy").addEventListener("click", () => {
            putInCart(kitItem());
            location.href = "checkout.html";
        });
    }
}


/* ==========================================================
   11. TRANG SHAVING KITS — BỘ LỌC + PHÂN TRANG
   - Cùng 1 nhóm: tick nhiều ô = lấy tất cả các ô đó (Razors hoặc Brushes).
   - Khác nhóm: phải đúng cả hai (Razors và dưới $50).
   - "All" luôn được tick khi không chọn loại nào.
   ========================================================== */
const filters = document.querySelector(".filters");

if (filters) {
    const PER_PAGE = 9;  // số sản phẩm mỗi trang
    const MIN_PAGES = 3; // chưa đủ sản phẩm vẫn giữ 3 trang (trang trống hiện "coming soon")

    const tools = document.querySelector("#tools");
    const products = [...tools.querySelectorAll(".product")];
    const boxes = [...filters.querySelectorAll(".filters__box")];
    const allBox = boxes.find((box) => box.value === "all");
    const categoryBoxes = boxes.filter((box) => box.name === "category" && box !== allBox);
    const countText = tools.querySelector(".store-head__count");
    const emptyText = tools.querySelector(".products__empty");
    const pagination = tools.querySelector(".pagination");
    const pageLinks = [...pagination.querySelectorAll("[data-page]")];
    let page = 1;
    let pages = 1;

    // Sản phẩm có khớp với 1 ô lọc không
    function matches(product, box) {
        if (box.value === "all") return true;
        if (box.name === "price") {
            const [min, max] = box.value.split("-").map(Number);
            const price = Number(product.dataset.price);
            return price >= min && price <= max;
        }
        return product.dataset[box.name] === box.value; // data-category / data-stock
    }

    function render() {
        const ticked = boxes.filter((box) => box.checked);
        const filtering = ticked.some((box) => box !== allBox);

        const found = products.filter((product) =>
            ["category", "price", "stock"].every((group) => {
                const inGroup = ticked.filter((box) => box.name === group);
                return inGroup.length === 0 || inGroup.some((box) => matches(product, box));
            })
        );

        pages = Math.max(Math.ceil(found.length / PER_PAGE), filtering ? 1 : MIN_PAGES);
        page = Math.min(page, pages);

        // Chỉ hiện sản phẩm thuộc trang đang xem
        const visible = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);
        products.forEach((product) => { product.hidden = !visible.includes(product); });

        countText.textContent = found.length + (found.length === 1 ? " product" : " products");
        emptyText.hidden = visible.length > 0;
        emptyText.textContent = filtering ? "No products match these filters." : "More tools coming soon.";

        // Nút trang: ẩn trang thừa, đánh dấu trang đang xem, mờ Previous / Next khi hết đường
        pagination.hidden = pages === 1;
        pageLinks.forEach((link) => {
            const to = link.dataset.page;
            if (to === "prev" || to === "next") {
                link.setAttribute("aria-disabled", String(to === "prev" ? page === 1 : page === pages));
                return;
            }
            const current = Number(to) === page;
            link.hidden = Number(to) > pages;
            link.classList.toggle("is-current", current);
            if (current) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });
    }

    // Số trong ngoặc sau mỗi ô = số sản phẩm thật
    boxes.forEach((box) => {
        const total = products.filter((product) => matches(product, box)).length;
        box.closest(".filters__option").querySelector(".filters__count").textContent = `(${total})`;

        box.addEventListener("change", () => {
            if (box === allBox) categoryBoxes.forEach((other) => { other.checked = false; });
            allBox.checked = !categoryBoxes.some((other) => other.checked);
            page = 1;
            render();
        });
    });

    filters.querySelector(".filters__clear").addEventListener("click", () => {
        boxes.forEach((box) => { box.checked = box === allBox; });
        page = 1;
        render();
    });

    // Mở / đóng từng nhóm lọc
    filters.querySelectorAll(".filters__name").forEach((btn) => {
        btn.addEventListener("click", () => {
            const open = btn.getAttribute("aria-expanded") !== "true";
            btn.setAttribute("aria-expanded", String(open));
            btn.querySelector(".filters__sign").textContent = open ? "–" : "+";
            btn.closest(".filters__group").classList.toggle("filters__group--open", open);
            btn.nextElementSibling.hidden = !open;
        });
    });

    pageLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const to = link.dataset.page;
            const next = to === "prev" ? page - 1 : to === "next" ? page + 1 : Number(to);
            if (next < 1 || next > pages || next === page) return;
            page = next;
            render();
            tools.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        });
    });

    /* --- Sort by: bấm nút → hiện danh sách, chọn 1 cách sắp xếp --- */
    const sortBtn = tools.querySelector(".sort-btn");
    const sortMenu = tools.querySelector(".sort__menu");
    const sortValue = sortBtn.querySelector(".sort-btn__value");
    const grid = tools.querySelector(".products__grid");
    const popularOrder = [...products]; // thứ tự gốc trong HTML = "Most popular"
    const price = (product) => Number(product.dataset.price);

    function setSortMenu(open) {
        sortMenu.hidden = !open;
        sortBtn.setAttribute("aria-expanded", String(open));
    }

    sortBtn.addEventListener("click", () => setSortMenu(sortMenu.hidden));

    sortMenu.querySelectorAll("[data-sort]").forEach((option) => {
        option.addEventListener("click", () => {
            const how = option.dataset.sort;
            const sorted = [...popularOrder];
            if (how === "low") sorted.sort((a, b) => price(a) - price(b));
            if (how === "high") sorted.sort((a, b) => price(b) - price(a));

            products.splice(0, products.length, ...sorted); // bộ lọc + phân trang dùng thứ tự mới
            grid.append(...sorted);                           // đổi thứ tự thẻ trên trang

            sortMenu.querySelectorAll("[data-sort]").forEach((other) => {
                other.setAttribute("aria-pressed", String(other === option));
            });
            sortValue.textContent = option.textContent;
            setSortMenu(false);
            sortBtn.focus();
            page = 1;
            render();
        });
    });

    // Bấm ra ngoài hoặc nhấn Esc → đóng danh sách
    document.addEventListener("click", (e) => {
        if (!sortMenu.hidden && !e.target.closest(".sort")) setSortMenu(false);
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !sortMenu.hidden) {
            setSortMenu(false);
            sortBtn.focus();
        }
    });

    render();
    window.addEventListener("pageshow", render); // Back về trang: trình duyệt có thể nhớ các ô đã tick
}


/* ==========================================================
   12. TRANG CHECKOUT
   Web demo: không thu tiền, không gửi và không lưu thông tin khách nhập.
   Điện thoại: chia 2 bước (thông tin → thanh toán). Máy tính: hiện hết 1 lần.
   ========================================================== */
const checkout = document.querySelector(".checkout");

if (checkout) {
    const DISCOUNTS = { ORRIN10: 0.1 }; // mã giảm giá: ORRIN10 giảm 10%

    const form = checkout.querySelector(".checkout__form");
    const summary = checkout.querySelector(".order__details");
    const list = checkout.querySelector(".order__list");
    const emptyBox = document.querySelector(".checkout-empty");
    const doneBox = document.querySelector(".checkout-done");
    const phone = window.matchMedia("(max-width: 767px)");
    const desktop = window.matchMedia("(min-width: 1025px)");
    const slot = (name) => checkout.querySelector(`[data-order='${name}']`);
    let discount = 0;

    function renderOrder() {
        const cart = readCart();
        const count = countItems(cart);
        const { subtotal, off, shipping, total } = getTotals(cart, discount);

        checkout.hidden = count === 0;
        emptyBox.hidden = count > 0 || !doneBox.hidden;

        renderCartLines(list);
        slot("count").textContent = `${count} ${count === 1 ? "item" : "items"}`;
        slot("short-total").textContent = money(total);
        slot("subtotal").textContent = money(subtotal);
        slot("off").textContent = "−" + money(off);
        slot("off-row").hidden = off === 0;
        slot("shipping").textContent = shipping === 0 ? "Free" : money(shipping);
        slot("total").textContent = money(total);
        slot("submit").textContent = `Place order · ${money(total)}`;
    }

    listenCartLines(list);
    document.addEventListener("cart:change", renderOrder);
    window.addEventListener("pageshow", renderOrder);
    renderOrder();

    // Tóm tắt đơn: máy tính luôn mở, màn nhỏ gập lại cho form lên trên
    const fitSummary = () => { summary.open = desktop.matches; };
    desktop.addEventListener("change", fitSummary);
    fitSummary();

    /* --- Mã giảm giá --- */
    const codeForm = checkout.querySelector(".order__code");
    const codeInput = codeForm.querySelector("input");
    const codeMsg = codeForm.querySelector(".order__code-msg");
    codeForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = codeInput.value.trim().toUpperCase();
        discount = DISCOUNTS[code] || 0;
        codeMsg.textContent = discount ? `${code} applied: ${discount * 100}% off.`
            : code ? "This code isn’t valid. Check the spelling and try again."
            : "Enter a code first.";
        renderOrder();
    });

    /* --- Cách thanh toán: chỉ chọn "Card" mới hiện ô nhập thẻ --- */
    const cardFields = form.querySelector(".checkout__card");
    const payNote = form.querySelector(".checkout__pay-note");
    const payNotes = {
        paypal: "In a live store you would continue to PayPal after placing the order.",
        bank: "In a live store you would receive the bank details by email.",
    };
    function showPayment() {
        const method = form.elements.payment.value;
        cardFields.hidden = method !== "card";
        cardFields.disabled = method !== "card"; // ô bị khoá thì không bị kiểm tra
        payNote.hidden = method === "card";
        payNote.textContent = payNotes[method] || "";
    }
    form.querySelectorAll("[name='payment']").forEach((input) => input.addEventListener("change", showPayment));
    showPayment();

    // Tự thêm khoảng trắng / dấu gạch khi gõ số thẻ và ngày hết hạn
    const digits = (value, max) => value.replace(/\D/g, "").slice(0, max);
    form.elements.card.addEventListener("input", (e) => {
        e.target.value = digits(e.target.value, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
    });
    form.elements.expiry.addEventListener("input", (e) => {
        e.target.value = digits(e.target.value, 4).replace(/^(\d{2})(?=\d)/, "$1 / ");
    });
    form.elements.cvc.addEventListener("input", (e) => {
        e.target.value = digits(e.target.value, 4);
    });

    /* --- Kiểm tra ô nhập, báo lỗi ngay dưới ô --- */
    const inputs = [...form.querySelectorAll(".field__input")];

    function checkInput(input) {
        const ok = input.checkValidity(); // ô bị khoá hoặc không bắt buộc thì luôn đúng
        const field = input.closest(".field");
        let error = field.querySelector(".field__error");
        if (!ok && !error) {
            error = document.createElement("span");
            error.className = "field__error";
            error.id = `error-${input.name}`;
            field.append(error);
            input.setAttribute("aria-describedby", error.id);
        }
        if (error) error.textContent = ok ? "" : input.dataset.error;
        if (ok) input.removeAttribute("aria-invalid");
        else input.setAttribute("aria-invalid", "true");
        return ok;
    }

    // Đã báo lỗi rồi thì gõ tới đâu kiểm tra lại tới đó
    inputs.forEach((input) => {
        input.addEventListener("input", () => {
            if (input.hasAttribute("aria-invalid")) checkInput(input);
        });
    });

    /* --- 2 bước trên điện thoại --- */
    function goToStep(step) {
        form.classList.toggle("is-step-2", step === 2);
        form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
        form.querySelector(step === 2 ? "#pay-title" : "#contact-title").focus({ preventScroll: true });
    }
    form.querySelector(".checkout__edit button").addEventListener("click", () => goToStep(1));

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const firstStep = phone.matches && !form.classList.contains("is-step-2");
        const toCheck = firstStep ? inputs.filter((input) => input.closest("[data-step='1']")) : inputs;
        const wrong = toCheck.filter((input) => !checkInput(input));

        if (wrong.length) {
            if (wrong[0].closest("[data-step='1']")) form.classList.remove("is-step-2");
            wrong[0].focus();
            return;
        }
        if (firstStep) {
            goToStep(2);
            return;
        }

        // Đặt hàng xong: hiện lời cảm ơn, làm trống giỏ
        const cart = readCart();
        const { total } = getTotals(cart, discount);
        doneBox.querySelector("[data-done='name']").textContent = form.elements.first.value.trim();
        doneBox.querySelector("[data-done='number']").textContent = "#" + String(Date.now()).slice(-5);
        doneBox.querySelector("[data-done='items']").textContent = countItems(cart);
        doneBox.querySelector("[data-done='total']").textContent = money(total);
        doneBox.hidden = false;
        form.reset();
        saveCart([]);
        window.scrollTo(0, 0);
        doneBox.querySelector("h1").focus({ preventScroll: true });
    });
}


/* ==========================================================
   13. TRANG CHI TIẾT — ĐỔI ẢNH SẢN PHẨM
   Bấm mũi tên hoặc ảnh nhỏ → đổi ảnh lớn, số "02 / 04" và viền ảnh nhỏ.
   Ảnh nhỏ do mục 9b tạo từ products.js (data-alt là mô tả ảnh).
   ========================================================== */
const gallery = document.querySelector(".kit__gallery");

if (gallery && gallery.querySelector(".kit__thumbs")) { // sản phẩm chỉ có 1 ảnh thì bỏ qua
    const mainImg = gallery.querySelector(".kit__main > img");
    const countText = gallery.querySelector(".kit__count");
    const thumbs = [...gallery.querySelectorAll(".kit__thumb")];
    const [prev, next] = gallery.querySelectorAll(".kit__arrows button");
    const twoDigits = (number) => String(number).padStart(2, "0"); // 2 → "02"
    let current = 0;

    function showPhoto(index) {
        const photo = (index + thumbs.length) % thumbs.length; // hết ảnh cuối thì quay về ảnh đầu
        if (photo === current) return;
        current = photo;

        const img = thumbs[current].querySelector("img");
        mainImg.src = img.getAttribute("src");
        mainImg.alt = img.dataset.alt;
        if (!reduceMotion) mainImg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });

        countText.textContent = `${twoDigits(current + 1)} / ${twoDigits(thumbs.length)}`;
        thumbs.forEach((thumb, i) => {
            thumb.classList.toggle("is-current", i === current);
            if (i === current) thumb.setAttribute("aria-current", "true");
            else thumb.removeAttribute("aria-current");
        });
    }

    prev.addEventListener("click", () => showPhoto(current - 1));
    next.addEventListener("click", () => showPhoto(current + 1));
    thumbs.forEach((thumb, i) => thumb.addEventListener("click", () => showPhoto(i)));
}
