import { API_BASE, ApiError } from "./api";

export type RequestIssue = {
  title: string;
  detail: string;
  auth?: boolean;
};

export const describeRequestError = (
  error: unknown
): RequestIssue => {
  if (error instanceof ApiError) {
    if (error.status === 401 && error.code === "AUTH_REQUIRED") {
      return {
        title: "Sign in required",
        detail: `${error.message} Sign in to manage your API keys.`,
        auth: true
      };
    }

    if (error.status === 401 && error.code === "INVALID_LOGIN") {
      return {
        title: "Sign in failed",
        detail: error.message
      };
    }

    if (error.status === 409 && error.code === "EMAIL_IN_USE") {
      return {
        title: "Email already registered",
        detail: `${error.message} Sign in instead, or use another email.`
      };
    }

    if (error.status === 400 && error.code === "INVALID_RESET_OTP") {
      return {
        title: "Reset code not accepted",
        detail: `${error.message}. Request a new code.`
      };
    }

    if (error.status === 429) {
      return {
        title: "Too many attempts",
        detail: `${error.message}.`
      };
    }

    if (error.status === 401) {
      return {
        title: "API key required",
        detail: `${error.message} Create or activate a key on the API keys page.`,
        auth: true
      };
    }

    if (error.status === 403) {
      return {
        title: "API key revoked",
        detail: error.message,
        auth: true
      };
    }

    if (error.status === 503) {
      return {
        title: "Service unavailable",
        detail: error.message,
        auth: true
      };
    }

    if (error.status === 413) {
      return {
        title: "File too large",
        detail: error.message
      };
    }

    return {
      title: `Request failed (${error.status})`,
      detail: error.message
    };
  }

  if (error instanceof TypeError) {
    return {
      title: "Cannot reach the API",
      detail: `Check that the backend is running at ${API_BASE}.`
    };
  }

  return {
    title: "Something went wrong",
    detail:
      error instanceof Error ? error.message : "Unknown error."
  };
};
