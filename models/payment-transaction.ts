import mongoose, { Schema } from "mongoose";

const paymentTransactionSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    id: { type: String, required: true },
    orderId: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ["Cash", "Card", "UPI"], required: true },
    createdAt: { type: Date, required: true },
    splitLabel: String,
  },
  { timestamps: true, collection: "paymenttransactions" },
);
paymentTransactionSchema.index({ ownerId: 1, id: 1 }, { unique: true });
paymentTransactionSchema.index({ ownerId: 1, createdAt: -1 });

const PaymentTransaction = mongoose.models.PaymentTransaction ?? mongoose.model("PaymentTransaction", paymentTransactionSchema);
export default PaymentTransaction;
