# DocuBridge

A prototype API + console for moving between structured JSON and PDF
documents. Built for finance and operations teams that want to generate
simple documents from key-value data — or pull that data back out of
existing PDFs.

- **JSON → PDF** — send a document header and key-value pairs, receive a
  paginated A4 PDF.
- **PDF → JSON** — upload a digital or scanned PDF, receive key-value
  pairs with page numbers and confidence scores.
- **User accounts** — signup/login with scrypt-hashed passwords and
  MongoDB-backed sessions (httpOnly cookie).
- **API keys** — per-user key pairs created from the console. Secrets
  are hashed with SHA-256 and shown once.
- **JavaScript SDK** — one dependency-free client object:
  `new DocuBridge({ apiKey, apiSecret })`.
- **Reference docs** — [user guide](docs/USER_GUIDE.md), in-app API
  reference plus [`docs/API.md`](docs/API.md) and
  [`docs/openapi.yaml`](docs/openapi.yaml).

## Repository layout

```
DocuBridge/
├── backend/                  Express API (ES modules)
│   ├── server.js             Boots the API and connects to MongoDB
│   ├── .env.example          Environment template
│   └── src/
│       ├── config/           Env config + MongoDB connection
│       ├── controllers/      Document, API key + auth controllers
│       ├── middlewares/      Upload, API key auth, session guard
│       ├── models/           Mongoose models (User, Session, ApiKey)
│       ├── routes/           Express routers
│       └── services/         PDF, extraction, keys, auth + sessions
├── frontend/                 Vite + React + TypeScript console
│   └── src/
│       ├── components/       Layout, cards, code blocks, modal, …
│       ├── lib/              API client, credentials store, auth context
│       └── pages/            Login, Overview, API keys, Generate, Extract, Docs
├── sdk/                      JavaScript client (docubridge-client)
└── docs/                     User guide, API.md + OpenAPI spec
```

## Quick start

### 1. Backend

```bash
cd backend
npm install
```

Fill in MongoDB in `backend/.env`:

```env
MONGODB_URI=your-mongodb-connection-string
MONGODB_DB_NAME=docubridge
API_KEY_AUTH_ENABLED=true
SESSION_TTL_DAYS=7
```

`MONGODB_URI` is intentionally left empty in the repo. Until it is
configured, the API still runs, but accounts and key management report
that storage is unavailable (document tools only work with
`API_KEY_AUTH_ENABLED=false`).

Then start the API:

```bash
npm run dev
```

API runs at `http://localhost:5000`.

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`). |
| `MONGODB_URI` | MongoDB connection string (required for keys). |
| `MONGODB_DB_NAME` | Database name (default `docubridge`). |
| `API_KEY_AUTH_ENABLED` | `true` to require key headers on document endpoints. |
| `SESSION_TTL_DAYS` | Session lifetime in days (default `7`). |
| `CORS_ORIGIN` | Allowed origins, comma separated, or `*`. |
| `PDF_STORAGE_PATH` | Output folder for generated PDFs. |

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The console runs at `http://localhost:5173` and talks to
`http://localhost:5000` by default. Override with
`VITE_API_BASE_URL` in `frontend/.env` if needed.

```env
VITE_API_BASE_URL=http://localhost:5000
```

## Use the client SDK

[`sdk/`](sdk) contains a single-file ES module that wraps both
document operations in one object:

```js
import fs from "node:fs/promises";
import { DocuBridge } from "docubridge-client";

const db = await DocuBridge.create({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
});

const { pdf, filename } = await db.jsonToPdf({
  document: { companyName: "Northwind Finance", title: "Summary" },
  data: [{ key: "Invoice No", value: "INV-2026-0042" }]
});

await fs.writeFile(filename, pdf);

const result = await db.pdfToJson(await fs.readFile(filename), {
  filename
});
```

Install it with `npm install docubridge-client` (published package) or
copy [`sdk/docubridge.mjs`](sdk/docubridge.mjs) into your project. The
full walkthrough — account, key creation, generation, extraction,
errors and key rotation — is in the [user guide](docs/USER_GUIDE.md).

## How authentication works

1. Open **Sign in** in the console and create an account, log in, or
   continue with Google. The API sets an httpOnly `db_session` cookie;
   sessions last 7 days and are stored in MongoDB.
2. Go to **API keys** and create a key pair for that account. Keys are
   scoped to the signed-in user.
3. Copy the secret — it is shown once. The console stores the active
   pair in `localStorage` for tool requests only.
4. API clients send the key pair with document requests:

```http
x-api-key: db_live_...
x-api-secret: dbsk_...
```

With `API_KEY_AUTH_ENABLED=true` (the repo default), document endpoints
reject requests without a valid key pair. Accounts and key management
always require MongoDB.

Google sign-in appears on the login screen once
`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are set on the backend and
the process is restarted. Password reset uses a six-digit code instead
of email: the code is returned by the API and shown in an on-page
alert (no SMTP is used, so this is demo-only).

> This is a prototype: sessions are cookie-based and single-factor.
> Add email verification, login rate limiting, TLS and a CSRF strategy
> before production.

## Feature checklist

- [x] JSON → PDF generation with pagination, headers and footers
- [x] PDF → JSON extraction (text layer + OCR fallback)
- [x] User signup/login, scrypt password hashing, Mongo-backed sessions
- [x] Google OAuth sign-in and one-time-code password reset
- [x] Per-user key/secret creation, listing, revocation, auth middleware
- [x] MongoDB persistence (leave `MONGODB_URI` for the operator)
- [x] React console to test both directions and manage keys
- [x] Light/dark theme toggle in the console
- [x] In-app docs + OpenAPI contract for implementers
- [ ] Email verification and login rate limiting (production follow-up)

## Documentation

- User guide: [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)
- API reference: [`docs/API.md`](docs/API.md) and the in-app `/docs` page
- Machine-readable: [`docs/openapi.yaml`](docs/openapi.yaml)
- SDK source: [`sdk/docubridge.mjs`](sdk/docubridge.mjs)
