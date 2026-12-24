/* ==========================================================
   ADMIN THÊM / SỬA SẢN PHẨM (admin-product.html)
   - ?item=<slug>: sửa sản phẩm đó (điền sẵn form). Không có: thêm mới
   - Bấm Save: kiểm tra đủ luật (giống server sau này) rồi báo
     "Preview mode" vì bản xem thử không lưu thật
   - Chọn ảnh: xem trước ngay (chỉ trên máy, không tải lên)
   ========================================================== */
import { getProducts } from "../services/api.js";
import { el } from "../utils/dom.js";
import { CATEGORIES, PREVIEW_NOTE, toast } from "../utils/admin.js";

const MIN_IMAGE = 800; // ảnh vuông tối thiểu 800 × 800

export async function initProductForm() {
  const form = document.getElementById("product-form");
  if (!form) return;

  const products = await getProducts();
  const slug = new URLSearchParams(location.search).get("item");
  const product = products[slug];
  const f = form.elements;
  const img = form.querySelector("[data-form-image]");
  const noImage = form.querySelector("[data-form-noimage]");
  let hasImage = false;

  function showImage(src) {
    img.src = src;
    img.hidden = false;
    noImage.hidden = true;
    hasImage = true;
  }

  // Sửa: điền sẵn dữ liệu, đổi chữ tiêu đề / nút
  if (product) {
    f.name.value = product.name;
    f.note.value = product.note;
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
    form.querySelector("[data-form-submit]").textContent = "Save changes";
    form.querySelector("[data-form-upload-label]").textContent = "Replace image";
    form.querySelector("[data-form-delete]").hidden = false;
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

  // Luật kiểm tra: trả về { ô: lỗi }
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
    if (!/^\d+$/.test(stock) || Number(stock) > 9999) errors.stock = "Enter a whole number from 0 to 9999.";
    else if (Number(stock) === 0 && f.availability.value === "in") {
      errors.stock = "Stock is 0: set availability to Sold out, or add stock.";
    }
    if (!hasImage) errors.image = "Add a product image.";
    return errors;
  }

  const inputs = [f.name, f.category, f.price, f.stock];
  inputs.forEach((input) => input.addEventListener("input", () => setError(input, "")));

  const fileInput = form.querySelector("[data-form-file]");
  const hint = form.querySelector(".admin-form__hint");
  const hintText = hint.textContent;
  const imageError = (message) => {
    hint.textContent = message || hintText;
    hint.classList.toggle("field__error", Boolean(message));
  };

  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      imageError("Use a JPG or PNG image.");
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
    };
    probe.src = url;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = validate();
    inputs.forEach((input) => setError(input, errors[input.name]));
    imageError(errors.image);
    const first = inputs.find((input) => errors[input.name]);
    if (first) {
      first.focus();
      return;
    }
    if (errors.image) {
      fileInput.focus();
      return;
    }
    toast(PREVIEW_NOTE);
  });

  form.querySelector("[data-form-delete]").addEventListener("click", () => {
    toast(`${PREVIEW_NOTE} “${product.name}” was not deleted.`);
  });
}
