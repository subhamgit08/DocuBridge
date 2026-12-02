import dotenv from "dotenv";

dotenv.config();

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  appName: process.env.APP_NAME || "DocuBridge",

  pdfStoragePath:
    process.env.PDF_STORAGE_PATH || "./storage/generated"
};

export default config;
