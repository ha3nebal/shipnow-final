
import mongoose from "mongoose";
import {
  ALLOWED_FILE_TYPES,
  UPLOAD_TYPES
} from "../constants/index.js";

const uploadSchema = new mongoose.Schema(
  {
    original_name: {
      type: String,
      required: true,
      trim: true
    },

    stored_name: {
      type: String,
      required: true,
      unique: true
    },

    storage_path: {
      type: String,
      required: true
    },

    mime_type: {
      type: String,
      required: true,
      enum: ALLOWED_FILE_TYPES
    },

    size: {
      type: Number,
      required: true,
      min: 1
    },

    upload_type: {
      type: String,
      required: true,
      enum: Object.values(UPLOAD_TYPES)
    },

    uploaded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    related_model: {
      type: String,
      required: true,
      enum: ["User", "Shipment"]
    },

    related_id: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "related_model"
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

uploadSchema.index({ related_model: 1, related_id: 1 });

const Upload =
  mongoose.models.Upload || mongoose.model("Upload", uploadSchema);

export default Upload;
