
import mongoose from "mongoose";
import { SHIPMENT_STATUS } from "../constants/index.js";

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    region: {
      type: String,
      required: true,
      trim: true
    },

    postal_code: {
      type: String,
      trim: true
    },

    country: {
      type: String,
      default: "Chile",
      trim: true
    }
  },
  { _id: false }
);

const trackingEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(SHIPMENT_STATUS),
      required: true
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300
    },

    location: {
      type: String,
      trim: true
    },

    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    date: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const shipmentSchema = new mongoose.Schema(
  {
    tracking_number: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    sender: {
      type: contactSchema,
      required: true
    },

    recipient: {
      type: contactSchema,
      required: true
    },

    package: {
      description: {
        type: String,
        required: true,
        trim: true
      },

      weight_kg: {
        type: Number,
        required: true,
        min: 0.01
      }
    },

    status: {
      type: String,
      enum: Object.values(SHIPMENT_STATUS),
      default: SHIPMENT_STATUS.PENDING
    },

    tracking_history: {
      type: [trackingEventSchema],
      default: []
    },

    delivery: {
      carrier: {
        type: String,
        trim: true
      },

      estimated_date: Date,

      delivered_at: Date,

      received_by: {
        type: String,
        trim: true
      },

      proof_of_delivery: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Upload"
      }
    },

    notes: {
      type: String,
      maxlength: 1000,
      trim: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

shipmentSchema.index({ user: 1, createdAt: -1 });
shipmentSchema.index({ status: 1 });

const Shipment =
  mongoose.models.Shipment ||
  mongoose.model("Shipment", shipmentSchema);

export default Shipment;
