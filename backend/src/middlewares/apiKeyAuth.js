import config from "../config/config.js";
import { isDatabaseReady } from "../config/database.js";
import { verifyApiKey } from "../services/apiKeyService.js";

export const apiKeyAuth = async (req, res, next) => {
  if (!config.apiKeyAuthEnabled) {
    return next();
  }

  if (!isDatabaseReady()) {
    return res.status(503).json({
      success: false,
      code: "AUTH_UNAVAILABLE",
      message:
        "API key authentication is enabled but MongoDB is not configured. Set MONGODB_URI in .env or disable API_KEY_AUTH_ENABLED."
    });
  }

  const keyId = req.header("x-api-key");
  const secret = req.header("x-api-secret");

  if (!keyId || !secret) {
    return res.status(401).json({
      success: false,
      code: "MISSING_CREDENTIALS",
      message:
        "Missing credentials. Send both x-api-key and x-api-secret headers."
    });
  }

  try {
    const result = await verifyApiKey(keyId, secret);

    if (!result.ok) {
      const revoked = result.reason === "revoked";

      return res.status(revoked ? 403 : 401).json({
        success: false,
        code: revoked ? "KEY_REVOKED" : "INVALID_CREDENTIALS",
        message: revoked
          ? "This API key has been revoked."
          : "Invalid API key or secret."
      });
    }

    req.apiKey = result.key;

    return next();

  } catch (error) {
    return next(error);
  }
};
