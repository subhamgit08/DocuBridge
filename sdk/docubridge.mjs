const DEFAULT_BASE_URL = "http://localhost:5000";

export class DocuBridgeError extends Error {
  constructor(message, { status = 0, code = null, payload = null } = {}) {
    super(message);
    this.name = "DocuBridgeError";
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export class DocuBridge {
  constructor({ apiKey, apiSecret, baseUrl = DEFAULT_BASE_URL, fetch: fetchImpl } = {}) {
    if (!apiKey || !apiSecret) {
      throw new TypeError("DocuBridge requires both apiKey and apiSecret.");
    }

    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.fetch = fetchImpl ?? globalThis.fetch;

    if (typeof this.fetch !== "function") {
      throw new TypeError(
        "No fetch implementation found. Use Node.js 18+ or pass { fetch }."
      );
    }
  }

  /**
   * Create a client and verify the key pair before resolving.
   */
  static async create(options) {
    const client = new DocuBridge(options);

    await client.verify();

    return client;
  }

  async getHealth() {
    const response = await this.fetch(`${this.baseUrl}/api/health`);

    return parseJson(response);
  }

  /**
   * Check that the configured key pair is valid.
   */
  async verify() {
    const response = await this.fetch(`${this.baseUrl}/api/v1/auth/key`, {
      headers: this.authHeaders()
    });

    return parseJson(response);
  }

  /**
   * Build a PDF from document metadata and key-value rows.
   * @returns {Promise<{ pdf: Uint8Array, filename: string, contentType: string }>}
   */
  async generatePdf({ document, data } = {}) {
    const response = await this.fetch(
      `${this.baseUrl}/api/v1/documents/generate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...this.authHeaders()
        },
        body: JSON.stringify({ document, data })
      }
    );

    if (!response.ok) {
      throw await toDocuBridgeError(response);
    }

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/pdf")) {
      throw new DocuBridgeError("Expected a PDF response from the API.", {
        status: response.status
      });
    }

    return {
      pdf: new Uint8Array(await response.arrayBuffer()),
      filename:
        filenameFrom(response.headers.get("content-disposition")) ||
        "document.pdf",
      contentType
    };
  }

  /**
   * Alias for `generatePdf()`.
   */
  async jsonToPdf(input) {
    return this.generatePdf(input);
  }

  /**
   * Extract key-value pairs from a PDF.
   * @param {Blob | ArrayBuffer | Uint8Array} file
   * @param {{ filename?: string }} [options]
   * @returns {Promise<object>} The `result` object from the API.
   */
  async extractPdf(file, { filename = "document.pdf" } = {}) {
    if (!file) {
      throw new TypeError(
        "extractPdf() requires a PDF as Blob, ArrayBuffer or Uint8Array."
      );
    }

    const form = new FormData();

    if (typeof Blob !== "undefined" && file instanceof Blob) {
      form.append("pdf", file, file.name || filename);
    } else {
      const bytes =
        file instanceof Uint8Array ? file : new Uint8Array(file);

      form.append(
        "pdf",
        new Blob([bytes], { type: "application/pdf" }),
        filename
      );
    }

    const response = await this.fetch(
      `${this.baseUrl}/api/v1/documents/extract`,
      {
        method: "POST",
        headers: this.authHeaders(),
        body: form
      }
    );

    if (!response.ok) {
      throw await toDocuBridgeError(response);
    }

    const payload = await parseJson(response);

    return payload.result;
  }

  /**
   * Alias for `extractPdf()`.
   */
  async pdfToJson(file, options) {
    return this.extractPdf(file, options);
  }

  authHeaders() {
    return {
      "x-api-key": this.apiKey,
      "x-api-secret": this.apiSecret
    };
  }
}

async function parseJson(response) {
  if (!response.ok) {
    throw await toDocuBridgeError(response);
  }

  return response.json();
}

async function toDocuBridgeError(response) {
  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return new DocuBridgeError(
    payload?.message || `Request failed with status ${response.status}.`,
    {
      status: response.status,
      code: payload?.code ?? null,
      payload
    }
  );
}

function filenameFrom(header) {
  if (!header) {
    return null;
  }

  const match =
    /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(header);

  if (!match) {
    return null;
  }

  try {
    return decodeURIComponent(match[1] || match[2]);
  } catch {
    return match[1] || match[2];
  }
}
