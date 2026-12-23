// Người dùng bật "giảm chuyển động" trong máy → các module bỏ hiệu ứng, chuyển thẳng
export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
