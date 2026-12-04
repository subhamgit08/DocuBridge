import { randomBytes, timingSafeEqual } from "crypto";

import config from "../config/config.js";

export const GOOGLE_STATE_COOKIE = "db_oauth_state";
export const GOOGLE_REDIRECT_COOKIE = "db_oauth_redirect";

const STATE_TTL_MS = 10 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.nodeEnv === "production",
  path: "/"
};

export const isGoogleConfigured = () =>
  Boolean(
    config.google.clientId &&
      config.google.clientSecret &&
      config.google.redirectUri
  );

const readCookie = (req, name) => {
  const header = req.headers.cookie;

  if (!header) {
    return null;
  }

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1) {
      continue;
    }

    if (part.slice(0, separator).trim() !== name) {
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

export const sanitizeRedirectPath = (value) => {
  if (typeof value !== "string") {
    return "/keys";
  }

  const path = value.trim();

  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\")
  ) {
    return "/keys";
  }

  return path;
};

export const startOAuthCookies = (res, redirectPath) => {
  const state = randomBytes(24).toString("base64url");

  res.cookie(GOOGLE_STATE_COOKIE, state, {
    ...cookieOptions,
    maxAge: STATE_TTL_MS
  });

  res.cookie(GOOGLE_REDIRECT_COOKIE, sanitizeRedirectPath(redirectPath), {
    ...cookieOptions,
    maxAge: STATE_TTL_MS
  });

  return state;
};

export const readOAuthRedirect = (req) =>
  sanitizeRedirectPath(readCookie(req, GOOGLE_REDIRECT_COOKIE));

export const clearOAuthCookies = (res) => {
  res.clearCookie(GOOGLE_STATE_COOKIE, cookieOptions);
  res.clearCookie(GOOGLE_REDIRECT_COOKIE, cookieOptions);
};

export const verifyOAuthState = (req, state) => {
  const cookieState = readCookie(req, GOOGLE_STATE_COOKIE);

  if (typeof state !== "string" || !cookieState) {
    return false;
  }

  const expected = Buffer.from(cookieState);
  const received = Buffer.from(state);

  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
};

export const buildGoogleAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account"
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

const exchangeCodeForToken = async (code) => {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      code,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: config.google.redirectUri,
      grant_type: "authorization_code"
    })
  });

  if (!response.ok) {
    throw new Error(`Google token exchange failed (${response.status})`);
  }

  return response.json();
};

const fetchGoogleProfile = async (accessToken) => {
  const response = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  );

  if (!response.ok) {
    throw new Error(
      `Google profile request failed (${response.status})`
    );
  }

  return response.json();
};

export const resolveGoogleProfile = async (code) => {
  const tokens = await exchangeCodeForToken(code);

  if (!tokens?.access_token) {
    throw new Error("Google did not return an access token");
  }

  const profile = await fetchGoogleProfile(tokens.access_token);

  if (!profile?.sub || !profile?.email) {
    throw new Error("Google profile is missing an id or email");
  }

  if (profile.email_verified === false) {
    throw new Error("Google account email is not verified");
  }

  return {
    googleId: String(profile.sub),
    email: String(profile.email).trim().toLowerCase(),
    name: typeof profile.name === "string" ? profile.name : ""
  };
};
