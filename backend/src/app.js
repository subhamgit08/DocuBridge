import express from "express";
import cors from "cors";
import helmet from "helmet";
import documentRoutes from "./routes/documentRoutes.js";

const app = express();

// Security headers
app.use(helmet());

// CORS
app.use(cors());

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

// Document generation routes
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

  if (err.message === "Only PDF files are allowed") {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

export default app;
