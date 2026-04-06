import { Router } from "express";
import { Post } from "../models/Post.js";
import { requireAuth } from "../auth.js";
import { uploadPhoto } from "../upload.js";

export const postsRouter = Router();

postsRouter.get("/posts", requireAuth, async (req, res) => {
  const posts = await Post.find({}, { __v: 0 }).sort({ createdAt: -1 }).limit(80);
  res.json({ items: posts });
});

postsRouter.post("/posts", requireAuth, (req, res, next) => {
  uploadPhoto.single("photo")(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || "Error al subir la imagen" });
    next();
  });
}, async (req, res) => {
  const file = req.file;
  const caption = String(req.body.caption ?? req.body.body ?? "").trim();
  const kindRaw = String(req.body.kind ?? "negocio").toLowerCase();
  const kinds = new Set(["negocio", "networking", "evento", "otro"]);
  const kind = kinds.has(kindRaw) ? kindRaw : "negocio";

  const nameFromToken = req.user?.name ? String(req.user.name).trim() : "";
  const authorName = String(req.body.authorName ?? nameFromToken).trim() || "Socia";

  if (file) {
    if (!caption) return res.status(400).json({ error: "Escribe un texto para tu publicación" });
    const imageUrl = `/uploads/${file.filename}`;
    const title = caption.length > 120 ? `${caption.slice(0, 117)}...` : caption;
    const post = await Post.create({
      authorName,
      authorMemberId: req.user?.memberId ? String(req.user.memberId) : undefined,
      title,
      body: caption,
      imageUrl,
      kind,
      tags: []
    });
    return res.status(201).json({ item: post });
  }

  const title = String(req.body.title ?? "").trim();
  const body = String(req.body.body ?? "").trim();
  if (!title || !body) {
    return res.status(400).json({
      error: "Sube una foto con texto, o envía título y mensaje (publicación solo texto)"
    });
  }

  const post = await Post.create({
    authorName,
    authorMemberId: req.user?.memberId ? String(req.user.memberId) : undefined,
    title,
    body,
    kind,
    tags: Array.isArray(req.body.tags)
      ? req.body.tags.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
      : []
  });

  res.status(201).json({ item: post });
});
