import { Alert } from "../components/Alert";
import { CodeBlock } from "../components/CodeBlock";
import { PageHeader } from "../components/PageHeader";

const DOC_LINKS = [
  { id: "overview", label: "Overview" },
  { id: "install", label: "Install" },
  { id: "client", label: "Create a client" },
  { id: "generate", label: "JSON → PDF" },
  { id: "extract", label: "PDF → JSON" },
  { id: "keys", label: "API keys" },
  { id: "errors", label: "Errors" },
  { id: "limits", label: "Limits" }
];

const INSTALL_CODE = `npm install docubridge-client`;

const CLIENT_CODE = `import { DocuBridge } from "docubridge-client";

// Resolves only after the key pair is verified
const db = await DocuBridge.create({
  apiKey: process.env.DOCUBRIDGE_KEY_ID,
  apiSecret: process.env.DOCUBRIDGE_KEY_SECRET
});

// Reuse this client for every request
const { key } = await db.verify();
console.log("Signed in with key:", key?.name);`;

const GENERATE_CODE = `import fs from "node:fs/promises";

const { pdf, filename } = await db.jsonToPdf({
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
console.log("Wrote", filename);`;

const EXTRACT_CODE = `import fs from "node:fs/promises";

const file = await fs.readFile("statement.pdf");
const result = await db.pdfToJson(file, {
  filename: "statement.pdf"
});

console.log(result.extractionMethod, result.totalPages);
for (const row of result.data) {
  console.log(row.pageNumber, row.key, "=", row.value);
}`;

const ERROR_CODE = `import { DocuBridgeError } from "docubridge-client";

try {
  await db.jsonToPdf(input);
} catch (error) {
  if (error instanceof DocuBridgeError) {
    console.error(error.status, error.code, error.message);
  }
}`;

const ERROR_ROWS = [
  {
    status: "400",
    code: "validation",
    detail:
      "Input fields are invalid. The payload includes an errors array with field-level issues."
  },
  {
    status: "401",
    code: "MISSING_CREDENTIALS",
    detail: "The client was created without an apiKey and apiSecret."
  },
  {
    status: "401",
    code: "INVALID_CREDENTIALS",
    detail:
      "The key ID does not exist or the secret does not match. DocuBridge.create() rejects in this case."
  },
  {
    status: "403",
    code: "KEY_REVOKED",
    detail: "The key pair was revoked. Create a new key."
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
      "The service cannot verify keys right now. Retry when it is healthy."
  }
];

const HELP_ROWS = [
  {
    status: "401",
    code: "MISSING_CREDENTIALS",
    detail: "Both the key ID and secret must be passed to the client."
  },
  {
    status: "401",
    code: "INVALID_CREDENTIALS",
    detail: "Copy the key pair again from your account."
  },
  {
    status: "403",
    code: "KEY_REVOKED",
    detail: "Create a replacement key pair in the console."
  }
];

export function Docs() {
  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Resources"
        title="SDK guide"
        description="Everything needed to use docubridge-client — installing it, creating a verified client, generating PDFs and extracting key-value pairs."
      />

      <div className="docs-layout">
        <aside className="docs-sidebar">
          <nav className="docs-nav" aria-label="SDK guide sections">
            {DOC_LINKS.map((link) => (
              <a key={link.id} href={`#${link.id}`}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="docs-note">
            <span className="eyebrow">Version</span>
            <p>docubridge-client 0.2.0</p>
            <p className="muted small">
              This guide follows the published npm package.
            </p>
          </div>
        </aside>

        <div className="docs-content">
          <section id="overview" className="doc-section">
            <h2>Overview</h2>
            <p>
              DocuBridge moves between structured data and PDFs. Create a
              client once, then call its methods — no request building or
              transport details.
            </p>

            <ul className="list">
              <li>
                <strong>JSON → PDF</strong> — turn a header and
                key-value rows into a formatted, paginated A4 PDF.
              </li>
              <li>
                <strong>PDF → JSON</strong> — read key-value pairs with
                page numbers and confidence from a digital or scanned
                PDF.
              </li>
            </ul>

            <h3>Before you start</h3>
            <ol className="list">
              <li>
                Create an account in the console (top-right{" "}
                <strong>Sign in</strong>).
              </li>
              <li>
                Open <strong>API keys</strong> and create a key pair.
                Copy the secret — it is shown once.
              </li>
              <li>
                Install the SDK and call{" "}
                <code>DocuBridge.create()</code> with that pair.
              </li>
            </ol>
          </section>

          <section id="install" className="doc-section">
            <h2>Install</h2>
            <p>
              The client is a dependency-free ES module for Node.js 18+
              and ships its own TypeScript types.
            </p>

            <CodeBlock code={INSTALL_CODE} language="bash" title="npm" />

            <Alert tone="warning" title="Keep the secret server-side">
              Create the client on your backend. Never ship the API
              secret to a browser, mobile app or public repository.
            </Alert>
          </section>

          <section id="client" className="doc-section">
            <h2>Create a client</h2>
            <p>
              <code>DocuBridge.create()</code> validates the key pair
              before it resolves, so an invalid or revoked key fails
              immediately instead of on your first document.
            </p>

            <CodeBlock
              code={CLIENT_CODE}
              language="js"
              title="Create and verify"
            />

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>What it does</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>DocuBridge.create(options)</code>
                    </td>
                    <td>
                      Creates a client and verifies the key pair. Rejects
                      with <code>DocuBridgeError</code> when invalid.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>new DocuBridge(options)</code>
                    </td>
                    <td>
                      Creates a client without a check; the first call
                      validates the pair.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>db.verify()</code>
                    </td>
                    <td>
                      Re-checks the pair and returns{" "}
                      <code>{"{ success, key }"}</code>.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>db.getHealth()</code>
                    </td>
                    <td>
                      Resolves to <code>{"{ success, message }"}</code>{" "}
                      when the service is reachable.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              Keep the returned <code>db</code> object and reuse it
              across requests.
            </p>
          </section>

          <section id="generate" className="doc-section">
            <h2>JSON → PDF</h2>
            <p>
              Pass document metadata and rows to{" "}
              <code>jsonToPdf()</code>. You receive the PDF bytes, the
              filename and the content type.
            </p>

            <CodeBlock
              code={GENERATE_CODE}
              language="js"
              title="Generate a PDF"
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
                    <td>
                      1–500 entries of <code>{"{ key, value }"}</code>.
                    </td>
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
                    <td>Rendered as text.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              Rows flow onto new pages automatically; the header and
              footer repeat on every page.
            </p>
          </section>

          <section id="extract" className="doc-section">
            <h2>PDF → JSON</h2>
            <p>
              Pass a PDF as a <code>Buffer</code>,{" "}
              <code>Uint8Array</code>, <code>ArrayBuffer</code> or{" "}
              <code>Blob</code> to <code>pdfToJson()</code>.
            </p>

            <CodeBlock
              code={EXTRACT_CODE}
              language="js"
              title="Extract key-value pairs"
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
                      <code>pdf-text</code>, <code>ocr</code> or{" "}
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
                    <td>Value paired with the label.</td>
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
                      From 0–1. Text PDFs report <code>1</code>.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <Alert tone="info" title="Extraction quality">
              Pairs are detected by finding the largest gap between text
              on the same line. PDFs with clear label/value columns
              extract most reliably. OCR adds a few seconds per page.
            </Alert>
          </section>

          <section id="keys" className="doc-section">
            <h2>API keys</h2>
            <p>
              Keys belong to your account and are managed in the
              console under <strong>API keys</strong>.
            </p>

            <ul className="list">
              <li>
                Create one key pair per environment, such as{" "}
                <code>staging</code> and <code>production</code>.
              </li>
              <li>
                Copy the secret when it is shown — it cannot be
                recovered.
              </li>
              <li>
                Revoking a key takes effect immediately; calls made with
                it start failing.
              </li>
              <li>
                Rotate by creating a new pair, deploying it, then
                revoking the old one.
              </li>
            </ul>
          </section>

          <section id="errors" className="doc-section">
            <h2>Errors</h2>
            <p>
              Failed calls reject with <code>DocuBridgeError</code>,
              carrying the HTTP status, the service error code and the
              full payload.
            </p>

            <CodeBlock
              code={ERROR_CODE}
              language="js"
              title="Handle errors"
            />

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

            <h3>Common fixes</h3>

            <div className="table-wrap doc-table">
              <table className="table table-compact">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Code</th>
                    <th>Fix</th>
                  </tr>
                </thead>
                <tbody>
                  {HELP_ROWS.map((row) => (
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
            <h2>Limits</h2>

            <ul className="list">
              <li>Maximum PDF upload: 15 MB, one file per request.</li>
              <li>Maximum 500 key-value rows per generated document.</li>
              <li>
                Key up to 200 characters; company name and title up to
                150; subtitle up to 200; footer up to 300.
              </li>
              <li>
                Uploaded PDFs are deleted after extraction finishes.
              </li>
              <li>
                OCR runs locally — document data is not sent to third
                parties.
              </li>
            </ul>

            <p className="footer-note">
              Using a different language or runtime? See the raw
              contract in <code>docs/API.md</code> and{" "}
              <code>docs/openapi.yaml</code> in the repository.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
