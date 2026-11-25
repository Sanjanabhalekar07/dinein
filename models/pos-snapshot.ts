import mongoose, { Schema } from "mongoose";

const posSnapshotSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);

const PosSnapshot =
  mongoose.models.PosSnapshot ?? mongoose.model("PosSnapshot", posSnapshotSchema);

export default PosSnapshot;
