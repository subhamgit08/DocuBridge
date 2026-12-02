import fs from "fs";

import {
  documentSchema
} from "../services/generation/documentSchema.js";

import {
  generatePDF
} from "../services/generation/pdfGenerator.js";

import {
  extractKeyValuePairs
} from "../services/extraction/extractionService.js";

// Existing JSON -> PDF functionality
export const generateDocument = async (req, res, next) => {
  try {
    const validation = documentSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid document data",
        errors: validation.error.issues
      });
    }

    const result = await generatePDF(validation.data);

    res.download(
      result.filePath,
      result.fileName,
      (error) => {
        if (error) {
          console.error("PDF download error:", error.message);
        }
      }
    );

  } catch (error) {
    next(error);
  }
};


// New PDF -> JSON functionality
export const extractDocument = async (req, res, next) => {
  let filePath;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file"
      });
    }

    filePath = req.file.path;

    const result = await extractKeyValuePairs(filePath);

    return res.status(200).json({
      success: true,
      message: "Document extracted successfully",
      result
    });

  } catch (error) {
    next(error);

  } finally {
    if (filePath) {
      await fs.promises.unlink(filePath).catch(err => {
        console.error("Temporary file cleanup failed:", err.message);
      });
    }
  }
};
