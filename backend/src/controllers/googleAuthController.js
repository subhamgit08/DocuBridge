import config from "../config/config.js";
import { authenticateGoogleUser } from "../services/authService.js";
import {
  buildGoogleAuthUrl,
  clearOAuthCookies,
  isGoogleConfigured,
  readOAuthRedirect,
  resolveGoogleProfile,
  sanitizeRedirectPath,
  startOAuthCookies,
  verifyOAuthState
} from "../services/googleAuthService.js";
import { startSession } from "../services/sessionService.js";

const redirectToLogin = (res, reason) =>
  res.redirect(`${config.frontendUrl}/login?oauth=${reason}`);

export const googleProviders = (req, res) => {
  return res.status(200).json({
    success: true,
    providers: {
      google: isGoogleConfigured()
    }
  });
};

export const startGoogleAuth = (req, res) => {
  if (!isGoogleConfigured()) {
    return redirectToLogin(res, "unavailable");
  }

  const redirectPath = sanitizeRedirectPath(req.query.redirect);
  const state = startOAuthCookies(res, redirectPath);

  return res.redirect(buildGoogleAuthUrl(state));
};

export const googleCallback = async (req, res) => {
  const redirectPath = readOAuthRedirect(req);

  try {
    if (!isGoogleConfigured()) {
      clearOAuthCookies(res);
      return redirectToLogin(res, "unavailable");
    }

    if (req.query.error) {
      clearOAuthCookies(res);
      return redirectToLogin(res, "denied");
    }

    if (
      !verifyOAuthState(req, req.query.state) ||
      typeof req.query.code !== "string" ||
      !req.query.code
    ) {
      clearOAuthCookies(res);
      return redirectToLogin(res, "failed");
    }

    clearOAuthCookies(res);

    const profile = await resolveGoogleProfile(req.query.code);
    const user = await authenticateGoogleUser(profile);

    await startSession(req, res, user.id);

    return res.redirect(`${config.frontendUrl}${redirectPath}`);

  } catch (error) {
    clearOAuthCookies(res);
    console.error("Google sign-in failed:", error.message);

    const reason = /not verified/i.test(error.message)
      ? "unverified"
      : "failed";

    return redirectToLogin(res, reason);
  }
};
