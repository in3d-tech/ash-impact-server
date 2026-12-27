import mongoose from "mongoose";

const env = { type: String, enum: ["sandbox", "production"], required: true };

// Which Paddle price sells which course. Sandbox and live prices have different ids,
// so each row says which one it belongs to.
const coursePriceSchema = new mongoose.Schema(
  {
    env,
    key: { type: String, required: true }, // course key (the video id)
    title: { type: String, default: "" },
    productId: { type: String, required: true },
    priceId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true }, // base price in USD cents
  },
  { timestamps: true },
);
coursePriceSchema.index({ env: 1, key: 1 }, { unique: true });

// One per completed Paddle transaction: what was really paid, and in which currency
const paymentSchema = new mongoose.Schema(
  {
    env,
    transactionId: { type: String, required: true, unique: true },
    customerId: { type: String },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    courseKeys: { type: [String], default: [] },
    total: { type: String }, // in the currency's smallest unit, exactly as Paddle sent it
    currency: { type: String },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

export const CoursePrice = mongoose.model("CoursePrice", coursePriceSchema);
export const Payment = mongoose.model("Payment", paymentSchema);
