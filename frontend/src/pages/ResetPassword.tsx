import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Alert } from "../components/Alert";
import { Icon } from "../components/icons";
import { resetPassword } from "../lib/api";
import { describeRequestError } from "../lib/errors";

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get("email")?.trim() ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!/^\d{6}$/.test(otp.trim())) {
      setError("Enter the six-digit reset code.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await resetPassword(email.trim(), otp.trim(), password);
      setDone(true);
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
          <h1>Choose a new password</h1>
          <p>
            Enter the one-time code shown when you requested the
            reset, then pick a new password.
          </p>
        </div>

        {done ? (
          <div className="auth-form">
            <Alert tone="success" title="Password updated">
              You can now sign in with your new password. Existing
              sessions have been signed out.
            </Alert>
            <Link
              to="/login?reset=success"
              className="btn btn-primary btn-block"
            >
              <Icon name="lock" size={15} />
              Sign in
            </Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="reset-account-email">Email</label>
              <input
                id="reset-account-email"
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
              <label htmlFor="reset-otp">Reset code</label>
              <input
                id="reset-otp"
                className="input"
                inputMode="numeric"
                pattern="\d{6}"
                value={otp}
                onChange={(event) =>
                  setOtp(
                    event.target.value.replace(/\D/g, "").slice(0, 6)
                  )
                }
                placeholder="123456"
                autoComplete="one-time-code"
                maxLength={6}
                required
                disabled={submitting}
              />
            </div>

            <div className="field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
                disabled={submitting}
              />
            </div>

            <div className="field">
              <label htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                className="input"
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder="Repeat your new password"
                autoComplete="new-password"
                minLength={8}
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
                  Updating…
                </>
              ) : (
                <>
                  <Icon name="check" size={15} />
                  Update password
                </>
              )}
            </button>
          </form>
        )}

        {error ? <Alert tone="danger">{error}</Alert> : null}

        <p className="auth-foot">
          Need another code?{" "}
          <Link to="/forgot-password">Start over</Link>
        </p>
      </section>
    </div>
  );
}
