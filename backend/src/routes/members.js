import { Router } from "express";
import { Member } from "../models/Member.js";
import { signToken } from "../auth.js";

export const membersRouter = Router();

membersRouter.get("/members", async (req, res) => {
  const members = await Member.find({}, { __v: 0 }).sort({ createdAt: -1 }).limit(50);
  res.json({ items: members });
});

membersRouter.post("/members", async (req, res) => {
  const { name, email, city, project, interests } = req.body ?? {};
  if (!name || !email) return res.status(400).json({ error: "name and email are required" });

  try {
    const member = await Member.create({
      name,
      email,
      city,
      project,
      interests: Array.isArray(interests)
        ? interests.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
        : []
    });
    const token = signToken(
      { role: "member", memberId: String(member._id), name: member.name, email: member.email },
      { expiresIn: "14d" }
    );
    res.status(201).json({ item: member, token });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ error: "email already exists" });
    return res.status(500).json({ error: "failed to create member" });
  }
});

