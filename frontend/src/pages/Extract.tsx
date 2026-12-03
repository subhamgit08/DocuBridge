import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { Link } from "react-router-dom";

import { Alert } from "../components/Alert";
import { Badge } from "../components/Badge";
import { CodeBlock } from "../components/CodeBlock";
import { CopyButton } from "../components/CopyButton";
import { CredentialBar } from "../components/CredentialBar";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/icons";
import { extractPdf } from "../lib/api";
import type { ExtractionResult } from "../lib/api";
import { useCredentials } from "../lib/credentials";
import { describeRequestError } from "../lib/errors";
import type { RequestIssue } from "../lib/errors";
import { downloadJson, formatBytes } from "../lib/files";
import {
  extractionMethodLabel,
  pluralize
} from "../lib/format";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

function ConfidenceBar({ value }: { value: number }) {
  const normalized = Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : 0;
  const percent = Math.round(normalized * 100);

  return (
    <div className="confidence">
      <span className="confidence-track">
        <span
          className="confidence-fill"
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="confidence-label">{percent}%</span>
    </div>
  );
}

export function Extract() {
  const { credentials } = useCredentials();

  const inputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [issue, setIssue] = useState<RequestIssue | null>(null);
  const [result, setResult] = useState<ExtractionResult | null>(
    null
  );
  const [elapsed, setElapsed] = useState<number | null>(null);

  const pickFile = (selected: File) => {
    setIssue(null);

    const isPdf =
      selected.type === "application/pdf" ||
      selected.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setIssue({
        title: "Unsupported file",
        detail: "Only PDF files can be extracted."
      });
      return;
    }

    if (selected.size > MAX_FILE_BYTES) {
      setIssue({
        title: "File too large",
        detail: "Choose a PDF smaller than 15 MB."
      });
      return;
    }

    setFile(selected);
    setResult(null);
    setElapsed(null);
  };

  const resetFile = () => {
    setFile(null);
    setResult(null);
    setElapsed(null);
    setIssue(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleExtract = async () => {
    if (!file) {
      setIssue({
        title: "Select a PDF",
        detail: "Choose a file to extract key-value pairs from."
      });
      return;
    }

    setIssue(null);
    setLoading(true);
    setResult(null);
    setElapsed(null);

    const started = performance.now();

    try {
      const extracted = await extractPdf(file, credentials);
      setResult(extracted);
      setElapsed(Math.round(performance.now() - started));
    } catch (error) {
      setIssue(describeRequestError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);

    const dropped = event.dataTransfer.files?.[0];

    if (dropped) {
      pickFile(dropped);
    }
  };

  const prettyResult = result
    ? JSON.stringify(result, null, 2)
    : "";

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Tools"
        title="Extract key-value pairs from a PDF"
        description="Upload a digital or scanned PDF and get structured pairs back — with page numbers and confidence scores."
        actions={
          <Link to="/docs#extract" className="btn btn-secondary">
            <Icon name="book" size={16} />
            Endpoint docs
          </Link>
        }
      />

      <CredentialBar />

      {issue ? (
        <Alert
          tone="danger"
          title={issue.title}
          actions={
            issue.auth ? (
              <Link to="/keys" className="btn btn-secondary btn-sm">
                Open API keys
              </Link>
            ) : undefined
          }
        >
          {issue.detail}
        </Alert>
      ) : null}

      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Upload a PDF</h2>
            <p className="card-sub">
              Digital PDFs use their text layer. Scanned pages fall
              back to OCR automatically.
            </p>
          </div>
          <Badge tone="gray">Max 15 MB</Badge>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(event) => {
            const selected = event.target.files?.[0];

            if (selected) {
              pickFile(selected);
            }

            event.target.value = "";
          }}
        />

        {file ? (
          <div className="file-chip">
            <span className="file-icon">
              <Icon name="file" size={20} />
            </span>

            <div className="file-meta">
              <strong>{file.name}</strong>
              <span>{formatBytes(file.size)}</span>
            </div>

            <div className="row-actions end">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => inputRef.current?.click()}
              >
                Change
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label="Remove file"
                onClick={resetFile}
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          </div>
        ) : (
          <div
            className={
              dragging ? "dropzone is-dragging" : "dropzone"
            }
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span className="dropzone-icon">
              <Icon name="scan" size={24} />
            </span>
            <strong>Drop a PDF here, or click to browse</strong>
            <span className="dropzone-sub">
              Text-based and scanned documents are supported
            </span>
          </div>
        )}

        <div className="action-bar">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => void handleExtract()}
            disabled={loading || !file}
          >
            {loading ? (
              <>
                <span className="spinner" />
                Extracting… OCR may take a moment
              </>
            ) : (
              <>
                <Icon name="scan" size={17} />
                Extract key-value pairs
              </>
            )}
          </button>

          <span className="action-note mono">
            POST /api/v1/documents/extract
          </span>
        </div>
      </section>

      {result ? (
        <section className="card card-flush result-card">
          <div className="result-header">
            <div className="result-title">
              <h2 className="card-title">Extracted data</h2>

              <div className="chip-row">
                <Badge
                  tone={
                    result.extractionMethod === "ocr"
                      ? "amber"
                      : "green"
                  }
                >
                  {extractionMethodLabel(result.extractionMethod)}
                </Badge>
                <span className="meta-chip">
                  {pluralize(result.totalPages, "page")}
                </span>
                <span className="meta-chip">
                  {pluralize(result.totalPairs, "pair")}
                </span>
                {elapsed !== null ? (
                  <span className="meta-chip">{elapsed} ms</span>
                ) : null}
              </div>
            </div>

            <div className="row-actions">
              <CopyButton value={prettyResult} label="Copy JSON" />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadJson(result, "extracted-data.json")
                }
              >
                <Icon name="download" size={14} />
                Download JSON
              </button>
            </div>
          </div>

          {result.data.length === 0 ? (
            <div className="card-body">
              <Alert tone="warning" title="No pairs found">
                The PDF did not contain rows with a clear key-value
                gap. Try a document with labels in one column and
                values in another.
              </Alert>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Key</th>
                    <th>Value</th>
                    <th>Page</th>
                    <th>Confidence</th>
                  </tr>
                </thead>

                <tbody>
                  {result.data.map((pair, index) => (
                    <tr
                      key={`${pair.pageNumber}-${index}-${pair.key}`}
                    >
                      <td className="muted">{index + 1}</td>
                      <td>
                        <strong>{pair.key}</strong>
                      </td>
                      <td>{pair.value}</td>
                      <td className="muted">{pair.pageNumber}</td>
                      <td>
                        <ConfidenceBar value={pair.confidence} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="raw-json">
            <details>
              <summary>
                <span>
                  <Icon name="terminal" size={15} />
                  Raw JSON response
                </span>
                <Icon
                  name="chevron-right"
                  size={14}
                  className="details-chevron"
                />
              </summary>

              <div className="raw-json-body">
                <CodeBlock code={prettyResult} language="json" />
              </div>
            </details>
          </div>
        </section>
      ) : null}

      <p className="footer-note">
        Extraction works best when labels and values are separated by a
        clear horizontal gap. Temporary uploads are deleted after
        processing.
      </p>
    </div>
  );
}
