import mongoose from "mongoose";

const PostSchema = new mongoose.Schema(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 80 },
    authorMemberId: { type: String, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    imageUrl: { type: String, trim: true },
    kind: {
      type: String,
      enum: ["negocio", "networking", "evento", "otro"],
      default: "negocio"
    },
    tags: { type: [String], default: [] }
  },
  { timestamps: true }
);

PostSchema.index({ createdAt: -1 });

export const Post = mongoose.model("Post", Post);
