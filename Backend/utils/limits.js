import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";

export const chatLimiter = rateLimit({
  windowMs: 60_000,
  limit: 15,
  keyGenerator: (req) => String(req.user._id), // place after authUser
  message: { error: "Too many requests.", code: "RATE_LIMIT" },
});

const Usage = mongoose.model(
  "Usage",
  new mongoose.Schema({
    userId: mongoose.Schema.Types.ObjectId,
    day: String,
    tokens: { type: Number, default: 0 },
  }),
);

const today = () => new Date().toISOString().slice(0, 10); // UTC day

export async function dailyBudget(req, res, next) {
  try {
    const u = await Usage.findOne({ userId: req.user._id, day: today() });
    if ((u?.tokens ?? 0) >= 50_000)
      return res
        .status(429)
        .json({ error: "Daily limit reached.", code: "DAILY_LIMIT" });
    next();
  } catch (err) {
    next(err);
  }
}

export const addUsage = (userId, tokens) =>
  Usage.updateOne(
    { userId, day: today() },
    { $inc: { tokens } },
    { upsert: true },
  );
