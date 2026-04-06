import { Router } from "express";
import { signToken, requireAuth, requireAdmin } from "../auth.js";
import { Member } from "../models/Member.js";

export const adminRouter = Router();

adminRouter.post("/admin/login", async (req, res) => {
  const { password } = req.body ?? {};
  if (!password) return res.status(400).json({ error: "password is required" });

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return res.status(500).json({ error: "admin not configured" });

  if (String(password) !== String(expected)) {
    return res.status(401).json({ error: "invalid credentials" });
  }

  const token = signToken({ role: "admin" }, { expiresIn: "12h" });
  return res.json({ token });
});

adminRouter.get("/admin/members", requireAuth, requireAdmin, async (req, res) => {
  const members = await Member.find({}, { __v: 0 }).sort({ createdAt: -1 }).limit(200);
  res.json({ items: members });
});

