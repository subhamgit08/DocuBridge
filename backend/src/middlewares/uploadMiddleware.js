import multer from "multer";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

const uploadDirectory = path.resolve("storage/uploads");

// Ensure upload directory exists
fs.mkdirSync(uploadDirectory, {
  recursive: true
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueName = `${randomUUID()}.pdf`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const isPDF =
    file.mimetype === "application/pdf" &&
    path.extname(file.originalname).toLowerCase() === ".pdf";

  if (!isPDF) {
    return cb(new Error("Only PDF files are allowed"));
  }

  cb(null, true);
};

const upload = multer({
  storage,

  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
    files: 1
  },

  fileFilter
});

export const uploadPDF = upload.single("pdf");
