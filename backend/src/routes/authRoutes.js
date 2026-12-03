import express from "express";

import {
  keyInfo,
  login,
  logout,
  me,
  signup
} from "../controllers/authController.js";

import { apiKeyAuth } from "../middlewares/apiKeyAuth.js";
import { requireSession } from "../middlewares/requireSession.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/key", apiKeyAuth, keyInfo);
router.get("/me", requireSession, me);

export default router;
