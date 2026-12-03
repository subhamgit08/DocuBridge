export interface GenerateDocument {
  companyName: string;
  title: string;
  subtitle?: string;
  footerText?: string;
}

export interface KeyValueRow {
  key: string;
  value: string | number | boolean;
}

export interface GenerateInput {
  document: GenerateDocument;
  data: KeyValueRow[];
}

export interface GeneratedPdf {
  pdf: Uint8Array;
  filename: string;
  contentType: string;
}

export interface ExtractedPair {
  key: string;
  value: string;
  pageNumber: number;
  confidence: number;
}

export interface ExtractionResult {
  extractionMethod: "pdf-text" | "ocr" | "mixed";
  totalPages: number;
  totalPairs: number;
  data: ExtractedPair[];
}

export interface HealthResult {
  success: boolean;
  message: string;
}

export interface ApiKeyInfo {
  keyId: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface VerifyResult {
  success: boolean;
  key: ApiKeyInfo | null;
}

export interface DocuBridgeOptions {
  apiKey: string;
  apiSecret: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

export class DocuBridgeError extends Error {
  status: number;
  code: string | null;
  payload: unknown;
  constructor(
    message: string,
    options?: { status?: number; code?: string | null; payload?: unknown }
  );
}

export class DocuBridge {
  constructor(options: DocuBridgeOptions);

  static create(options: DocuBridgeOptions): Promise<DocuBridge>;

  getHealth(): Promise<HealthResult>;

  verify(): Promise<VerifyResult>;

  jsonToPdf(input: GenerateInput): Promise<GeneratedPdf>;

  pdfToJson(
    file: Blob | ArrayBuffer | Uint8Array,
    options?: { filename?: string }
  ): Promise<ExtractionResult>;

  generatePdf(input: GenerateInput): Promise<GeneratedPdf>;

  extractPdf(
    file: Blob | ArrayBuffer | Uint8Array,
    options?: { filename?: string }
  ): Promise<ExtractionResult>;
}
