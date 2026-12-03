import express from "express";

import {
  generateDocument,
  extractDocument
} from "../controllers/documentController.js";

import {
  uploadPDF
} from "../middlewares/uploadMiddleware.js";

import { apiKeyAuth } from "../middlewares/apiKeyAuth.js";

const router = express.Router();

// JSON -> PDF
router.post(
  "/generate",
  apiKeyAuth,
  generateDocument
);

// PDF -> JSON
router.post(
  "/extract",
  apiKeyAuth,
  uploadPDF,
  extractDocument
);

export default router;
