import { createHash, randomBytes } from "crypto";

import config from "../config/config.js";
import { Session } from "../models/Session.js";

export const SESSION_COOKIE_NAME = "db_session";

const hashToken = (token) =>
  createHash("sha256").update(token).digest("hex");

const baseCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.nodeEnv === "production",
  path: "/"
};

export const readSessionToken = (req) => {
  const header = req.headers.cookie;

  if (!header) {
    return null;
  }

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1) {
      continue;
    }

    const name = part.slice(0, separator).trim();

    if (name !== SESSION_COOKIE_NAME) {
      continue;
    }

    const raw = part.slice(separator + 1).trim();

    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  return null;
};

export const startSession = async (req, res, userId) => {
  const token = `sess_${randomBytes(32).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + config.sessionTtlMs);

  await Session.create({
    tokenHash: hashToken(token),
    userId,
    userAgent: (req.get("user-agent") || "").slice(0, 300),
    ip: (req.ip || "").slice(0, 64),
    expiresAt
  });

  res.cookie(SESSION_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: config.sessionTtlMs
  });

  return expiresAt;
};

export const resolveSession = async (token) => {
  if (!token) {
    return null;
  }

  return Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() }
  }).lean();
};

export const endSession = async (req, res) => {
  const token = readSessionToken(req);

  if (token) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }

  res.clearCookie(SESSION_COOKIE_NAME, baseCookieOptions);
};
