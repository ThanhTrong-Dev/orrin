/* Chuyển trang mượt (CSS @view-transition trong base/reset.css).
   Script thường (không phải module), đặt trong <head> để chạy trước khi trang vẽ lần đầu:
   trình duyệt có thể huỷ hiệu ứng giữa chừng (vd Chrome chạy ẩn, trang tự chuyển ngay khi mở).
   Huỷ thì trang vẫn chuyển bình thường, chỉ cần nuốt lỗi "Transition was aborted" để console không báo đỏ. */
for (const type of ["pageswap", "pagereveal"]) {
  window.addEventListener(type, (event) => {
    const t = event.viewTransition;
    if (!t) return;
    [t.ready, t.finished, t.updateCallbackDone].forEach((promise) => promise?.catch(() => {}));
  });
}
