// SQL cho tài khoản
import { query } from "../config/db.js";

export async function findUserByEmail(email) {
  const { rows } = await query("SELECT id, email, name, role, password_hash FROM users WHERE email = $1", [email]);
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await query("SELECT id, email, name, role FROM users WHERE id = $1", [id]);
  return rows[0] ?? null;
}
