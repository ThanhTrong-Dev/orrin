// Kiểm tra dữ liệu gửi lên bằng schema zod. Sai → 400 VALIDATION_ERROR kèm lỗi từng trường.
// Đúng → req.valid[part] là dữ liệu đã làm sạch (đã ép kiểu, đã có giá trị mặc định).
import { HttpError } from "../utils/http-error.js";

export function validate(part, schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        // Lỗi trong object con (vd image.data) báo theo ô ngoài cùng (image) cho khớp ô trong form
        const key = issue.path.length ? String(issue.path[0]) : part;
        // Không gửi body (hoặc gửi sai kiểu) thì báo dễ hiểu thay cho câu mặc định của zod
        const message = issue.path.length || req[part] !== undefined ? issue.message : "Request body is missing.";
        fields[key] ??= message;
      }
      return next(new HttpError(400, "VALIDATION_ERROR", Object.values(fields)[0], fields));
    }
    req.valid = { ...req.valid, [part]: result.data };
    next();
  };
}
