/* Số đơn mới cạnh "Orders" ở menu admin: điền ngay số đã nhớ trong tab TRƯỚC khi trang được vẽ.
   Script thường (không phải module), đặt ngay sau menu nên chạy đồng bộ lúc trình duyệt đọc HTML,
   nhờ vậy chuyển giữa các trang admin badge không chớp "trống → số".
   Số được lưu / cập nhật theo server ở utils/admin.js (showNewOrders), cùng khoá "orrin-admin-new". */
(function () {
  try {
    var saved = sessionStorage.getItem("orrin-admin-new");
    if (saved === null) return;
    var badges = document.querySelectorAll("[data-admin-new]");
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = saved === "0" ? "" : saved;
      badges[i].setAttribute("aria-label", saved + " new orders");
    }
  } catch (e) {
    // sessionStorage bị chặn: để trống, main.js sẽ điền sau
  }
})();
