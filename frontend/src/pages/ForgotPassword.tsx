import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import { Alert } from "../components/Alert";
import { Icon } from "../components/icons";
import { requestPasswordReset } from "../lib/api";
import type { PasswordResetRequest } from "../lib/api";
import { useAuth } from "../lib/auth";
import { describeRequestError } from "../lib/errors";

export function ForgotPassword() {
  const { user, status } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PasswordResetRequest | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  if (status === "ready" && user) {
    return <Navigate to="/keys" replace />;
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSubmitting(true);
    setError(null);

    try {
      setResult(await requestPasswordReset(email.trim()));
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
            <Icon name="lock" size={22} />
          </span>
          <h1>Reset your password</h1>
          <p>
            Enter the email tied to your account to generate a
            one-time reset code.
          </p>
        </div>

        {result ? (
          <div className="auth-form">
            {result.otp ? (
              <Alert
                tone="success"
                title="Your password reset code"
                actions={
                  <Link
                    className="btn btn-primary"
                    to={`/reset-password?email=${encodeURIComponent(
                      email.trim()
                    )}`}
                  >
                    Continue to reset
                  </Link>
                }
              >
                <p className="otp-code">{result.otp}</p>
                <p>
                  Enter this code on the reset page. It expires in{" "}
                  {result.expiresInMinutes ?? 10} minutes and works
                  once.
                </p>
                <p className="small muted">
                  Demo build: no email is sent, so the code is shown
                  here.
                </p>
              </Alert>
            ) : (
              <Alert tone="info" title="Check your email">
                {result.message}
              </Alert>
            )}

            <Link to="/login" className="btn btn-secondary btn-block">
              <Icon name="arrow-right" size={15} />
              Back to sign in
            </Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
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

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner" />
                  Generating…
                </>
              ) : (
                <>
                  <Icon name="lock" size={15} />
                  Generate reset code
                </>
              )}
            </button>
          </form>
        )}

        {error ? <Alert tone="danger">{error}</Alert> : null}

        <p className="auth-foot">
          Remembered it? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </div>
  );
}
