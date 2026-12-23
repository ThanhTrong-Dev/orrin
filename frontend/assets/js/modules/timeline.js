/* ==========================================================
   TRANG KHOÁ HỌC — OUTCOMES: dòng thời gian 5 bước
   - Tự chạy: vạch sáng bò từ chấm này sang chấm kế, CHẠM chấm thì
     bước đó mới sáng, dừng 1 chút rồi chạy tiếp.
   - Tới bước 05: vạch chạy tiếp ra khỏi mép phải màn hình, mờ đi,
     cả khung trượt lùi về đầu để thấy bước 01, rồi chạy lại từ đầu.
   - Bấm 1 bước / kéo thả: vạch chạy tới bước đó, nhanh lúc đầu, chậm dần
     ở ~20% cuối; quãng càng dài chạy càng lâu.
   ========================================================== */

import { reduceMotion } from "../utils/motion.js";

export function initTimeline() {
    const timeline = document.querySelector("[data-timeline]");

    if (!timeline) return;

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
