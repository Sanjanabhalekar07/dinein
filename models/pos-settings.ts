import mongoose, { Schema } from "mongoose";

const posSettingsSchema = new Schema(
  {
    ownerId: { type: String, required: true, unique: true },
    categories: { type: [String], required: true, default: [] },
    unavailableMenuIds: { type: [String], required: true, default: [] },
  },
  { timestamps: true, collection: "possettings" },
);

const PosSettings = mongoose.models.PosSettings ?? mongoose.model("PosSettings", posSettingsSchema);
export default PosSettings;
