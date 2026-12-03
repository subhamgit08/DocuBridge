import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    // Only the SHA-256 hash of the session token is stored.
    tokenHash: {
      type: String,
      required: true,
      unique: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    userAgent: {
      type: String,
      default: "",
      maxlength: 300
    },

    ip: {
      type: String,
      default: "",
      maxlength: 64
    },

    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true
  }
);

// MongoDB removes expired sessions automatically (TTL index).
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model("Session", sessionSchema);
