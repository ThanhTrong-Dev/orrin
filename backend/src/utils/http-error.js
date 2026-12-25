// Lỗi có mã HTTP, để error-handler trả về đúng format chung (REFACTOR.md 3.0)
export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const notFound = (message = "Not found.") => new HttpError(404, "NOT_FOUND", message);
