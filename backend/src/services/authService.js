import { randomBytes } from "crypto";

import { isDatabaseReady } from "../config/database.js";
import { ApiKey } from "../models/ApiKey.js";
import { User, toPublicUser } from "../models/User.js";
import { hashPassword, verifyPassword } from "./passwordService.js";

const createServiceError = (message, statusCode, code) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;

  return error;
};

// Verifying against a dummy hash keeps the "unknown email" and
// "wrong password" code paths similar in cost.
const dummyHash = await hashPassword(
  randomBytes(16).toString("hex")
);

export const assertAuthStoreAvailable = () => {
  if (!isDatabaseReady()) {
    throw createServiceError(
      "User accounts are unavailable because MongoDB is not configured",
      503,
      "AUTH_UNAVAILABLE"
    );
  }
};

export const registerUser = async ({ name, email, password }) => {
  assertAuthStoreAvailable();

  if (await User.exists({ email })) {
    throw createServiceError(
      "An account with this email already exists",
      409,
      "EMAIL_IN_USE"
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await User.create({
      name,
      email,
      passwordHash
    });

    return toPublicUser(user);

  } catch (error) {
    if (error?.code === 11000) {
      throw createServiceError(
        "An account with this email already exists",
        409,
        "EMAIL_IN_USE"
      );
    }

    throw error;
  }
};

export const authenticateUser = async ({ email, password }) => {
  assertAuthStoreAvailable();

  const user = await User.findOne({ email }).select(
    "+passwordHash"
  );

  const passwordMatches = await verifyPassword(
    password,
    user?.passwordHash ?? dummyHash
  );

  if (!user || !passwordMatches) {
    throw createServiceError(
      "Email or password is incorrect",
      401,
      "INVALID_LOGIN"
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  return toPublicUser(user);
};

export const authenticateGoogleUser = async ({
  googleId,
  email,
  name
}) => {
  assertAuthStoreAvailable();

  let user = await User.findOne({
    $or: [{ googleId }, { email }]
  });

  if (!user) {
    const displayName =
      (name || email.split("@")[0] || "DocuBridge user")
        .trim()
        .slice(0, 80) || "DocuBridge user";

    try {
      user = await User.create({
        name: displayName,
        email,
        googleId
      });
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }

      // A concurrent sign-in may have created the account first.
      user = await User.findOne({
        $or: [{ googleId }, { email }]
      });

      if (!user) {
        throw error;
      }
    }
  }

  if (user.googleId && user.googleId !== googleId) {
    throw createServiceError(
      "This email is already linked to a different Google account",
      409,
      "GOOGLE_ACCOUNT_MISMATCH"
    );
  }

  if (!user.googleId) {
    user.googleId = googleId;
  }

  user.lastLoginAt = new Date();
  await user.save();

  return toPublicUser(user);
};

export const getPublicUser = async (userId) => {
  assertAuthStoreAvailable();

  const user = await User.findById(userId);

  if (!user) {
    throw createServiceError(
      "Your session is no longer valid. Sign in again.",
      401,
      "AUTH_REQUIRED"
    );
  }

  const activeKeyCount = await ApiKey.countDocuments({
    owner: user._id,
    revokedAt: null
  });

  return {
    ...toPublicUser(user),
    apiKeyCount: activeKeyCount
  };
};
