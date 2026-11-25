import mongoose, { Schema } from "mongoose";
import { orderLineSchema } from "@/models/embedded-schemas";

const posOrderSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    id: { type: String, required: true },
    tableId: { type: String, default: null },
    type: { type: String, enum: ["Dine in", "Takeaway", "Delivery"], required: true },
    deliveryDetails: { recipientName: String, phone: String, address: String },
    status: { type: String, enum: ["new", "preparing", "ready", "served", "paid", "cancelled"], required: true },
    items: { type: [orderLineSchema], required: true, default: [] },
    rounds: { type: [[orderLineSchema]], default: undefined },
    stockConsumedItems: { type: [orderLineSchema], default: undefined },
    lastFiredAt: String,
    createdAt: { type: Date, required: true },
    cancellationReason: String,
  },
  { timestamps: true, minimize: false, collection: "posorders" },
);
posOrderSchema.index({ ownerId: 1, id: 1 }, { unique: true });
posOrderSchema.index({ ownerId: 1, status: 1, createdAt: -1 });

const PosOrder = mongoose.models.PosOrder ?? mongoose.model("PosOrder", posOrderSchema);
export default PosOrder;
