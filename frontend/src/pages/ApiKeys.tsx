import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import { Alert } from "../components/Alert";
import { Badge } from "../components/Badge";
import type { BadgeTone } from "../components/Badge";
import { CopyButton } from "../components/CopyButton";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/PageHeader";
import { Icon } from "../components/icons";
import { createApiKey, listApiKeys, revokeApiKey } from "../lib/api";
import type { ApiKeySummary, CreatedApiKey } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useCredentials } from "../lib/credentials";
import { describeRequestError } from "../lib/errors";
import {
  formatDate,
  formatRelative,
  pluralize
} from "../lib/format";

export function ApiKeys() {
  const { credentials, setCredentials, clearCredentials } =
    useCredentials();
  const { user, status: authStatus } = useAuth();

  const [keys, setKeys] = useState<ApiKeySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState<string | null>(
    null
  );
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(
    null
  );
  const [created, setCreated] = useState<CreatedApiKey | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const list = await listApiKeys();
      setKeys(list);
      setServiceError(null);
    } catch (error) {
      setServiceError(describeRequestError(error).detail);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authStatus === "ready" && user) {
      void load();
    }
  }, [authStatus, user, load]);

  if (authStatus === "loading") {
    return (
      <div className="stack-lg">
        <div className="inline-loading">
          <span className="spinner spinner-dark" />
          Checking your session…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" state={{ from: "/keys" }} replace />
    );
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = name.trim();

    if (!trimmed) {
      setFormError('Give the key a name, e.g. "Finance Ops".');
      return;
    }

    setCreating(true);
    setFormError(null);
    setActionError(null);

    try {
      const key = await createApiKey(trimmed);

      setCreated(key);
      setKeys((previous) => [key, ...previous]);
      setCredentials({
        keyId: key.keyId,
        secret: key.secret,
        name: key.name
      });
      setName("");
    } catch (error) {
      setFormError(describeRequestError(error).detail);
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (key: ApiKeySummary) => {
    const confirmed = window.confirm(
      `Revoke "${key.name}"? Any client using this key will stop working immediately.`
    );

    if (!confirmed) {
      return;
    }

    setRevoking(key.keyId);
    setActionError(null);

    try {
      await revokeApiKey(key.keyId);

      setKeys((previous) =>
        previous.map((item) =>
          item.keyId === key.keyId
            ? { ...item, revokedAt: new Date().toISOString() }
            : item
        )
      );

      if (credentials?.keyId === key.keyId) {
        clearCredentials();
      }
    } catch (error) {
      setActionError(describeRequestError(error).detail);
    } finally {
      setRevoking(null);
    }
  };

  const storeState: { label: string; tone: BadgeTone } = loading
    ? { label: "Checking storage", tone: "gray" }
    : serviceError
      ? { label: "MongoDB required", tone: "amber" }
      : { label: "Storage ready", tone: "green" };

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Workspace"
        title="API keys"
        description={`Create key pairs for server-to-server access. Keys belong to ${user.email}; the key ID identifies the credential and the secret signs each request.`}
        actions={
          <Link to="/docs" className="btn btn-secondary">
            <Icon name="book" size={16} />
            API reference
          </Link>
        }
      />

      {serviceError ? (
        <Alert
          tone="warning"
          title="API key storage is not configured"
          actions={
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void load()}
            >
              <Icon name="refresh" size={14} />
              Retry connection
            </button>
          }
        >
          <p>{serviceError}</p>
          <p>
            Add your MongoDB connection string to{" "}
            <code>backend/.env</code>, then restart the API:
          </p>
          <pre className="inline-pre">{`MONGODB_URI=mongodb+srv://user:pass@cluster/docubridge
API_KEY_AUTH_ENABLED=true`}</pre>
        </Alert>
      ) : null}

      <section className="card key-create-card">
        <div className="key-create-head">
          <div>
            <h2 className="card-title">Create a key pair</h2>
            <p className="card-sub">
              Keys are scoped to your account. Use one key per
              service or environment.
            </p>
          </div>
          <Badge tone={storeState.tone}>{storeState.label}</Badge>
        </div>

        <form className="key-create" onSubmit={handleCreate}>
          <div className="field grow">
            <label htmlFor="key-name">Key name</label>
            <input
              id="key-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Finance Ops — Sandbox"
              maxLength={80}
              disabled={creating || Boolean(serviceError)}
              autoComplete="off"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={creating || Boolean(serviceError)}
          >
            {creating ? (
              <>
                <span className="spinner" />
                Creating…
              </>
            ) : (
              <>
                <Icon name="plus" size={16} />
                Create API key
              </>
            )}
          </button>
        </form>

        {formError ? <Alert tone="danger">{formError}</Alert> : null}

        <p className="hint">
          <Icon name="lock" size={13} />
          The secret is shown once. Only a SHA-256 hash is stored on the
          server.
        </p>
      </section>

      <section className="card card-flush">
        <div className="card-head">
          <div>
            <h2 className="card-title">Your keys</h2>
            <p className="card-sub">
              {keys.length > 0
                ? `${pluralize(keys.length, "key")} in your account`
                : "Keys you create will appear here"}
            </p>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void load()}
            disabled={loading}
          >
            <Icon
              name="refresh"
              size={14}
              className={loading ? "spin" : undefined}
            />
            Refresh
          </button>
        </div>

        {actionError ? (
          <div className="card-body">
            <Alert tone="danger">{actionError}</Alert>
          </div>
        ) : null}

        {serviceError ? null : loading ? (
          <div className="inline-loading">
            <span className="spinner spinner-dark" />
            Loading keys…
          </div>
        ) : keys.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Icon name="key" size={22} />
            </span>
            <strong>No API keys yet</strong>
            <p>
              Create your first key pair above, then use it in the PDF
              tools or your own client.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key ID</th>
                  <th className="hide-sm">Created</th>
                  <th>Last used</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {keys.map((key) => {
                  const revoked = Boolean(key.revokedAt);
                  const isActive =
                    !revoked && credentials?.keyId === key.keyId;

                  return (
                    <tr
                      key={key.keyId}
                      className={revoked ? "is-revoked" : undefined}
                    >
                      <td>
                        <strong>{key.name}</strong>
                      </td>

                      <td>
                        <div className="key-cell">
                          <code>{key.keyId}</code>
                          <CopyButton value={key.keyId} />
                        </div>
                      </td>

                      <td className="hide-sm muted">
                        {formatDate(key.createdAt)}
                      </td>

                      <td className="muted">
                        {formatRelative(key.lastUsedAt)}
                      </td>

                      <td>
                        {revoked ? (
                          <Badge tone="red">Revoked</Badge>
                        ) : isActive ? (
                          <Badge tone="accent">In use</Badge>
                        ) : (
                          <Badge tone="green">Active</Badge>
                        )}
                      </td>

                      <td>
                        <div className="row-actions end">
                          {isActive ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={clearCredentials}
                            >
                              Forget
                            </button>
                          ) : null}

                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => void handleRevoke(key)}
                            disabled={
                              revoked || revoking === key.keyId
                            }
                          >
                            {revoking === key.keyId
                              ? "Revoking…"
                              : "Revoke"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={created !== null}
        title="API key created"
        onClose={() => setCreated(null)}
      >
        {created ? (
          <div className="stack">
            <p className="modal-lead">
              Copy the secret now. It is shown only once and cannot be
              recovered later.
            </p>

            <div className="secret-row">
              <span className="secret-label">Key ID</span>
              <div className="secret-value">
                <code>{created.keyId}</code>
                <CopyButton value={created.keyId} />
              </div>
            </div>

            <div className="secret-row">
              <span className="secret-label">Secret key</span>
              <div className="secret-value">
                <code>{created.secret}</code>
                <CopyButton value={created.secret} />
              </div>
            </div>

            <Alert tone="success" title="Active in this browser">
              Requests from the PDF tools now include this key. The API
              only returns document results to a valid key pair.
            </Alert>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCreated(null)}
              >
                I've stored the secret
              </button>
              <Link
                to="/generate"
                className="btn btn-secondary"
                onClick={() => setCreated(null)}
              >
                Try it now
              </Link>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
