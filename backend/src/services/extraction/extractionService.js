import fs from "fs";

import { extractPDFText } from "./pdfTextExtractor.js";
import { extractPDFUsingOCR } from "./pdfOCRExtractor.js";
import { analyzePages } from "./layoutAnalyzer.js";
import { matchKeyValuePairs } from "./keyValueMatcher.js";

const isPDFFile = async (filePath) => {
  const handle = await fs.promises.open(filePath, "r");

  try {
    const buffer = Buffer.alloc(1024);

    const { bytesRead } = await handle.read(
      buffer,
      0,
      buffer.length,
      0
    );

    return buffer
      .subarray(0, bytesRead)
      .includes(Buffer.from("%PDF-"));

  } finally {
    await handle.close();
  }
};

const hasMeaningfulText = (elements) => {
  const text = elements
    .map(item => item.text)
    .join(" ")
    .trim();

  return text.replace(/\s/g, "").length >= 10;
};

export const extractKeyValuePairs = async (filePath) => {
  if (!(await isPDFFile(filePath))) {
    throw new Error("Invalid PDF file signature");
  }

  // Step 1: Try native PDF text extraction
  const textResult = await extractPDFText(filePath);

  // Step 2: OCR the document for scanned pages
  const pagesNeedingOCR = textResult.pages.filter(
    page => !hasMeaningfulText(page.elements)
  );

  let finalPages = [...textResult.pages];
  let extractionMethod = "pdf-text";

  if (pagesNeedingOCR.length > 0) {
    const ocrResult = await extractPDFUsingOCR(filePath);

    finalPages = textResult.pages.map((page, index) => {
      if (hasMeaningfulText(page.elements)) {
        return page;
      }

      const ocrPage = ocrResult.pages[index];

      return {
        ...page,
        elements: ocrPage?.elements || []
      };
    });

    extractionMethod = textResult.pages.every(
      page => !hasMeaningfulText(page.elements)
    )
      ? "ocr"
      : "mixed";
  }

  // Step 3: Analyze page layouts
  const analyzedPages = analyzePages(finalPages);

  // Step 4: Match keys and values
  const keyValuePairs = matchKeyValuePairs(analyzedPages);

  return {
    extractionMethod,
    totalPages: finalPages.length,
    totalPairs: keyValuePairs.length,
    data: keyValuePairs
  };
};
