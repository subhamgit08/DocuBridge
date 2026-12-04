import { useState } from "react";
import type { FormEvent } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams
} from "react-router-dom";

import { Alert } from "../components/Alert";
import type { AlertTone } from "../components/Alert";
import { GoogleMark } from "../components/GoogleMark";
import { Icon } from "../components/icons";
import { googleAuthUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import { describeRequestError } from "../lib/errors";

type Mode = "login" | "signup";

const OAUTH_ALERTS: Record<
  string,
  { tone: AlertTone; title: string; body: string }
> = {
  unavailable: {
    tone: "warning",
    title: "Google sign-in unavailable",
    body: "Google OAuth is not configured on the server yet. Use email and password, or add Google credentials to the backend .env file."
  },
  denied: {
    tone: "info",
    title: "Google sign-in cancelled",
    body: "You can try again or sign in with your email."
  },
  unverified: {
    tone: "danger",
    title: "Email not verified",
    body: "Google did not report a verified email for this account."
  },
  failed: {
    tone: "danger",
    title: "Google sign-in failed",
    body: "We could not complete the Google sign-in. Please try again."
  }
};

export function Login() {
  const { user, status, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const oauthAlert =
    OAUTH_ALERTS[searchParams.get("oauth") ?? ""] ?? null;
  const resetDone = searchParams.get("reset") === "success";

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? "/keys";

  if (status === "ready" && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (mode === "signup" && !name.trim()) {
      setError("Enter your name.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (mode === "signup") {
        await signup({
          name: name.trim(),
          email: email.trim(),
          password
        });
      } else {
        await login(email.trim(), password);
      }

      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setError(describeRequestError(requestError).detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-card">
        <div className="auth-head">
          <span className="auth-mark">
            <Icon name="shield" size={22} />
          </span>
          <h1>
            {mode === "login"
              ? "Sign in to DocuBridge"
              : "Create your account"}
          </h1>
          <p>
            {mode === "login"
              ? "Your API keys and document tools are tied to your session."
              : "One account for your API keys and document workspace."}
          </p>
        </div>

        {oauthAlert ? (
          <Alert tone={oauthAlert.tone} title={oauthAlert.title}>
            {oauthAlert.body}
          </Alert>
        ) : null}

        {resetDone ? (
          <Alert tone="success" title="Password updated">
            Sign in with your new password.
          </Alert>
        ) : null}

        <div className="auth-tabs" role="tablist" aria-label="Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={
              mode === "login" ? "auth-tab is-active" : "auth-tab"
            }
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={
              mode === "signup" ? "auth-tab is-active" : "auth-tab"
            }
            onClick={() => switchMode("signup")}
          >
            Create account
          </button>
        </div>

        <a
          className="btn btn-google btn-block"
          href={googleAuthUrl(redirectTo)}
        >
          <GoogleMark size={17} />
          Continue with Google
        </a>
        <div className="auth-divider">or use your email</div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "signup" ? (
            <div className="field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Finance Operations"
                autoComplete="name"
                maxLength={80}
                disabled={submitting}
              />
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              required
              disabled={submitting}
            />
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="auth-password">Password</label>
              {mode === "login" ? (
                <Link className="auth-link" to="/forgot-password">
                  Forgot password?
                </Link>
              ) : null}
            </div>
            <input
              id="auth-password"
              className="input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                mode === "signup"
                  ? "At least 8 characters"
                  : "Your password"
              }
              autoComplete={
                mode === "signup"
                  ? "new-password"
                  : "current-password"
              }
              minLength={mode === "signup" ? 8 : undefined}
              required
              disabled={submitting}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="spinner" />
                {mode === "signup"
                  ? "Creating account…"
                  : "Signing in…"}
              </>
            ) : (
              <>
                <Icon name="lock" size={15} />
                {mode === "signup"
                  ? "Create account"
                  : "Sign in"}
              </>
            )}
          </button>
        </form>

        {error ? <Alert tone="danger">{error}</Alert> : null}

        <p className="auth-foot">
          Sessions last 7 days and are stored in an httpOnly cookie.
          Passwords are hashed with scrypt.{" "}
          <Link to="/docs#authentication">How auth works</Link>
        </p>
      </section>
    </div>
  );
}
