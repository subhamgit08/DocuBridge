// import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

// export const extractPDFText = async (filePath) => {
//   const loadingTask = pdfjsLib.getDocument({
//     url: filePath
//   });

//   const pdf = await loadingTask.promise;

//   const pages = [];

//   for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
//     const page = await pdf.getPage(pageNumber);

//     const textContent = await page.getTextContent();

//     const viewport = page.getViewport({
//       scale: 1
//     });

//     const elements = textContent.items
//       .filter(item => item.str && item.str.trim())
//       .map(item => {
//         const transform = item.transform;

//         const x = transform[4];
//         const y = transform[5];

//         const height = Math.abs(transform[3]) || item.height || 10;
//         const width = item.width || 0;

//         return {
//           text: item.str.trim(),

//           x,
//           y,

//           width,
//           height,

//           right: x + width,
//           bottom: y - height
//         };
//       });

//     pages.push({
//       pageNumber,
//       width: viewport.width,
//       height: viewport.height,
//       elements
//     });
//   }

//   return {
//     totalPages: pdf.numPages,
//     pages
//   };
// };





import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const standardFontDataPath = path.resolve(
  currentDirectory,
  "../../../../node_modules/pdfjs-dist/standard_fonts"
);

// Convert the Windows/Linux filesystem path into a valid file URL.
const standardFontDataUrl =
  pathToFileURL(standardFontDataPath + path.sep).href;

export const extractPDFText = async (filePath) => {
  const fileBuffer = await fs.promises.readFile(filePath);

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(fileBuffer),
    standardFontDataUrl,
    useSystemFonts: true
  });

  try {
    const pdf = await loadingTask.promise;
    const pages = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const viewport = page.getViewport({ scale: 1 });

      const elements = textContent.items
        .filter(item => item.str?.trim())
        .map(item => {
          const transform = item.transform;
          const x = transform[4];
          const y = transform[5];
          const width = item.width || 0;
          const height = item.height || 10;

          return {
            text: item.str.trim(),
            x,
            y,
            width,
            height,
            right: x + width,
            bottom: y - height
          };
        });

      pages.push({
        pageNumber,
        width: viewport.width,
        height: viewport.height,
        elements
      });

      page.cleanup();
    }

    return {
      totalPages: pdf.numPages,
      pages
    };
  } finally {
    await loadingTask.destroy();
  }
};


