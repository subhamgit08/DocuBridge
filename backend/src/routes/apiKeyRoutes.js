import express from "express";

import {
  createKey,
  listKeys,
  revokeKey
} from "../controllers/apiKeyController.js";

import { requireSession } from "../middlewares/requireSession.js";

const router = express.Router();

router.use(requireSession);

router.post("/", createKey);
router.get("/", listKeys);
router.delete("/:keyId", revokeKey);

export default router;
