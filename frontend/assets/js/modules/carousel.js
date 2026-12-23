/* =========================================================
   SLIDESHOW VÒNG LẶP (Testimonial)
   Ý tưởng: nhân bản 3 card thành 3 bộ  [1 2 3][1 2 3][1 2 3]
   Luôn đứng ở bộ giữa. Khi trượt ra bộ bên cạnh, chờ trượt xong
   rồi "nhảy" ngầm về card giống hệt ở bộ giữa → người xem không nhận ra.
   ========================================================= */

import { reduceMotion } from "../utils/motion.js";

export function initCarousel() {
    const carousel = document.querySelector("[data-carousel]");
    if (carousel) setupCarousel(carousel);
}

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
