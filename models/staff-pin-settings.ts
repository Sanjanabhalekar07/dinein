import mongoose, { Schema } from "mongoose";

const staffPinSettingsSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    rolePins: {
      Manager: { type: String, required: true, select: false },
      Cashier: { type: String, required: true, select: false },
      Waiter: { type: String, required: true, select: false },
      Kitchen: { type: String, required: true, select: false },
    },
  },
  { timestamps: true },
);

const StaffPinSettings = mongoose.models.StaffPinSettings ?? mongoose.model("StaffPinSettings", staffPinSettingsSchema);
export default StaffPinSettings;
