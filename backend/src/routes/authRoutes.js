import express from "express";

import {
  forgotPassword,
  keyInfo,
  login,
  logout,
  me,
  resetPassword,
  signup
} from "../controllers/authController.js";

import {
  googleCallback,
  googleProviders,
  startGoogleAuth
} from "../controllers/googleAuthController.js";

import { apiKeyAuth } from "../middlewares/apiKeyAuth.js";
import { requireSession } from "../middlewares/requireSession.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/providers", googleProviders);
router.get("/google", startGoogleAuth);
router.get("/google/callback", googleCallback);
router.get("/key", apiKeyAuth, keyInfo);
router.get("/me", requireSession, me);

export default router;
