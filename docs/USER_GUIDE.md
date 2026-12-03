# DocuBridge User Guide

This guide is for people who want to **use** DocuBridge from their own
application or automation. You will create an account, generate an API
key pair, and call two operations through the JavaScript client:

- **Generate a PDF** from JSON key-value data.
- **Extract key-value pairs** from a digital or scanned PDF.

Implementers who need every field, status code and raw endpoint can use
the [API reference](./API.md) or the in-app `/docs` page.

---

## 1. Create an account

Open the console and choose **Create account**:

```
http://localhost:5173/login
```

Enter your name, email and a password of at least 8 characters. The
console signs you in immediately with a session that lasts 7 days.

> Sessions are stored in an httpOnly cookie. Signing out ends the
> session on the server.

If you are calling the account API directly:

```bash
curl -c cookies.txt -X POST "http://localhost:5000/api/v1/auth/signup" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Finance Ops",
    "email": "ops@example.com",
    "password": "a-long-password"
  }'
```

---

## 2. Create an API key pair

Document endpoints do not use the session cookie — they use an API key
pair. In the console, open **API keys** → **Create key**, give it a
label such as `Payment service`, and copy the secret.

You get two values:

| Value | Example | Where it belongs |
| --- | --- | --- |
| Key ID | `db_live_9f3c1a7b...` | Headers, logs, dashboards |
| Secret | `dbsk_Kt9n2vQpLx8R...` | Server-side secret storage only |

The secret is shown **once**. Only a SHA-256 hash is stored, so it
cannot be recovered. If you lose it, revoke the key and create a new
one.

Store both values as environment variables on the server that will call
DocuBridge:

```env
DOCUBRIDGE_KEY_ID=db_live_9f3c1a7b...
DOCUBRIDGE_KEY_SECRET=dbsk_Kt9n2vQpLx8R...
```

> Never put the secret in browser code, mobile apps, public repos or
> logs. Anyone with the secret can call the API as you until the key is
> revoked.

---

## 3. Install the client

The client is a single dependency-free ES module in [`sdk/`](../sdk).

```bash
# Install from a local checkout of this repository
npm install /path/to/DocuBridge/sdk
```

Or copy `sdk/docubridge.mjs` into your project and import it by path.
It runs on Node.js 18+ and in any runtime with `fetch`, `FormData` and
`Blob`.

Create the client once and reuse it:

```js
import { DocuBridge } from "docubridge-client";

const db = new DocuBridge({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
});
```

To point at another host, pass `baseUrl`:

```js
const db = new DocuBridge({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET,
  baseUrl: "https://docubridge.example.com"
});
```

---

## 4. Generate a PDF

Pass a document header and a list of rows. You receive the PDF bytes and
the filename the API assigned.

```js
import fs from "node:fs/promises";

const { pdf, filename } = await db.generatePdf({
  document: {
    companyName: "Northwind Finance",
    title: "Vendor Payment Summary",
    subtitle: "Accounts payable · Q4 2026",
    footerText: "Confidential"
  },
  data: [
    { key: "Invoice No", value: "INV-2026-0042" },
    { key: "Vendor", value: "Northwind Supply Co." },
    { key: "Amount", value: 128450.0 }
  ]
});

await fs.writeFile(filename, pdf);
console.log(`Wrote ${filename}`);
```

The PDF is A4 with a repeating header and footer. Rows flow onto new
pages automatically.

### Input rules

| Field | Required | Limit |
| --- | --- | --- |
| `document.companyName` | Yes | 150 chars |
| `document.title` | Yes | 150 chars |
| `document.subtitle` | No | 200 chars |
| `document.footerText` | No | 300 chars |
| `data` | Yes | 1–500 rows |
| `data[].key` | Yes | 1–200 chars |
| `data[].value` | Yes | String, number or boolean |

---

## 5. Extract key-value pairs from a PDF

Send a PDF as a `Buffer`, `Uint8Array`, `ArrayBuffer` or `Blob`:

```js
import fs from "node:fs/promises";

const file = await fs.readFile("statement.pdf");

const result = await db.extractPdf(file, { filename: "statement.pdf" });

console.log(result.extractionMethod); // "pdf-text" | "ocr" | "mixed"
console.log(result.totalPairs);

for (const row of result.data) {
  console.log(row.pageNumber, row.key, "=", row.value);
}
```

Each pair includes:

| Field | Meaning |
| --- | --- |
| `key` | Label found on the left of the row |
| `value` | Text after the largest gap on the row |
| `pageNumber` | 1-based page number |
| `confidence` | 0–1; text PDFs report `1` |

Text-based PDFs read their embedded text layer. Scanned pages fall back
to OCR, which takes a few extra seconds per page.

### Tips for reliable extraction

- Prefer PDFs where labels and values sit in clear columns.
- Avoid rotated pages or values split across multiple lines.
- Generated DocuBridge PDFs extract cleanly round-trip.
- Upload one file per request, up to 15 MB.

---

## 6. Handle errors

Every failed call rejects with `DocuBridgeError`. The error carries the
HTTP status, the API error code and the full response payload.

```js
import { DocuBridgeError } from "docubridge-client";

try {
  const { pdf } = await db.generatePdf(input);
  await fs.writeFile("output.pdf", pdf);
} catch (error) {
  if (error instanceof DocuBridgeError) {
    console.error(error.status, error.code, error.message);

    if (error.status === 401) {
      // Missing or invalid key pair — check your environment.
    }

    if (error.status === 403) {
      // Key revoked — create a new key pair.
    }
  } else {
    throw error;
  }
}
```

| Status | Code | What to do |
| --- | --- | --- |
| 400 | `validation` | Fix the fields listed in `error.payload.errors` |
| 401 | `MISSING_CREDENTIALS` | Send both key headers |
| 401 | `INVALID_CREDENTIALS` | Check the key ID and secret |
| 403 | `KEY_REVOKED` | Create a new key pair |
| 413 | `LIMIT_FILE_SIZE` | Upload a PDF under 15 MB |
| 503 | `AUTH_UNAVAILABLE` | Server is missing MongoDB; retry later |

A quick connectivity check:

```js
await db.getHealth(); // { success: true, message: "DocuBridge API is running" }
```

---

## 7. Key management

- **Rotate** keys by creating a new pair, deploying it, then revoking
  the old one.
- **Revoke** a key in the console or with
  `DELETE /api/v1/keys/:keyId`. Revocation is immediate.
- **Scope** keys per environment (`staging`, `production`) so one can be
  revoked without touching the other.
- **Monitor** `lastUsedAt` in the console to confirm a key is in use.
- The console keeps the active pair in browser storage for testing
  only; production services should read keys from a secret manager.

---

## 8. Raw HTTP

The SDK is a thin wrapper over two endpoints. If you cannot use it,
call them directly:

```bash
curl -X POST "http://localhost:5000/api/v1/documents/generate" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $DOCUBRIDGE_KEY_ID" \
  -H "x-api-secret: $DOCUBRIDGE_KEY_SECRET" \
  -d '{
    "document": { "companyName": "Northwind Finance", "title": "Summary" },
    "data": [{ "key": "Invoice No", "value": "INV-2026-0042" }]
  }' \
  --output summary.pdf
```

```bash
curl -X POST "http://localhost:5000/api/v1/documents/extract" \
  -H "x-api-key: $DOCUBRIDGE_KEY_ID" \
  -H "x-api-secret: $DOCUBRIDGE_KEY_SECRET" \
  -F "pdf=@./summary.pdf"
```

Every endpoint, response shape and limit is documented in
[`API.md`](./API.md) and [`openapi.yaml`](./openapi.yaml).

---

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `401 MISSING_CREDENTIALS` | Headers not sent | Pass both `apiKey` and `apiSecret` to the client |
| `401 INVALID_CREDENTIALS` | Wrong key ID or secret | Copy the values again from your secret store |
| `403 KEY_REVOKED` | Key rotated or revoked | Deploy a new key pair |
| `400 validation` | Missing header fields or > 500 rows | Check `error.payload.errors` |
| `413 LIMIT_FILE_SIZE` | PDF over 15 MB | Split or compress the PDF |
| Extraction returns few pairs | No clear label/value columns | Use a PDF with aligned columns |
| `503 AUTH_UNAVAILABLE` | Server missing MongoDB | Retry once the service is healthy |

---

## Reference

- API reference: [`API.md`](./API.md)
- OpenAPI spec: [`openapi.yaml`](./openapi.yaml)
- In-app reference: `/docs` in the console
- SDK source: [`sdk/docubridge.mjs`](../sdk/docubridge.mjs)
