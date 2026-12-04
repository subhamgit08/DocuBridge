import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254
    },

    // Only the scrypt salt + hash is stored, never the raw password.
    // Accounts created through Google start without a password.
    passwordHash: {
      type: String,
      default: null,
      select: false
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    apiKeys: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ApiKey"
      }
    ],

    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt
});

export const User = mongoose.model("User", userSchema);
