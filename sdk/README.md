# docubridge-client

JavaScript client for [DocuBridge](https://github.com/subhamgit08/DocuBridge) —
generate PDFs from JSON key-value data and extract key-value pairs from PDFs.

## Install

    npm install docubridge-client

Node.js 18+ (ESM). TypeScript types are included.

## Quick start

    import fs from "node:fs/promises";
    import { DocuBridge } from "docubridge-client";

    // Validates the key pair before resolving
    const db = await DocuBridge.create({
      apiKey: process.env.DOCUBRIDGE_KEY_ID,
      apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
    });

    const { pdf, filename } = await db.jsonToPdf({
      document: { companyName: "Northwind Finance", title: "Summary" },
      data: [{ key: "Invoice No", value: "INV-2026-0042" }]
    });

    await fs.writeFile(filename, pdf);

    const result = await db.pdfToJson(pdf, { filename });

## Methods

| Method | Returns |
| --- | --- |
| `DocuBridge.create(options)` | Verified client |
| `new DocuBridge(options)` | Client without an upfront check |
| `db.verify()` | `{ success, key }` |
| `db.jsonToPdf({ document, data })` | `{ pdf, filename, contentType }` |
| `db.pdfToJson(file, { filename })` | `{ extractionMethod, totalPages, totalPairs, data }` |
| `db.getHealth()` | `{ success, message }` |

`generatePdf()` and `extractPdf()` are aliases for `jsonToPdf()` and
`pdfToJson()`.

## Errors

Failures reject with `DocuBridgeError` carrying `status`, `code` and
`payload`:

    import { DocuBridgeError } from "docubridge-client";

    try {
      await db.jsonToPdf(input);
    } catch (error) {
      if (error instanceof DocuBridgeError) {
        console.error(error.status, error.code, error.message);
      }
    }

## License

MIT
