import express from "express";
import cors from "cors";
import helmet from "helmet";

import config from "./config/config.js";
import authRoutes from "./routes/authRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import apiKeyRoutes from "./routes/apiKeyRoutes.js";

const app = express();

// Required for secure session cookies behind a reverse proxy.
if (config.nodeEnv === "production") {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin:
      config.corsOrigin === "*"
        ? true
        : config.corsOrigin.split(",").map(origin => origin.trim()),
    credentials: true,
    exposedHeaders: ["Content-Disposition"]
  })
);

// JSON request parsing
app.use(express.json({ limit: "2mb" }));

// URL encoded data
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "DocuBridge API is running"
  });
});

// User accounts and sessions
app.use("/api/v1/auth", authRoutes);

// API key management
app.use("/api/v1/keys", apiKeyRoutes);

// Document generation / extraction routes
app.use("/api/v1/documents", documentRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      message: "PDF exceeds the maximum allowed size of 15 MB"
    });
  }

  if (err instanceof Error && err.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (
    err.message === "Only PDF files are allowed" ||
    err.message === "Invalid PDF file signature"
  ) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

export default app;
