# DocuBridge API Reference

DocuBridge is a REST API for moving between structured JSON and PDF
documents:

- **JSON → PDF** — build a formatted, paginated A4 document from an
  array of key-value pairs.
- **PDF → JSON** — extract key-value pairs (key, value, page, confidence)
  from a digital or scanned PDF.

This document describes how to implement against the API. The same
reference is available inside the console at `/docs`.

> Looking for a task-focused walkthrough instead? See the
> [user guide](./USER_GUIDE.md) — account setup, API keys, the
> JavaScript SDK, examples and troubleshooting.

---

## Base URL

```
http://localhost:5000
```

All endpoints below are relative to this URL. In production, use your
own host and TLS.

| Content type | Used by |
| --- | --- |
| `application/json` | Generate PDF, key management |
| `multipart/form-data` | Extract from PDF |
| `application/pdf` | Generate PDF response |

---

## Authentication

DocuBridge uses two layers of auth:

1. **User sessions** (httpOnly cookie) — required for the console and
   for API key management.
2. **API key pairs** (`x-api-key` / `x-api-secret` headers) — required
   for document generation and extraction.

### User accounts & sessions

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | Create an account and start a session |
| `POST` | `/api/v1/auth/login` | Sign in and start a session |
| `POST` | `/api/v1/auth/logout` | End the current session |
| `POST` | `/api/v1/auth/forgot-password` | Generate a one-time password reset code |
| `POST` | `/api/v1/auth/reset-password` | Set a new password using email + code |
| `GET` | `/api/v1/auth/providers` | Enabled OAuth providers (`google`) |
| `GET` | `/api/v1/auth/google` | Start Google OAuth (browser redirect) |
| `GET` | `/api/v1/auth/google/callback` | Google OAuth callback |
| `GET` | `/api/v1/auth/me` | Current account (session required) |

Signup and login set an httpOnly `db_session` cookie. Sessions last 7
days by default (`SESSION_TTL_DAYS`) and expire automatically via a
MongoDB TTL index. Passwords are hashed with scrypt and are never
returned. Every account can only see and manage its own keys.

Google sign-in uses the authorization-code flow and is enabled by
setting `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
`GOOGLE_REDIRECT_URI`. Accounts are matched by verified Google email
and linked on first sign-in.

Password reset uses a six-digit one-time code. Codes are hashed at
rest, expire after `PASSWORD_RESET_TTL_MINUTES` (default 10), allow
five attempts and are single-use. A successful reset signs out every
existing session. This prototype does not send email: when the account
exists, `forgot-password` returns the code as `otp` and the console
shows it in an alert. That is convenient for demos but insecure for
production — wire up a real email provider before shipping.

```bash
curl -X POST "http://localhost:5000/api/v1/auth/forgot-password" \
  -H "Content-Type: application/json" \
  -d '{"email":"ops@example.com"}'

# {"success":true,"otp":"123456","expiresInMinutes":10,...}

curl -X POST "http://localhost:5000/api/v1/auth/reset-password" \
  -H "Content-Type: application/json" \
  -d '{"email":"ops@example.com","otp":"123456","password":"a-new-long-password"}'
```

```bash
curl -c cookies.txt -X POST "http://localhost:5000/api/v1/auth/signup" \
  -H "Content-Type: application/json" \
  -d '{"name":"Finance Ops","email":"ops@example.com","password":"a-long-password"}'

curl -c cookies.txt -X POST "http://localhost:5000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"ops@example.com","password":"a-long-password"}'

curl -b cookies.txt "http://localhost:5000/api/v1/auth/me"
```

```json
{
  "success": true,
  "message": "Account created",
  "user": {
    "id": "6b10539d51b14f42b30683e2",
    "name": "Finance Ops",
    "email": "ops@example.com",
    "createdAt": "2026-12-02T09:10:00.000Z",
    "lastLoginAt": null
  }
}
```

Validation: name 2–80 chars, valid email, password 8–128 chars.

### API key pairs

When `API_KEY_AUTH_ENABLED=true`, the document endpoints require a key
pair created from your account, sent as two headers:

```http
x-api-key: db_live_your_key_id
x-api-secret: dbsk_your_secret
```

- `x-api-key` is the public identifier of the credential.
- `x-api-secret` proves ownership and must be kept server-side.
- Only a SHA-256 hash of the secret is stored. A lost secret cannot be
  recovered — create a new key pair.
- Revoking a key invalidates it immediately (`403 KEY_REVOKED`).

> **Local development:** with `API_KEY_AUTH_ENABLED=false`, document
> endpoints accept requests without a key. Account and key-management
> endpoints always require MongoDB.

---

## API keys

All key-management endpoints require the `db_session` cookie from
signup or login. Keys are owned by that account.

### Create a key pair

`POST /api/v1/keys`

Creates a key pair for the signed-in account. The secret is returned
**once** and never again.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | Yes | Label for the key, 1–80 characters. |

```bash
curl -b cookies.txt -X POST "http://localhost:5000/api/v1/keys" \
  -H "Content-Type: application/json" \
  -d '{"name":"Finance Ops"}'
```

```json
{
  "success": true,
  "message": "API key created. Copy the secret now — it is only shown once.",
  "key": {
    "keyId": "db_live_9f3c1a7b2d4e6f8a0b1c2d3e",
    "name": "Finance Ops",
    "createdAt": "2026-12-02T09:14:00.000Z",
    "lastUsedAt": null,
    "revokedAt": null,
    "secret": "dbsk_Kt9n2vQpLx8R...Zr4Q"
  }
}
```

### List keys

`GET /api/v1/keys`

Returns every key owned by the signed-in account. Secrets are never
included.

```bash
curl -b cookies.txt "http://localhost:5000/api/v1/keys"
```

```json
{
  "success": true,
  "count": 1,
  "keys": [
    {
      "keyId": "db_live_9f3c1a7b2d4e6f8a0b1c2d3e",
      "name": "Finance Ops",
      "createdAt": "2026-12-02T09:14:00.000Z",
      "lastUsedAt": "2026-12-02T11:45:10.000Z",
      "revokedAt": null
    }
  ]
}
```

### Revoke a key

`DELETE /api/v1/keys/:keyId`

```bash
curl -b cookies.txt -X DELETE \
  "http://localhost:5000/api/v1/keys/db_live_9f3c1a7b2d4e6f8a0b1c2d3e"
```

### Verify a key pair

`GET /api/v1/auth/key`

Checks the `x-api-key` / `x-api-secret` pair and returns its summary.
This is what the SDK's `DocuBridge.create()` calls before resolving.

```bash
curl "http://localhost:5000/api/v1/auth/key" \
  -H "x-api-key: db_live_your_key_id" \
  -H "x-api-secret: dbsk_your_secret"
```

```json
{
  "success": true,
  "key": {
    "keyId": "db_live_9f3c1a7b2d4e6f8a0b1c2d3e",
    "name": "Finance Ops",
    "createdAt": "2026-12-02T09:14:00.000Z",
    "lastUsedAt": "2026-12-02T11:45:10.000Z",
    "revokedAt": null
  }
}
```

Returns `401 MISSING_CREDENTIALS`, `401 INVALID_CREDENTIALS`,
`403 KEY_REVOKED`, or `503 AUTH_UNAVAILABLE` like the document
endpoints. When `API_KEY_AUTH_ENABLED=false`, the endpoint responds
`200` with `"key": null`.

---

## Generate PDF from JSON

`POST /api/v1/documents/generate`

Builds a paginated A4 PDF (US Letter compatible sizing, A4 page) and
streams it back as a file download.

### Request body

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `document.companyName` | string | Yes | Header company name, ≤ 150 chars. |
| `document.title` | string | Yes | Document title, ≤ 150 chars. |
| `document.subtitle` | string | No | Secondary header line, ≤ 200 chars. |
| `document.footerText` | string | No | Footer note on every page, ≤ 300 chars. |
| `data` | array | Yes | 1–500 entries of `{ key, value }`. |
| `data[].key` | string | Yes | Field label, ≤ 200 chars, non-empty. |
| `data[].value` | string \| number \| boolean | Yes | Coerced to a string. |

### Example

```bash
curl -X POST "http://localhost:5000/api/v1/documents/generate" \
  -H "Content-Type: application/json" \
  -H "x-api-key: db_live_your_key_id" \
  -H "x-api-secret: dbsk_your_secret" \
  --data '{
    "document": {
      "companyName": "Northwind Finance",
      "title": "Vendor Payment Summary",
      "subtitle": "Accounts payable · Q4 2026",
      "footerText": "Confidential"
    },
    "data": [
      { "key": "Invoice No", "value": "INV-2026-0042" },
      { "key": "Vendor", "value": "Northwind Supply Co." },
      { "key": "Amount", "value": 128450.0 }
    ]
  }' \
  --output payment-summary.pdf
```

### Node.js

```js
import fs from "node:fs/promises";

const response = await fetch(
  "http://localhost:5000/api/v1/documents/generate",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.DOCUBRIDGE_KEY_ID,
      "x-api-secret": process.env.DOCUBRIDGE_KEY_SECRET
    },
    body: JSON.stringify({
      document: {
        companyName: "Northwind Finance",
        title: "Vendor Payment Summary"
      },
      data: [
        { key: "Invoice No", value: "INV-2026-0042" },
        { key: "Amount", value: "128450.00" }
      ]
    })
  }
);

if (!response.ok) {
  throw new Error(await response.text());
}

const pdf = Buffer.from(await response.arrayBuffer());
await fs.writeFile("payment-summary.pdf", pdf);
```

### Response

```
HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="c3f7a1e2-....pdf"
Content-Length: 48213
```

Rows automatically flow onto new pages; the header and footer repeat on
every page. Use the filename from `Content-Disposition` or choose your
own.

---

## Extract key-value pairs from PDF

`POST /api/v1/documents/extract`

Reads a PDF, detects labelled rows, and returns structured JSON pairs.
Text-based pages use their embedded text layer; scanned pages fall back
to OCR (Tesseract).

### Request

`multipart/form-data` with one file field:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `pdf` | file | Yes | A single `.pdf` file up to 15 MB. |

```bash
curl -X POST "http://localhost:5000/api/v1/documents/extract" \
  -H "x-api-key: db_live_your_key_id" \
  -H "x-api-secret: dbsk_your_secret" \
  -F "pdf=@./payment-summary.pdf"
```

### Node.js

```js
import fs from "node:fs/promises";

const form = new FormData();
form.append(
  "pdf",
  new Blob([await fs.readFile("payment-summary.pdf")], {
    type: "application/pdf"
  }),
  "payment-summary.pdf"
);

const response = await fetch(
  "http://localhost:5000/api/v1/documents/extract",
  {
    method: "POST",
    headers: {
      "x-api-key": process.env.DOCUBRIDGE_KEY_ID,
      "x-api-secret": process.env.DOCUBRIDGE_KEY_SECRET
    },
    body: form
  }
);

const { result } = await response.json();
console.log(result.data);
```

### Response

```json
{
  "success": true,
  "message": "Document extracted successfully",
  "result": {
    "extractionMethod": "pdf-text",
    "totalPages": 2,
    "totalPairs": 5,
    "data": [
      {
        "key": "Invoice No",
        "value": "INV-2026-0042",
        "pageNumber": 1,
        "confidence": 1
      },
      {
        "key": "Amount",
        "value": "128450.00",
        "pageNumber": 1,
        "confidence": 1
      }
    ]
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `result.extractionMethod` | string | `pdf-text`, `ocr`, or `mixed`. |
| `result.totalPages` | number | Pages processed. |
| `result.totalPairs` | number | Pairs found. |
| `result.data[].key` | string | Label detected in the row. |
| `result.data[].value` | string | Text after the largest horizontal gap. |
| `result.data[].pageNumber` | number | 1-based page number. |
| `result.data[].confidence` | number | 0–1; text PDFs report `1`. |

### How pairs are detected

1. Text is extracted per page with coordinates (pdf.js), or via OCR for
   scanned pages.
2. Elements are grouped into rows by vertical position.
3. On each row, the largest horizontal gap splits the row into a key
   (left) and value (right).
4. Rows without a meaningful gap are ignored.

Extraction works best when labels and values sit in clear columns.

---

## Health check

`GET /api/health` — public, no authentication.

```bash
curl "http://localhost:5000/api/health"
```

```json
{ "success": true, "message": "DocuBridge API is running" }
```

---

## Errors

Errors return a JSON body of the shape:

```json
{ "success": false, "message": "…", "code": "…" }
```

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `INVALID_NAME` | Key name missing or > 80 chars. |
| 400 | — | Invalid document data (includes `errors` array). |
| 400 | — | Not a PDF / invalid PDF signature. |
| 401 | `AUTH_REQUIRED` | No valid session cookie (sign in first). |
| 401 | `INVALID_LOGIN` | Email or password is incorrect. |
| 401 | `MISSING_CREDENTIALS` | API key headers missing. |
| 401 | `INVALID_CREDENTIALS` | Key ID or secret is wrong. |
| 409 | `EMAIL_IN_USE` | Account with this email already exists. |
| 403 | `KEY_REVOKED` | Key was revoked. |
| 404 | `KEY_NOT_FOUND` | Key to revoke does not exist / already revoked. |
| 413 | — | PDF exceeds 15 MB (`LIMIT_FILE_SIZE`). |
| 503 | `AUTH_UNAVAILABLE` | Auth enabled but MongoDB not connected. |
| 503 | `KEY_SERVICE_UNAVAILABLE` | Key management unavailable without MongoDB. |
| 500 | — | Unexpected server error. |

---

## Limits & behavior

- PDF upload: 15 MB, one file per request.
- JSON request body: 2 MB.
- Up to 500 key-value rows per generated document.
- Company name / title ≤ 150 chars; subtitle ≤ 200; footer ≤ 300; key ≤ 200.
- Temporary uploads are deleted after extraction completes.
- Generated PDFs are written to `backend/storage/generated`.
- OCR runs locally; document data is not sent to third parties.
- `lastUsedAt` is refreshed at most once per minute per key.

---

## Configuration summary

| Env var | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`). |
| `MONGODB_URI` | MongoDB connection string. Required for accounts and keys. |
| `MONGODB_DB_NAME` | Database name (default `docubridge`). |
| `API_KEY_AUTH_ENABLED` | `true` to require headers on document endpoints. |
| `SESSION_TTL_DAYS` | Session lifetime in days (default `7`). |
| `CORS_ORIGIN` | Allowed origin(s), comma separated, or `*`. |
| `PDF_STORAGE_PATH` | Where generated PDFs are written. |

See [`openapi.yaml`](./openapi.yaml) for a machine-readable spec.
