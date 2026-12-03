import { isDatabaseReady } from "../config/database.js";
import {
  readSessionToken,
  resolveSession
} from "../services/sessionService.js";

export const requireSession = async (req, res, next) => {
  if (!isDatabaseReady()) {
    return res.status(503).json({
      success: false,
      code: "AUTH_UNAVAILABLE",
      message:
        "User accounts are unavailable because MongoDB is not configured."
    });
  }

  try {
    const session = await resolveSession(
      readSessionToken(req)
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        message: "Sign in to continue."
      });
    }

    req.userId = session.userId.toString();
    req.sessionRecord = session;

    return next();

  } catch (error) {
    return next(error);
  }
};
