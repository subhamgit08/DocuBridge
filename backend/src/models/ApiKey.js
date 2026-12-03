import mongoose from "mongoose";

const apiKeySchema = new mongoose.Schema(
  {
    keyId: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    // The account that owns this key pair.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // Only the SHA-256 hash of the secret is stored.
    secretHash: {
      type: String,
      required: true
    },

    lastUsedAt: {
      type: Date,
      default: null
    },

    revokedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const ApiKey = mongoose.model("ApiKey", apiKeySchema);
