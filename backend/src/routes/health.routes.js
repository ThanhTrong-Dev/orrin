// GET /api/health: server còn sống không, database có trả lời không
import { Router } from "express";
import { query } from "../config/db.js";

export const healthRouter = Router();

healthRouter.get("/", async (req, res) => {
  let db = false;
  try {
    await query("SELECT 1");
    db = true;
  } catch (err) {
    console.error("Health check: database không trả lời:", err.message);
  }
  res.status(db ? 200 : 503).json({ ok: db, db });
});
