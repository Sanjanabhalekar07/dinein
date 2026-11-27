import mongoose, { Schema } from "mongoose";
import { modifierSchema, variantSchema } from "@/models/embedded-schemas";

const menuItemSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    emoji: { type: String, required: true },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    color: { type: String, required: true },
    popular: Boolean,
    variants: { type: [variantSchema], default: undefined },
    modifiers: { type: [modifierSchema], default: undefined },
    stockCount: { type: Number, min: 0 },
    lowStockThreshold: { type: Number, min: 0 },
  },
  { timestamps: true, minimize: false, collection: "menuitems" },
);
menuItemSchema.index({ ownerId: 1, id: 1 }, { unique: true });
menuItemSchema.index({ ownerId: 1, category: 1 });

const MenuItem = mongoose.models.PosMenuItem ?? mongoose.model("PosMenuItem", menuItemSchema);
export default MenuItem;
