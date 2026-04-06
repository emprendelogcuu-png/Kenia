import mongoose from "mongoose";

export async function connectDb(mongoUri) {
  if (!mongoUri) throw new Error("Missing MONGODB_URI");
  await mongoose.connect(mongoUri);
}

