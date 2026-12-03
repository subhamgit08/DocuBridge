import { Alert } from "../components/Alert";
import { CodeBlock } from "../components/CodeBlock";
import { CodeTabs } from "../components/CodeTabs";
import { CopyButton } from "../components/CopyButton";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/icons";
import { API_BASE } from "../lib/api";

const DOC_LINKS = [
  { id: "overview", label: "Overview" },
  { id: "sdk", label: "Client SDK" },
  { id: "authentication", label: "Authentication" },
  { id: "keys", label: "API keys" },
  { id: "generate", label: "Generate PDF" },
  { id: "extract", label: "Extract data" },
  { id: "errors", label: "Errors" },
  { id: "limits", label: "Limits" }
];

const SESSION_TABS = [
  {
    label: "cURL",
    code: `# Create an account — the response sets the db_session cookie
curl -c cookies.txt -X POST "${API_BASE}/api/v1/auth/signup" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Finance Ops","email":"ops@example.com","password":"a-long-password"}'

# Sign in again later
curl -c cookies.txt -X POST "${API_BASE}/api/v1/auth/login" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"ops@example.com","password":"a-long-password"}'`
  },
  {
    label: "Response",
    code: `{
  "success": true,
  "message": "Account created",
  "user": {
    "id": "6b10539d51b14f42b30683e2",
    "name": "Finance Ops",
    "email": "ops@example.com",
    "createdAt": "2026-12-02T09:10:00.000Z",
    "lastLoginAt": null
  }
}`
  }
];

const CREATE_KEY_CURL = `# Use the cookie saved when you signed in
curl -b cookies.txt -X POST "${API_BASE}/api/v1/keys" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Finance Ops"}'`;

const CREATE_KEY_RESPONSE = `{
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
}`;

const LIST_KEYS_CURL = `curl -b cookies.txt "${API_BASE}/api/v1/keys"`;

const LIST_KEYS_RESPONSE = `{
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
}`;

const REVOKE_KEY_CURL = `curl -b cookies.txt -X DELETE \\
  "${API_BASE}/api/v1/keys/db_live_9f3c1a7b2d4e6f8a0b1c2d3e"`;

const GENERATE_TABS = [
  {
    label: "cURL",
    code: `curl -X POST "${API_BASE}/api/v1/documents/generate" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: db_live_your_key_id" \\
  -H "x-api-secret: dbsk_your_secret" \\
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
      { "key": "Amount", "value": "128450.00" }
    ]
  }' \\
  --output payment-summary.pdf`
  },
  {
    label: "Node.js",
    code: `import fs from "node:fs/promises";

const response = await fetch(
  "${API_BASE}/api/v1/documents/generate",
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
await fs.writeFile("payment-summary.pdf", pdf);`
  }
];

const GENERATE_RESPONSE = `HTTP/1.1 200 OK
Content-Type: application/pdf
Content-Disposition: attachment; filename="c3f7a1e2-....pdf"
Content-Length: 48213

%PDF-1.7
...binary PDF...`;

const EXTRACT_TABS = [
  {
    label: "cURL",
    code: `curl -X POST "${API_BASE}/api/v1/documents/extract" \\
  -H "x-api-key: db_live_your_key_id" \\
  -H "x-api-secret: dbsk_your_secret" \\
  -F "pdf=@./payment-summary.pdf"`
  },
  {
    label: "Node.js",
    code: `import fs from "node:fs/promises";

const form = new FormData();
form.append(
  "pdf",
  new Blob([await fs.readFile("payment-summary.pdf")], {
    type: "application/pdf"
  }),
  "payment-summary.pdf"
);

const response = await fetch(
  "${API_BASE}/api/v1/documents/extract",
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
console.log(result.data);`
  }
];

const EXTRACT_RESPONSE = `{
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
}`;

const SDK_INSTALL = `# Install from a local checkout of this repo
npm install /path/to/DocuBridge/sdk

# Or copy sdk/docubridge.mjs into your project`;

const SDK_TABS = [
  {
    label: "Generate",
    code: `import fs from "node:fs/promises";
import { DocuBridge } from "docubridge-client";

const db = new DocuBridge({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
});

const { pdf, filename } = await db.generatePdf({
  document: {
    companyName: "Northwind Finance",
    title: "Vendor Payment Summary"
  },
  data: [
    { key: "Invoice No", value: "INV-2026-0042" },
    { key: "Amount", value: "128450.00" }
  ]
});

await fs.writeFile(filename, pdf);`
  },
  {
    label: "Extract",
    code: `import fs from "node:fs/promises";
import { DocuBridge } from "docubridge-client";

const db = new DocuBridge({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
});

const file = await fs.readFile("statement.pdf");
const result = await db.extractPdf(file, {
  filename: "statement.pdf"
});

for (const row of result.data) {
  console.log(row.pageNumber, row.key, "=", row.value);
}`
  },
  {
    label: "Errors",
    code: `import { DocuBridgeError } from "docubridge-client";

try {
  await db.generatePdf(input);
} catch (error) {
  if (error instanceof DocuBridgeError) {
    console.error(error.status, error.code, error.message);
  }
}`
  }
];

const AUTH_HEADERS = `x-api-key: db_live_your_key_id
x-api-secret: dbsk_your_secret`;

const HEALTH_CURL = `curl "${API_BASE}/api/health"`;

const ERROR_ROWS = [
  {
    status: "400",
    code: "INVALID_NAME",
    detail: "Key name is missing or longer than 80 characters."
  },
  {
    status: "400",
    code: "validation",
    detail:
      "Invalid document data. The response includes an errors array with field-level issues."
  },
  {
    status: "400",
    code: "file",
    detail:
      "Only PDF files are allowed, or the upload failed the PDF signature check."
  },
  {
    status: "401",
    code: "AUTH_REQUIRED",
    detail:
      "No valid session cookie. Sign in or create an account first."
  },
  {
    status: "401",
    code: "INVALID_LOGIN",
    detail: "Email or password is incorrect (account login)."
  },
  {
    status: "409",
    code: "EMAIL_IN_USE",
    detail: "An account with this email already exists."
  },
  {
    status: "401",
    code: "MISSING_CREDENTIALS",
    detail:
      "One or both API key headers are missing while authentication is enabled."
  },
  {
    status: "401",
    code: "INVALID_CREDENTIALS",
    detail:
      "The key ID does not exist or the secret does not match."
  },
  {
    status: "403",
    code: "KEY_REVOKED",
    detail: "The key pair was revoked."
  },
  {
    status: "404",
    code: "KEY_NOT_FOUND",
    detail: "The key ID to revoke does not exist or is already revoked."
  },
  {
    status: "413",
    code: "LIMIT_FILE_SIZE",
    detail: "The uploaded PDF exceeds 15 MB."
  },
  {
    status: "503",
    code: "AUTH_UNAVAILABLE",
    detail:
      "Authentication is enabled but MongoDB is not connected."
  },
  {
    status: "503",
    code: "KEY_SERVICE_UNAVAILABLE",
    detail:
      "A key-management endpoint was called while MongoDB is not configured."
  },
  {
    status: "500",
    code: "server",
    detail: "Unexpected server error. Check the API logs."
  }
];

type HttpMethod = "GET" | "POST" | "DELETE";

function EndpointHead({
  method,
  path,
  summary
}: {
  method: HttpMethod;
  path: string;
  summary: string;
}) {
  return (
    <div className="endpoint-head">
      <span className={`method-chip method-${method.toLowerCase()}`}>
        {method}
      </span>
      <code className="endpoint-path">{path}</code>
      <p className="endpoint-summary">{summary}</p>
    </div>
  );
}

export function Docs() {
  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Resources"
        title="API reference"
        description="Everything needed to implement DocuBridge in your own service — authentication, endpoints, payloads, errors and limits."
        actions={
          <a
            className="btn btn-secondary"
            href="#overview"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon name="book" size={16} />
            Read the specs
          </a>
        }
      />

      <div className="docs-layout">
        <aside className="docs-sidebar">
          <nav className="docs-nav" aria-label="Reference sections">
            {DOC_LINKS.map((link) => (
              <a key={link.id} href={`#${link.id}`}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="docs-note">
            <span className="eyebrow">Version</span>
            <p>
              Prototype v1 · {new Date().getFullYear()}
            </p>
            <p className="muted small">
              This reference matches the backend running at{" "}
              <code>{API_BASE}</code>.
            </p>
          </div>
        </aside>

        <div className="docs-content">
          <section id="overview" className="doc-section">
            <h2>Overview</h2>
            <p>
              DocuBridge is a REST API with two core capabilities:
              converting an array of key-value pairs into a formatted
              PDF, and extracting key-value pairs from an existing PDF
              into JSON.
            </p>

            <div className="base-url-card">
              <div>
                <span className="eyebrow">Base URL</span>
                <code>{API_BASE}</code>
              </div>
              <CopyButton value={API_BASE} label="Copy base URL" />
            </div>

            <p>
              Requests and responses are JSON unless a response is a
              binary PDF. Health checks and account endpoints are open;
              key management requires a signed-in session, and document
              endpoints require an API key pair.
            </p>

            <CodeBlock
              code={HEALTH_CURL}
              language="bash"
              title="Health check"
            />

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/auth/signup</code>
                    </td>
                    <td>Create an account and start a session</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/auth/login</code>
                    </td>
                    <td>Sign in and start a session</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/auth/logout</code>
                    </td>
                    <td>End the current session</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-get">GET</span>
                    </td>
                    <td>
                      <code>/api/v1/auth/me</code>
                    </td>
                    <td>Current account (session required)</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/documents/generate</code>
                    </td>
                    <td>JSON key-value data → PDF file</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/documents/extract</code>
                    </td>
                    <td>PDF file → JSON key-value pairs</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-post">POST</span>
                    </td>
                    <td>
                      <code>/api/v1/keys</code>
                    </td>
                    <td>Create an API key pair (session required)</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-get">GET</span>
                    </td>
                    <td>
                      <code>/api/v1/keys</code>
                    </td>
                    <td>List your key pairs (session required)</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="method-chip method-delete">
                        DELETE
                      </span>
                    </td>
                    <td>
                      <code>/api/v1/keys/:keyId</code>
                    </td>
                    <td>Revoke one of your key pairs (session required)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="sdk" className="doc-section">
            <h2>Client SDK</h2>
            <p>
              Instead of assembling HTTP requests, create one client
              object and call it. The SDK is a single dependency-free ES
              module in <code>sdk/</code> and runs on Node.js 18+ or any
              runtime with <code>fetch</code>, <code>FormData</code> and{" "}
              <code>Blob</code>.
            </p>

            <CodeBlock
              code={SDK_INSTALL}
              language="bash"
              title="Install"
            />

            <CodeBlock
              code={`const db = new DocuBridge({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET,
  baseUrl: "http://localhost:5000" // optional
});`}
              language="js"
              title="Create a client"
            />

            <CodeTabs tabs={SDK_TABS} />

            <ul className="list">
              <li>
                <code>db.generatePdf({"{ document, data }"})</code>{" "}
                resolves to <code>{"{ pdf, filename, contentType }"}</code>.
              </li>
              <li>
                <code>db.extractPdf(file, {"{ filename }"})</code>{" "}
                resolves to the extraction result.
              </li>
              <li>
                Failures reject with <code>DocuBridgeError</code> carrying{" "}
                <code>status</code>, <code>code</code> and{" "}
                <code>payload</code>.
              </li>
            </ul>

            <Alert tone="warning" title="Keep the secret server-side">
              Construct the client on your backend, never in browser
              code with the secret embedded. A leaked secret can call
              the API until the key is revoked.
            </Alert>

            <p>
              The step-by-step walkthrough — account, key creation,
              generation, extraction, rotation and troubleshooting — is
              in <code>docs/USER_GUIDE.md</code>.
            </p>
          </section>

          <section id="authentication" className="doc-section">
            <h2>Authentication</h2>
            <p>
              DocuBridge has two layers of auth: a user session for the
              console and key management, and API key pairs for document
              endpoints.
            </p>

            <h3>User accounts &amp; sessions</h3>
            <p>
              Create an account with{" "}
              <code>POST /api/v1/auth/signup</code> or sign in with{" "}
              <code>POST /api/v1/auth/login</code>. Both set an httpOnly{" "}
              <code>db_session</code> cookie, valid for 7 days by
              default (<code>SESSION_TTL_DAYS</code>). Send the cookie
              with every key-management request.{" "}
              <code>POST /api/v1/auth/logout</code> deletes the session,
              and expired sessions are removed from MongoDB
              automatically.
            </p>

            <CodeTabs tabs={SESSION_TABS} />

            <ul className="list">
              <li>
                Passwords are hashed with scrypt; the hash is never
                returned by the API.
              </li>
              <li>
                Every account only sees and manages its own API keys.
              </li>
              <li>
                <code>GET /api/v1/auth/me</code> returns the signed-in
                user, or <code>401 AUTH_REQUIRED</code> without a valid
                session.
              </li>
            </ul>

            <h3>API key pairs</h3>
            <p>
              When{" "}
              <code>API_KEY_AUTH_ENABLED=true</code>, every document
              endpoint requires a key pair created from your account,
              sent as two headers:
            </p>

            <CodeBlock code={AUTH_HEADERS} language="http" />

            <ul className="list">
              <li>
                <strong>x-api-key</strong> identifies the credential and
                is safe to store in logs and dashboards.
              </li>
              <li>
                <strong>x-api-secret</strong> proves ownership. Treat it
                like a password and keep it server-side.
              </li>
              <li>
                The server stores only a SHA-256 hash of the secret. A
                lost secret cannot be recovered — create a new key.
              </li>
              <li>
                Revoked keys fail with <code>403 KEY_REVOKED</code>{" "}
                immediately.
              </li>
            </ul>

            <Alert tone="info" title="Local development">
              With <code>API_KEY_AUTH_ENABLED=false</code>, document
              endpoints accept requests without a key. Account and
              key-management endpoints always need MongoDB.
            </Alert>

            <Alert tone="warning" title="Before production">
              Add email verification, password reset and login rate
              limiting. Serve the console and API from the same site so
              the session cookie stays first-party, and keep TLS on for
              secure cookies in production.
            </Alert>
          </section>

          <section id="keys" className="doc-section">
            <h2>API keys</h2>
            <p>
              All key-management endpoints require the{" "}
              <code>db_session</code> cookie from signup or login. Keys
              are owned by that account — other accounts cannot list or
              revoke them.
            </p>

            <h3>Create a key pair</h3>
            <EndpointHead
              method="POST"
              path="/api/v1/keys"
              summary="Creates a new key pair. The secret is returned once and never again."
            />

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>name</code>
                    </td>
                    <td>string</td>
                    <td>Yes</td>
                    <td>Label for the key, 1–80 characters.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <CodeTabs
              tabs={[
                { label: "cURL", code: CREATE_KEY_CURL },
                { label: "Response", code: CREATE_KEY_RESPONSE }
              ]}
            />

            <h3>List keys</h3>
            <EndpointHead
              method="GET"
              path="/api/v1/keys"
              summary="Returns every key in your account. Secrets are never included."
            />

            <CodeTabs
              tabs={[
                { label: "cURL", code: LIST_KEYS_CURL },
                { label: "Response", code: LIST_KEYS_RESPONSE }
              ]}
            />

            <h3>Revoke a key</h3>
            <EndpointHead
              method="DELETE"
              path="/api/v1/keys/:keyId"
              summary="Revokes a key immediately. Requests signed with it start failing."
            />

            <CodeBlock code={REVOKE_KEY_CURL} language="bash" />
          </section>

          <section id="generate" className="doc-section">
            <h2>Generate PDF from JSON</h2>

            <EndpointHead
              method="POST"
              path="/api/v1/documents/generate"
              summary="Builds a paginated A4 PDF and streams it back as a file download."
            />

            <p>
              Send a JSON body containing document metadata and an array
              of key-value pairs. The response is{" "}
              <code>application/pdf</code> with a{" "}
              <code>Content-Disposition</code> attachment filename.
            </p>

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>document.companyName</code>
                    </td>
                    <td>string</td>
                    <td>Yes</td>
                    <td>Header company name, up to 150 characters.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>document.title</code>
                    </td>
                    <td>string</td>
                    <td>Yes</td>
                    <td>Document title, up to 150 characters.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>document.subtitle</code>
                    </td>
                    <td>string</td>
                    <td>No</td>
                    <td>Secondary header line, up to 200 characters.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>document.footerText</code>
                    </td>
                    <td>string</td>
                    <td>No</td>
                    <td>Footer note on every page, up to 300 characters.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>data</code>
                    </td>
                    <td>array</td>
                    <td>Yes</td>
                    <td>1–500 entries of <code>{"{ key, value }"}</code>.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>data[].key</code>
                    </td>
                    <td>string</td>
                    <td>Yes</td>
                    <td>Field label, up to 200 characters.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>data[].value</code>
                    </td>
                    <td>string | number | boolean</td>
                    <td>Yes</td>
                    <td>Coerced to a string when rendered.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <CodeTabs tabs={GENERATE_TABS} />

            <CodeBlock
              code={GENERATE_RESPONSE}
              language="http"
              title="Response"
            />

            <ul className="list">
              <li>
                Rows automatically flow onto new pages; headers and
                footers repeat on every page.
              </li>
              <li>
                Use the <code>Content-Disposition</code> filename, or
                provide your own when saving.
              </li>
              <li>
                Invalid input returns <code>400</code> with an{" "}
                <code>errors</code> array.
              </li>
            </ul>
          </section>

          <section id="extract" className="doc-section">
            <h2>Extract key-value pairs</h2>

            <EndpointHead
              method="POST"
              path="/api/v1/documents/extract"
              summary="Reads a PDF, detects labelled rows and returns structured JSON pairs."
            />

            <p>
              Send the file as <code>multipart/form-data</code> under
              the field name <code>pdf</code>. Text-based pages use
              their embedded text layer; scanned pages fall back to OCR.
            </p>

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Type</th>
                    <th>Required</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>pdf</code>
                    </td>
                    <td>file</td>
                    <td>Yes</td>
                    <td>
                      A single <code>.pdf</code> file up to 15 MB.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <CodeTabs tabs={EXTRACT_TABS} />

            <CodeBlock
              code={EXTRACT_RESPONSE}
              language="json"
              title="Response"
            />

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Type</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>result.extractionMethod</code>
                    </td>
                    <td>string</td>
                    <td>
                      <code>pdf-text</code>, <code>ocr</code>, or{" "}
                      <code>mixed</code>.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.totalPages</code>
                    </td>
                    <td>number</td>
                    <td>Pages processed.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.totalPairs</code>
                    </td>
                    <td>number</td>
                    <td>Number of key-value pairs found.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.data[].key</code>
                    </td>
                    <td>string</td>
                    <td>Label detected in the row.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.data[].value</code>
                    </td>
                    <td>string</td>
                    <td>Text after the largest horizontal gap.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.data[].pageNumber</code>
                    </td>
                    <td>number</td>
                    <td>1-based page the pair appeared on.</td>
                  </tr>
                  <tr>
                    <td>
                      <code>result.data[].confidence</code>
                    </td>
                    <td>number</td>
                    <td>
                      Average confidence from 0–1. Text-based PDFs
                      report <code>1</code>.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <Alert tone="info" title="Extraction quality">
              Pairs are detected by finding the largest gap between text
              elements on the same line. Documents with clear
              label/value columns extract most reliably. OCR adds a few
              seconds per page.
            </Alert>
          </section>

          <section id="errors" className="doc-section">
            <h2>Errors</h2>
            <p>
              Errors return a JSON body of the shape{" "}
              <code>{"{ success: false, message, code? }"}</code> with a
              matching HTTP status.
            </p>

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Code</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  {ERROR_ROWS.map((row) => (
                    <tr key={`${row.status}-${row.code}`}>
                      <td>
                        <span className="status-code">{row.status}</span>
                      </td>
                      <td>
                        <code>{row.code}</code>
                      </td>
                      <td>{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section id="limits" className="doc-section">
            <h2>Limits &amp; behavior</h2>

            <ul className="list">
              <li>Maximum PDF upload: 15 MB, one file per request.</li>
              <li>Maximum JSON request body: 2 MB.</li>
              <li>Maximum 500 key-value rows per generated document.</li>
              <li>
                Key up to 200 characters; company name and title up to
                150; subtitle up to 200; footer up to 300.
              </li>
              <li>
                Temporary uploads are deleted after extraction finishes.
              </li>
              <li>
                Generated PDFs are written to{" "}
                <code>backend/storage/generated</code> before being sent.
              </li>
              <li>
                OCR runs locally with Tesseract — no document data leaves
                your server.
              </li>
              <li>
                <code>lastUsedAt</code> on keys is refreshed at most once
                per minute to limit writes.
              </li>
            </ul>

            <p className="footer-note">
              Need copies in the repo? See <code>docs/USER_GUIDE.md</code>{" "}
              for the consumer walkthrough, <code>docs/API.md</code> for
              the reference and <code>docs/openapi.yaml</code> for the
              machine-readable contract.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
