import mongoose from "mongoose";

const MemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    city: { type: String, trim: true, maxlength: 80 },
    project: { type: String, trim: true, maxlength: 160 },
    interests: { type: [String], default: [] }
  },
  { timestamps: true }
);

MemberSchema.index({ email: 1 }, { unique: true });

export const Member = mongoose.model("Member", MemberSchema);

