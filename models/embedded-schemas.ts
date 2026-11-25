import { Schema } from "mongoose";

export const variantSchema = new Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

export const modifierSchema = variantSchema;

export const positionSchema = new Schema(
  {
    column: { type: Number, required: true },
    row: { type: Number, required: true },
  },
  { _id: false },
);

export const reservationSchema = new Schema(
  { guestName: String, guests: Number, time: String },
  { _id: false },
);

export const orderLineSchema = new Schema(
  {
    id: String,
    menuItemId: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    note: String,
    variant: { type: variantSchema, default: undefined },
    modifiers: { type: [modifierSchema], default: undefined },
  },
  { _id: false },
);
