import mongoose, { Schema } from "mongoose";
import { positionSchema, reservationSchema } from "@/models/embedded-schemas";

const posTableSchema = new Schema(
  {
    ownerId: { type: String, required: true, index: true },
    id: { type: String, required: true },
    name: { type: String, required: true },
    seats: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ["available", "occupied", "reserved", "cleaning", "merged"], required: true },
    floorPosition: { type: positionSchema, default: undefined },
    guests: Number,
    reservation: { type: reservationSchema, default: undefined },
    mergedInto: String,
    mergedOrderIds: [String],
    mergedOriginalStatus: String,
    mergedOriginalGuests: Number,
    mergedBaseStatus: String,
    mergedBaseGuests: Number,
  },
  { timestamps: true, minimize: false, collection: "postables" },
);
posTableSchema.index({ ownerId: 1, id: 1 }, { unique: true });

const PosTable = mongoose.models.PosTable ?? mongoose.model("PosTable", posTableSchema);
export default PosTable;
