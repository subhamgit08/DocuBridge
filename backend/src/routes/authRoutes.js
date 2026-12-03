import express from "express";

import {
  login,
  logout,
  me,
  signup
} from "../controllers/authController.js";

import { requireSession } from "../middlewares/requireSession.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireSession, me);

export default router;
