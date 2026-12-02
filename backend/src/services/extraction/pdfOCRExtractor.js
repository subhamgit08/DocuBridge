// import { createWorker } from "tesseract.js";
// import { pdf } from "pdf-to-img";

// export const extractPDFUsingOCR = async (filePath) => {
//   const worker = await createWorker("eng");

//   try {
//     const document = await pdf(filePath, {
//       scale: 2
//     });

//     const pages = [];

//     let pageNumber = 0;

//     for await (const image of document) {
//       pageNumber++;

//       const result = await worker.recognize(image);

//       const words = result.data.words || [];

//       const elements = words
//         .filter(word => word.text?.trim())
//         .map(word => ({
//           text: word.text.trim(),

//           x: word.bbox.x0,
//           y: word.bbox.y0,

//           width: word.bbox.x1 - word.bbox.x0,
//           height: word.bbox.y1 - word.bbox.y0,

//           right: word.bbox.x1,
//           bottom: word.bbox.y1,

//           confidence: word.confidence / 100
//         }));

//       pages.push({
//         pageNumber,
//         width: image.width,
//         height: image.height,
//         elements
//       });
//     }

//     return {
//       totalPages: pages.length,
//       pages
//     };

//   } finally {
//     await worker.terminate();
//   }
// };



import { createWorker } from "tesseract.js";
import { pdf } from "pdf-to-img";

export const extractPDFUsingOCR = async (filePath) => {
  const worker = await createWorker("eng");

  try {
    const document = await pdf(filePath, {
      scale: 2
    });

    const pages = [];
    let pageNumber = 0;

    for await (const image of document) {
      pageNumber++;

      const result = await worker.recognize(image);

      const words = result.data.words || [];

      const elements = words
        .filter(word => word.text?.trim())
        .map(word => ({
          text: word.text.trim(),

          x: word.bbox.x0,

          // Normalize OCR's top-origin Y coordinates
          // to bottom-origin coordinates.
          y: -word.bbox.y0,

          width: word.bbox.x1 - word.bbox.x0,
          height: word.bbox.y1 - word.bbox.y0,

          right: word.bbox.x1,
          bottom: -word.bbox.y1,

          confidence: word.confidence / 100
        }));

      pages.push({
        pageNumber,
        elements
      });
    }

    return {
      totalPages: pages.length,
      pages
    };

  } finally {
    await worker.terminate();
  }
};
