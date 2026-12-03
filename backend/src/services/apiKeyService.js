import {
  createHash,
  randomBytes,
  timingSafeEqual
} from "crypto";

import { ApiKey } from "../models/ApiKey.js";
import { User } from "../models/User.js";
import { isDatabaseReady } from "../config/database.js";

const hashSecret = (secret) =>
  createHash("sha256").update(secret).digest("hex");

const toSummary = (key) => ({
  keyId: key.keyId,
  name: key.name,
  createdAt: key.createdAt,
  lastUsedAt: key.lastUsedAt,
  revokedAt: key.revokedAt
});

const createServiceError = (message, statusCode, code) => {
  const error = new Error(message);

  error.statusCode = statusCode;
  error.code = code;

  return error;
};

export const assertKeyStoreAvailable = () => {
  if (!isDatabaseReady()) {
    throw createServiceError(
      "API key service is unavailable because MongoDB is not configured",
      503,
      "KEY_SERVICE_UNAVAILABLE"
    );
  }
};

export const createApiKey = async (userId, name) => {
  assertKeyStoreAvailable();

  const keyId = `db_live_${randomBytes(12).toString("hex")}`;
  const secret = `dbsk_${randomBytes(32).toString("base64url")}`;

  const record = await ApiKey.create({
    keyId,
    name,
    owner: userId,
    secretHash: hashSecret(secret)
  });

  await User.updateOne(
    { _id: userId },
    { $push: { apiKeys: record._id } }
  );

  return {
    ...toSummary(record),
    secret
  };
};

export const listApiKeys = async (userId) => {
  assertKeyStoreAvailable();

  const keys = await ApiKey.find({ owner: userId })
    .sort({ createdAt: -1 })
    .lean();

  return keys.map(toSummary);
};

export const revokeApiKey = async (userId, keyId) => {
  assertKeyStoreAvailable();

  const key = await ApiKey.findOneAndUpdate(
    {
      keyId,
      owner: userId,
      revokedAt: null
    },
    {
      $set: { revokedAt: new Date() }
    },
    {
      new: true
    }
  );

  if (!key) {
    throw createServiceError(
      "API key not found or already revoked",
      404,
      "KEY_NOT_FOUND"
    );
  }

  return toSummary(key);
};

export const verifyApiKey = async (keyId, secret) => {
  const key = await ApiKey.findOne({ keyId });

  if (!key) {
    return { ok: false, reason: "invalid" };
  }

  if (key.revokedAt) {
    return { ok: false, reason: "revoked" };
  }

  const providedHash = Buffer.from(hashSecret(secret), "hex");
  const storedHash = Buffer.from(key.secretHash, "hex");

  const matches =
    providedHash.length === storedHash.length &&
    timingSafeEqual(providedHash, storedHash);

  if (!matches) {
    return { ok: false, reason: "invalid" };
  }

  const now = Date.now();
  const lastUsedAt = key.lastUsedAt?.getTime() || 0;

  // Avoid a database write on every single request.
  if (now - lastUsedAt > 60_000) {
    ApiKey.updateOne(
      { _id: key._id },
      { $set: { lastUsedAt: new Date(now) } }
    ).catch((error) => {
      console.error("Failed to update API key lastUsedAt:", error.message);
    });
  }

  return { ok: true, key: toSummary(key) };
};
