import {
  createHash,
  randomInt,
  timingSafeEqual
} from "crypto";

import config from "../config/config.js";
import { PasswordResetOtp } from "../models/PasswordResetOtp.js";
import { Session } from "../models/Session.js";
import { User } from "../models/User.js";
import { assertAuthStoreAvailable } from "./authService.js";
import { hashPassword } from "./passwordService.js";

const hashOtp = (otp) =>
  createHash("sha256").update(otp).digest("hex");

const hashesMatch = (leftHex, rightHex) => {
  const left = Buffer.from(leftHex, "hex");
  const right = Buffer.from(rightHex, "hex");

  return (
    left.length === right.length && timingSafeEqual(left, right)
  );
};

const createServiceError = (message, statusCode, code) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;

  return error;
};

const invalidOtpError = () =>
  createServiceError(
    "That reset code is invalid or has expired",
    400,
    "INVALID_RESET_OTP"
  );

const generateOtp = () =>
  String(randomInt(0, 1_000_000)).padStart(6, "0");

export const createPasswordReset = async (email) => {
  assertAuthStoreAvailable();

  const user = await User.findOne({ email });

  if (!user) {
    return null;
  }

  const otp = generateOtp();

  // One active code per account.
  await PasswordResetOtp.deleteMany({ userId: user._id });

  await PasswordResetOtp.create({
    otpHash: hashOtp(otp),
    userId: user._id,
    expiresAt: new Date(Date.now() + config.passwordResetTtlMs)
  });

  return {
    otp,
    user,
    expiresInMinutes: Math.round(config.passwordResetTtlMs / 60000)
  };
};

export const resetPasswordWithOtp = async ({
  email,
  otp,
  password
}) => {
  assertAuthStoreAvailable();

  const user = await User.findOne({ email });

  if (!user) {
    throw invalidOtpError();
  }

  const record = await PasswordResetOtp.findOne({
    userId: user._id,
    usedAt: null
  }).sort({ createdAt: -1 });

  if (!record || record.expiresAt.getTime() <= Date.now()) {
    throw invalidOtpError();
  }

  if (record.attempts >= config.passwordResetMaxAttempts) {
    throw createServiceError(
      "Too many incorrect attempts. Request a new reset code",
      429,
      "RESET_ATTEMPTS_EXCEEDED"
    );
  }

  if (!hashesMatch(record.otpHash, hashOtp(otp))) {
    record.attempts += 1;
    await record.save();

    throw invalidOtpError();
  }

  user.passwordHash = await hashPassword(password);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  await PasswordResetOtp.deleteMany({
    userId: user._id,
    _id: { $ne: record._id }
  });

  // A reset signs out every existing session for the account.
  await Session.deleteMany({ userId: user._id });

  return user;
};
