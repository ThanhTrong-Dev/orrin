// Đăng nhập chủ shop, phiên xem thử, đăng xuất, "tôi là ai"
import bcrypt from "bcryptjs";
import { findUserByEmail, findUserById } from "../repositories/users.repository.js";
import { HttpError } from "../utils/http-error.js";
import { SESSION_COOKIE, COOKIE_OPTIONS, OWNER_MAX_AGE } from "../config/session.js";

// Email không tồn tại vẫn so mật khẩu với một mã băm giả, để thời gian trả lời như nhau
// (người lạ không đo được email nào có tài khoản)
const DUMMY_HASH = bcrypt.hashSync("orrin-dummy-password", 12);
const badLogin = () => new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");

// express-session dùng callback; đổi sang Promise cho gọn
const promisify = (sess, method) => new Promise((resolve, reject) => sess[method]((err) => (err ? reject(err) : resolve())));

// Đổi mã phiên mỗi lần đăng nhập / vào xem thử (chống "cố định phiên": kẻ gian không dùng lại được mã cũ)
async function startSession(req, data) {
  await promisify(req.session, "regenerate");
  if (data.mode === "owner") req.session.cookie.maxAge = OWNER_MAX_AGE; // ghi nhớ đăng nhập
  Object.assign(req.session, data);
  await promisify(req.session, "save");
}

// Thông tin phiên trả cho front-end
function describe(mode, user) {
  return {
    mode,
    canSave: mode === "owner",
    user: user ? { email: user.email, name: user.name } : null,
  };
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await findUserByEmail(email);
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok || user.role !== "admin") throw badLogin();
  await startSession(req, { mode: "owner", userId: user.id });
  res.json(describe("owner", user));
}

export async function startPreview(req, res) {
  const mode = `preview-${req.valid.body.role}`;
  await startSession(req, { mode });
  res.json(describe(mode, null));
}

export async function logout(req, res) {
  if (req.session) await promisify(req.session, "destroy");
  res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
  res.status(204).end();
}

export async function me(req, res) {
  const mode = req.session?.mode;
  if (!mode) throw new HttpError(401, "NOT_SIGNED_IN", "Please log in.");
  let user = null;
  if (mode === "owner") {
    // Tài khoản bị xoá / hạ quyền sau khi đăng nhập thì phiên hết hiệu lực
    user = await findUserById(req.session.userId);
    if (!user || user.role !== "admin") {
      await promisify(req.session, "destroy");
      res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
      throw new HttpError(401, "NOT_SIGNED_IN", "Please log in.");
    }
  }
  res.json(describe(mode, user));
}
