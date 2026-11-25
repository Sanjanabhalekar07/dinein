import mongoose, { Schema } from "mongoose";

const inventoryMovementSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    id: { type: String, required: true },
    menuItemId: { type: String, required: true },
    itemName: { type: String, required: true },
    quantity: { type: Number, required: true },
    reason: { type: String, enum: ["restock", "sale", "cancellation"], required: true },
    orderId: String,
    createdAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "inventorymovements" },
);
inventoryMovementSchema.index({ ownerId: 1, id: 1 }, { unique: true });
inventoryMovementSchema.index({ ownerId: 1, menuItemId: 1, createdAt: -1 });

const InventoryMovement = mongoose.models.InventoryMovement ?? mongoose.model("InventoryMovement", inventoryMovementSchema);
export default InventoryMovement;
