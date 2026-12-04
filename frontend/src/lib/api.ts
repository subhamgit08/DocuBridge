export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export type ApiCredentials = {
  keyId: string;
  secret: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  apiKeyCount?: number;
  createdAt?: string | null;
  lastLoginAt?: string | null;
};

export type ApiKeySummary = {
  keyId: string;
  name: string;
  createdAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

export type CreatedApiKey = ApiKeySummary & {
  secret: string;
};

export type DocumentInfo = {
  companyName: string;
  title: string;
  subtitle?: string;
  footerText?: string;
};

export type KeyValueEntry = {
  key: string;
  value: string;
};

export type GeneratePayload = {
  document: DocumentInfo;
  data: KeyValueEntry[];
};

export type ExtractedPair = {
  key: string;
  value: string;
  pageNumber: number;
  confidence: number;
};

export type ExtractionResult = {
  extractionMethod: string;
  totalPages: number;
  totalPairs: number;
  data: ExtractedPair[];
};

export type GeneratedPdf = {
  blob: Blob;
  fileName: string;
};

export type HealthStatus = {
  online: boolean;
  message: string;
  latencyMs: number;
};

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 0, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const parseJson = async (response: Response): Promise<unknown> => {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const asRecord = (value: unknown): Record<string, unknown> | null => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
};

const toApiError = async (response: Response): Promise<ApiError> => {
  const body = asRecord(await parseJson(response));

  const message =
    typeof body?.message === "string"
      ? body.message
      : `Request failed with status ${response.status}`;

  const code =
    typeof body?.code === "string" ? body.code : undefined;

  return new ApiError(message, response.status, code);
};

const authHeaders = (
  credentials?: ApiCredentials | null
): Record<string, string> => {
  if (!credentials) {
    return {};
  }

  return {
    "x-api-key": credentials.keyId,
    "x-api-secret": credentials.secret
  };
};

export const checkHealth = async (): Promise<HealthStatus> => {
  const started = performance.now();

  try {
    const response = await fetch(`${API_BASE}/api/health`, {
      credentials: "include",
      signal: AbortSignal.timeout(6000)
    });

    const body = asRecord(await parseJson(response));

    return {
      online: response.ok && body?.success === true,
      message:
        typeof body?.message === "string"
          ? body.message
          : response.statusText,
      latencyMs: Math.round(performance.now() - started)
    };

  } catch {
    return {
      online: false,
      message: "API unreachable",
      latencyMs: 0
    };
  }
};

export const listApiKeys = async (): Promise<ApiKeySummary[]> => {
  const response = await fetch(`${API_BASE}/api/v1/keys`, {
    credentials: "include"
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));

  return Array.isArray(body?.keys)
    ? (body.keys as ApiKeySummary[])
    : [];
};

export const createApiKey = async (
  name: string
): Promise<CreatedApiKey> => {
  const response = await fetch(`${API_BASE}/api/v1/keys`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name })
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));
  const key = asRecord(body?.key);

  if (
    !key ||
    typeof key.keyId !== "string" ||
    typeof key.secret !== "string"
  ) {
    throw new ApiError("The API returned an unexpected key payload.");
  }

  return key as unknown as CreatedApiKey;
};

export const revokeApiKey = async (keyId: string): Promise<void> => {
  const response = await fetch(
    `${API_BASE}/api/v1/keys/${encodeURIComponent(keyId)}`,
    { method: "DELETE", credentials: "include" }
  );

  if (!response.ok) {
    throw await toApiError(response);
  }
};

export const generatePdf = async (
  payload: GeneratePayload,
  credentials?: ApiCredentials | null
): Promise<GeneratedPdf> => {
  const response = await fetch(
    `${API_BASE}/api/v1/documents/generate`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(credentials)
      },
      body: JSON.stringify(payload)
    }
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";

  let fileName = "docubridge-document.pdf";
  const match = /filename="?([^";]+)"?/i.exec(disposition);

  if (match?.[1]) {
    try {
      fileName = decodeURIComponent(match[1].trim());
    } catch {
      fileName = match[1].trim();
    }
  }

  return { blob, fileName };
};

export const extractPdf = async (
  file: File,
  credentials?: ApiCredentials | null
): Promise<ExtractionResult> => {
  const form = new FormData();
  form.append("pdf", file);

  const response = await fetch(
    `${API_BASE}/api/v1/documents/extract`,
    {
      method: "POST",
      credentials: "include",
      headers: authHeaders(credentials),
      body: form
    }
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));
  const result = asRecord(body?.result);

  if (!result) {
    throw new ApiError(
      "The API returned an unexpected extraction payload."
    );
  }

  return result as unknown as ExtractionResult;
};

export const getCurrentUser = async (): Promise<AuthUser | null> => {
  const response = await fetch(`${API_BASE}/api/v1/auth/me`, {
    credentials: "include"
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));
  const user = asRecord(body?.user);

  return user ? (user as unknown as AuthUser) : null;
};

const submitAuth = async (
  path: string,
  payload: Record<string, string>
): Promise<AuthUser> => {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));
  const user = asRecord(body?.user);

  if (!user || typeof user.id !== "string") {
    throw new ApiError("The API returned an unexpected account payload.");
  }

  return user as unknown as AuthUser;
};

export type SignupInput = {
  name: string;
  email: string;
  password: string;
};

export const signUp = (input: SignupInput): Promise<AuthUser> =>
  submitAuth("/api/v1/auth/signup", { ...input });

export const logIn = (
  email: string,
  password: string
): Promise<AuthUser> =>
  submitAuth("/api/v1/auth/login", { email, password });

export const logOut = async (): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/v1/auth/logout`, {
    method: "POST",
    credentials: "include"
  });

  if (!response.ok) {
    throw await toApiError(response);
  }
};

export const googleAuthUrl = (redirect?: string): string =>
  `${API_BASE}/api/v1/auth/google${
    redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""
  }`;

export type PasswordResetRequest = {
  message: string;
  otp?: string;
  expiresInMinutes?: number;
};

export const requestPasswordReset = async (
  email: string
): Promise<PasswordResetRequest> => {
  const response = await fetch(
    `${API_BASE}/api/v1/auth/forgot-password`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email })
    }
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));

  return {
    message:
      typeof body?.message === "string"
        ? body.message
        : "If an account exists for that email, a reset code is available.",
    otp: typeof body?.otp === "string" ? body.otp : undefined,
    expiresInMinutes:
      typeof body?.expiresInMinutes === "number"
        ? body.expiresInMinutes
        : undefined
  };
};

export const resetPassword = async (
  email: string,
  otp: string,
  password: string
): Promise<string> => {
  const response = await fetch(
    `${API_BASE}/api/v1/auth/reset-password`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, otp, password })
    }
  );

  if (!response.ok) {
    throw await toApiError(response);
  }

  const body = asRecord(await parseJson(response));

  return typeof body?.message === "string"
    ? body.message
    : "Password updated. Sign in with your new password.";
};
