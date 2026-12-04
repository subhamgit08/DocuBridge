import dotenv from "dotenv";

dotenv.config({ quiet: true });

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  appName: process.env.APP_NAME || "DocuBridge",

  pdfStoragePath:
    process.env.PDF_STORAGE_PATH || "./storage/generated",

  mongoUri: process.env.MONGODB_URI?.trim() || "",
  mongoDbName: process.env.MONGODB_DB_NAME?.trim() || "docubridge",

  apiKeyAuthEnabled:
    String(process.env.API_KEY_AUTH_ENABLED).toLowerCase() === "true",

  sessionTtlMs:
    (Number(process.env.SESSION_TTL_DAYS) > 0
      ? Number(process.env.SESSION_TTL_DAYS)
      : 7) *
    24 *
    60 *
    60 *
    1000,

  corsOrigin: process.env.CORS_ORIGIN?.trim() || "*",

  // Where the browser app lives; used for OAuth callbacks.
  frontendUrl: (
    process.env.FRONTEND_URL?.trim() || "http://localhost:5173"
  ).replace(/\/+$/, ""),

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID?.trim() || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || "",
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      "http://localhost:5000/api/v1/auth/google/callback"
  },

  // One-time password lifetime for password resets.
  passwordResetTtlMs:
    (Number(process.env.PASSWORD_RESET_TTL_MINUTES) > 0
      ? Number(process.env.PASSWORD_RESET_TTL_MINUTES)
      : 10) *
    60 *
    1000,

  passwordResetMaxAttempts: 5
};

export default config;
