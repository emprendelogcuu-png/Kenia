import "dotenv/config";
import express from "express";
import cors from "cors";
import { UPLOAD_DIR } from "./upload.js";
import { connectDb } from "./db.js";
import { healthRouter } from "./routes/health.js";
import { membersRouter } from "./routes/members.js";
import { postsRouter } from "./routes/posts.js";
import { authRouter } from "./routes/auth.js";
import { adminRouter } from "./routes/admin.js";

const app = express();

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://127.0.0.1:3000";
const ALLOWED_ORIGINS = Array.from(new Set([FRONTEND_ORIGIN, "http://localhost:3000"]));

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(new Error("Not allowed by CORS"));
    }
  })
);
app.use(express.json({ limit: "200kb" }));

app.use("/uploads", express.static(UPLOAD_DIR));

app.use("/api", healthRouter);
app.use("/api", membersRouter);
app.use("/api", postsRouter);
app.use("/api", authRouter);
app.use("/api", adminRouter);

app.use((req, res) => {
  res.status(404).json({ error: "not found" });
});

await connectDb(process.env.MONGODB_URI);

app.listen(PORT, () => {
  console.log(`Emprendelog API on http://localhost:${PORT}`);
});

