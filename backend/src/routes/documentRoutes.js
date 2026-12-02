import express from "express";

import {
  generateDocument,
  extractDocument
} from "../controllers/documentController.js";

import {
  uploadPDF
} from "../middlewares/uploadMiddleware.js";

const router = express.Router();

// JSON -> PDF
router.post("/generate", generateDocument);

// PDF -> JSON
router.post(
  "/extract",
  uploadPDF,
  extractDocument
);

export default router;
