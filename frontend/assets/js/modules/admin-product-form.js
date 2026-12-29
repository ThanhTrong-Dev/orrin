/* ==========================================================
   ADMIN THÊM / SỬA SẢN PHẨM (admin-product.html)
   - ?item=<slug>: sửa sản phẩm đó (điền sẵn form). Không có: thêm mới
   - Bấm Save: kiểm tra trên máy trước (báo lỗi nhanh), rồi gửi server. Server kiểm tra lại đủ luật:
     chủ shop thật thì lưu; xem thử thì trả PREVIEW_READ_ONLY (đúng hết nhưng không lưu)
   - Chọn ảnh: xem trước ngay; khi lưu mới gửi lên (base64 trong JSON, tối đa 2 MB)
   ========================================================== */
import { getAdminProducts, createProduct, updateProduct, deleteProduct } from "../services/api.js";
import { el } from "../utils/dom.js";
import { CATEGORIES, PREVIEW_CHECKED, PREVIEW_NOTE, isOwner, setFlash, takeFlash, toast } from "../utils/admin.js";

const MIN_IMAGE = 800; // ảnh vuông tối thiểu 800 × 800
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB, giống server

// File → base64 (bỏ phần đầu "data:image/png;base64,")
function readBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function initProductForm() {
  const form = document.getElementById("product-form");
  if (!form) return;

  // Món đã ẩn coi như không còn: không sửa được, không tính trùng tên
  const products = Object.fromEntries(Object.entries(await getAdminProducts()).filter(([, p]) => !p.hidden));
  const slug = new URLSearchParams(location.search).get("item");
  let product = products[slug]; // đổi tên xong thì cập nhật (hộp hỏi xoá, thông báo dùng tên mới)
  // ?item= không có (hoặc đã xoá): về danh sách và báo, thay vì lặng lẽ mở form thêm mới
  if (slug && !product) {
    setFlash("This product was not found. It may have been deleted.");
    location.replace("admin-products.html");
    return;
  }
  const f = form.elements;
  const img = form.querySelector("[data-form-image]");
  const noImage = form.querySelector("[data-form-noimage]");
  const submit = form.querySelector("[data-form-submit]");
  const deleteBtn = form.querySelector("[data-form-delete]");
  let hasImage = false;
  let newFile = null; // ảnh vừa chọn, chưa gửi

  function showImage(src) {
    img.src = src;
    img.hidden = false;
    noImage.hidden = true;
    hasImage = true;
  }

  // Sửa: điền sẵn dữ liệu, đổi chữ tiêu đề / nút
  if (product) {
    f.name.value = product.name;
    f.note.value = product.note ?? "";
    f.category.value = product.category;
    f.text.value = product.text ?? "";
    f.price.value = String(product.price);
    f.stock.value = String(product.stock);
    f.availability.value = product.stock === 0 ? "out" : "in";
    f.best.checked = product.pill === "Best seller";
    showImage(product.img);
    img.alt = product.alt ?? "";
    form.querySelector("[data-form-title]").textContent = product.name;
    document.querySelector("[data-form-crumb]").textContent = "Edit product";
    submit.textContent = "Save changes";
    form.querySelector("[data-form-upload-label]").textContent = "Replace image";
    deleteBtn.hidden = false;
    document.title = `Edit ${product.name} – Orrin Admin`;
  }

  // Báo lỗi dưới từng ô (dùng .field__error của form.css)
  function setError(input, message) {
    const field = input.closest(".field");
    field.querySelector(".field__error")?.remove();
    if (!message) {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
      return;
    }
    const id = `${input.id || input.name}-error`;
    field.append(el("p", { class: "field__error", id }, message));
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", id);
  }

  // Luật kiểm tra trên máy (giống server): trả về { ô: lỗi }
  function validate() {
    const errors = {};
    const name = f.name.value.trim();
    const price = f.price.value.trim();
    const stock = f.stock.value.trim();

    if (name.length < 2) errors.name = "Enter a product name (at least 2 characters).";
    else if (Object.entries(products).some(([key, p]) => key !== slug && p.name.toLowerCase() === name.toLowerCase())) {
      errors.name = "Another product already uses this name.";
    }
    if (!(f.category.value in CATEGORIES)) errors.category = "Choose a category.";
    if (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) <= 0) errors.price = "Enter a price like 119 or 24.50.";
    else if (Number(price) > 2000) errors.price = "Price can't be more than $2,000.";
    if (!/^\d{1,4}$/.test(stock)) errors.stock = "Enter a whole number from 0 to 9999.";
    else if (Number(stock) === 0 && f.availability.value === "in") {
      errors.stock = "Stock is 0: set availability to Sold out, or add stock.";
    } else if (Number(stock) > 0 && f.availability.value === "out") {
      errors.stock = "Sold out needs stock 0: set stock to 0, or choose In stock.";
    }
    if (!hasImage) errors.image = "Add a product image.";
    return errors;
  }

  // Ô trong form ↔ tên trường server trả lỗi (description = ô text)
  const inputs = { name: f.name, note: f.note, category: f.category, description: f.text, price: f.price, stock: f.stock };
  Object.values(inputs).forEach((input) => input.addEventListener("input", () => setError(input, "")));

  const fileInput = form.querySelector("[data-form-file]");
  const hint = form.querySelector(".admin-form__hint");
  const hintText = hint.textContent;
  const imageError = (message) => {
    hint.textContent = message || hintText;
    hint.classList.toggle("field__error", Boolean(message));
  };

  // Hiện lỗi lên form; trả về true nếu có lỗi
  function showErrors(errors) {
    Object.entries(inputs).forEach(([key, input]) => setError(input, errors[key]));
    imageError(errors.image);
    const first = Object.entries(inputs).find(([key]) => errors[key]);
    if (first) first[1].focus();
    else if (errors.image) fileInput.focus();
    return Object.keys(errors).length > 0;
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      imageError("Use a JPG or PNG image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      imageError("Image is larger than 2 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth < MIN_IMAGE || probe.naturalHeight < MIN_IMAGE) {
        imageError(`Image is ${probe.naturalWidth} × ${probe.naturalHeight} px: use at least ${MIN_IMAGE} × ${MIN_IMAGE}.`);
        URL.revokeObjectURL(url);
        return;
      }
      imageError("");
      showImage(url);
      img.alt = "";
      newFile = file;
    };
    // File đuôi .png / .jpg nhưng không phải ảnh thật: trình duyệt không mở được
    probe.onerror = () => {
      imageError("This file isn't a valid JPG or PNG image.");
      URL.revokeObjectURL(url);
    };
    probe.src = url;
  });

  async function body() {
    return {
      name: f.name.value.trim(),
      note: f.note.value.trim(),
      category: f.category.value,
      description: f.text.value.trim(),
      price: f.price.value.trim(),
      stock: f.stock.value.trim(),
      availability: f.availability.value,
      bestSeller: f.best.checked,
      ...(newFile && { image: { type: newFile.type, data: await readBase64(newFile) } }),
    };
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (showErrors(validate())) return;

    submit.disabled = true;
    try {
      const saved = product ? await updateProduct(slug, await body()) : await createProduct(await body());
      if (!product) {
        // Thêm xong: sang trang sửa của món mới, báo ở đó
        setFlash(`“${saved.name}” was added.`);
        location.assign(`admin-product.html?item=${encodeURIComponent(saved.slug)}`);
        return;
      }
      newFile = null;
      product = { ...product, name: saved.name };
      products[slug] = product; // để luật trùng tên dùng tên mới
      form.querySelector("[data-form-title]").textContent = saved.name;
      document.title = `Edit ${saved.name} – Orrin Admin`;
      toast("Changes saved.");
    } catch (err) {
      if (err.code === "PREVIEW_READ_ONLY") toast(PREVIEW_CHECKED);
      else if (err.fields) {
        showErrors(err.fields);
        toast(err.message);
      } else toast(err.message);
    } finally {
      submit.disabled = false;
    }
  });

  deleteBtn.addEventListener("click", async () => {
    if (isOwner() && !confirm(`Delete “${product.name}”? It is removed from the shop for good; past orders keep it.`)) return;
    deleteBtn.disabled = true;
    try {
      await deleteProduct(slug);
      setFlash(`“${product.name}” was deleted.`);
      location.assign("admin-products.html");
    } catch (err) {
      toast(err.code === "PREVIEW_READ_ONLY" ? `${PREVIEW_NOTE} “${product.name}” was not deleted.` : err.message);
    } finally {
      deleteBtn.disabled = false;
    }
  });

  const flash = takeFlash();
  if (flash) toast(flash);
}
