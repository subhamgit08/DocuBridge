
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import config from "../../config/config.js";

const PAGE = {
  width: 595.28,
  height: 841.89,
  margin: 50,
  topContent: 155,
  bottomContent: 95
};

const drawHeader = (doc, documentInfo) => {
  const { companyName, title, subtitle } = documentInfo;

  doc.save();

  doc
    .font("Helvetica-Bold")
    .fontSize(17)
    .text(companyName, PAGE.margin, 45, {
      width: PAGE.width - PAGE.margin * 2,
      align: "center"
    });

  doc
    .font("Helvetica-Bold")
    .fontSize(13)
    .text(title, PAGE.margin, 78, {
      width: PAGE.width - PAGE.margin * 2,
      align: "center"
    });

  if (subtitle) {
    doc
      .font("Helvetica")
      .fontSize(10)
      .text(subtitle, PAGE.margin, 101, {
        width: PAGE.width - PAGE.margin * 2,
        align: "center"
      });
  }

  doc
    .moveTo(PAGE.margin, 130)
    .lineTo(PAGE.width - PAGE.margin, 130)
    .stroke();

  doc.restore();

  // Content always begins below header
  doc.y = PAGE.topContent;
};

const drawFooter = (doc, documentInfo, pageNumber, totalPages) => {
  const footerY = PAGE.height - 65;

  doc.save();

  // Footer separator
  doc
    .moveTo(PAGE.margin, footerY - 15)
    .lineTo(PAGE.width - PAGE.margin, footerY - 15)
    .stroke();

  // Footer text
  if (documentInfo.footerText) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .text(documentInfo.footerText, PAGE.margin, footerY, {
        width: 350,
        height: 20,
        lineBreak: false
      });
  }

  // Page numbering
  doc
    .font("Helvetica")
    .fontSize(9)
    .text(
      `Page ${pageNumber} of ${totalPages}`,
      PAGE.width - 140,
      footerY,
      {
        width: 90,
        height: 20,
        align: "right",
        lineBreak: false
      }
    );

  doc.restore();
};

export const generatePDF = async (payload) => {
  const outputDirectory = path.resolve(config.pdfStoragePath);

  await fs.promises.mkdir(outputDirectory, {
    recursive: true
  });

  const documentId = randomUUID();
  const fileName = `${documentId}.pdf`;
  const filePath = path.join(outputDirectory, fileName);

  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: PAGE.topContent,
      bottom: PAGE.bottomContent,
      left: PAGE.margin,
      right: PAGE.margin
    },
    bufferPages: true
  });

  const stream = fs.createWriteStream(filePath);

  doc.pipe(stream);

  // First page header
  drawHeader(doc, payload.document);

  // Header on subsequent pages
  doc.on("pageAdded", () => {
    drawHeader(doc, payload.document);
  });

  const keyWidth = 205;
  const gap = 20;

  const valueWidth =
    PAGE.width - PAGE.margin * 2 - keyWidth - gap;

  const keyX = PAGE.margin;
  const valueX = keyX + keyWidth + gap;

  const rowSpacing = 12;
  const minRowHeight = 28;

  for (const item of payload.data) {
    const key = String(item.key);
    const value = String(item.value);

    doc.font("Helvetica-Bold").fontSize(11);

    const keyHeight = doc.heightOfString(key, {
      width: keyWidth
    });

    doc.font("Helvetica").fontSize(11);

    const valueHeight = doc.heightOfString(value, {
      width: valueWidth
    });

    const rowHeight = Math.max(
      keyHeight,
      valueHeight,
      minRowHeight
    );

    // Start a new page if the row doesn't fit
    if (
      doc.y + rowHeight >
      PAGE.height - PAGE.bottomContent
    ) {
      doc.addPage();
    }

    const currentY = doc.y;

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .text(key, keyX, currentY, {
        width: keyWidth
      });

    doc
      .font("Helvetica")
      .fontSize(11)
      .text(value, valueX, currentY, {
        width: valueWidth
      });

    doc.y = currentY + rowHeight + rowSpacing;
  }

  // Capture the number of pages before drawing footers
  const range = doc.bufferedPageRange();
  const totalPages = range.count;

  // Draw footer on each existing page
  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(range.start + i);

    drawFooter(
      doc,
      payload.document,
      i + 1,
      totalPages
    );
  }

  // Finish writing the PDF
  doc.end();

  await new Promise((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
    doc.on("error", reject);
  });

  return {
    documentId,
    fileName,
    filePath
  };
};
