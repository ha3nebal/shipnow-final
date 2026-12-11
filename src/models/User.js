
import mongoose from "mongoose";
import { USER_ROLES } from "../constants/index.js";

const userSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: 80
    },

    last_name: {
      type: String,
      required: [true, "El apellido es obligatorio"],
      trim: true,
      maxlength: 80
    },

    email: {
      type: String,
      required: [true, "El correo electrónico es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 150,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Correo electrónico inválido"]
    },

    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      select: false
    },

    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.USER
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 25
    },

    active: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);


const User =
  mongoose.models.User || mongoose.model("User", userSchema);

export default User;
