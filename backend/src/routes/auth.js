import { Router } from "express";
import { requireAuth, signToken } from "../auth.js";
import { Member } from "../models/Member.js";

export const authRouter = Router();

authRouter.post("/auth/login", async (req, res) => {
  const { email } = req.body ?? {};
  if (!email) return res.status(400).json({ error: "email is required" });

  const member = await Member.findOne({ email: String(email).trim().toLowerCase() });
  if (!member) return res.status(404).json({ error: "member not found" });

  const token = signToken(
    { role: "member", memberId: String(member._id), name: member.name, email: member.email },
    { expiresIn: "14d" }
  );
  res.json({ token, item: member });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

