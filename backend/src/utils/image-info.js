// Đọc loại ảnh và kích thước thật từ nội dung file (không tin tên file hay kiểu trình duyệt báo).
// Chỉ nhận PNG và JPEG. Trả { mime, width, height } hoặc null nếu không phải ảnh hợp lệ.
// Một số máy ảnh để thêm vài byte đệm sau FF D9, nên tìm trong 1 KB cuối thay vì đúng 2 byte cuối
const hasJpegEnd = (buf) => buf.indexOf(Buffer.from([0xff, 0xd9]), Math.max(2, buf.length - 1024)) !== -1;

export function imageInfo(buf) {
  // PNG: 8 byte chữ ký, rồi khối IHDR chứa rộng / cao
  // File phải trọn vẹn: PNG kết thúc bằng khối IEND, JPEG bằng FF D9 (chặn file chỉ có phần đầu giống ảnh)
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47 && buf.readUInt32BE(4) === 0x0d0a1a0a
    && buf.toString("ascii", 12, 16) === "IHDR" && buf.toString("ascii", buf.length - 8, buf.length - 4) === "IEND") {
    return { mime: "image/png", width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // JPEG: bắt đầu FF D8, đi qua từng khối tới khối SOF (chứa cao / rộng)
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && hasJpegEnd(buf)) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      if (marker === 0xff) { i += 1; continue; }                 // byte đệm
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; } // khối không có độ dài
      if (marker === 0xd9 || marker === 0xda) return null;        // hết ảnh / bắt đầu dữ liệu mà chưa gặp SOF
      const length = buf.readUInt16BE(i + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
      if (isSof) return { mime: "image/jpeg", height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      i += 2 + length;
    }
  }
  return null;
}
