import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

const existingUserModel = mongoose.models.User;
if (existingUserModel && (existingUserModel.schema.path("pinHash") || existingUserModel.schema.path("role"))) {
  mongoose.deleteModel("User");
}

const User = mongoose.models.User ?? mongoose.model("User", userSchema);
export default User;
