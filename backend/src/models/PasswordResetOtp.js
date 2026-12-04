import mongoose from "mongoose";

const passwordResetOtpSchema = new mongoose.Schema(
  {
    // Only the SHA-256 hash of the six-digit code is stored.
    otpHash: {
      type: String,
      required: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    attempts: {
      type: Number,
      default: 0
    },

    usedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: "password_reset_otps"
  }
);

// MongoDB removes expired codes automatically (TTL index).
passwordResetOtpSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export const PasswordResetOtp = mongoose.model(
  "PasswordResetOtp",
  passwordResetOtpSchema
);
