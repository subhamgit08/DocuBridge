import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

import { checkHealth } from "../lib/api";
import type { HealthStatus } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useCredentials } from "../lib/credentials";
import { maskKeyId } from "../lib/format";
import { useTheme } from "../lib/theme";
import { Icon } from "./icons";
import type { IconName } from "./icons";

type NavItem = {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
};

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Overview", icon: "grid", end: true },
      { to: "/keys", label: "API keys", icon: "key" }
    ]
  },
  {
    label: "Tools",
    items: [
      { to: "/generate", label: "Generate PDF", icon: "file" },
      { to: "/extract", label: "Extract data", icon: "scan" }
    ]
  },
  {
    label: "Resources",
    items: [{ to: "/docs", label: "API reference", icon: "book" }]
  }
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/login": "Sign in",
  "/forgot-password": "Reset password",
  "/reset-password": "New password",
  "/keys": "API keys",
  "/generate": "Generate PDF",
  "/extract": "Extract data",
  "/docs": "API reference"
};

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { credentials } = useCredentials();
  const { user, status: authStatus, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);

    try {
      await logout();
    } catch {
      setSigningOut(false);
      return;
    }

    setSigningOut(false);
  };

  const initials = user
    ? user.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0] ?? "")
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      const status = await checkHealth();

      if (active) {
        setHealth(status);
      }
    };

    void refresh();
    const interval = window.setInterval(refresh, 20_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const pageTitle =
    PAGE_TITLES[location.pathname] ?? "Workspace";

  return (
    <div className="shell">
      {menuOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside className={menuOpen ? "sidebar is-open" : "sidebar"}>
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Icon name="bridge" size={20} />
          </span>
          <span className="brand-text">
            <span className="brand-name">DocuBridge</span>
            <span className="brand-sub">Document API</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Primary">
          {NAV_SECTIONS.map((section) => (
            <div className="nav-section" key={section.label}>
              <span className="nav-label">{section.label}</span>

              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive ? "nav-link is-active" : "nav-link"
                  }
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-card">
            <span className="sidebar-card-label">Service</span>
            <code className="sidebar-url">Document API</code>
            <div className="sidebar-card-foot">
              <span
                className={
                  health?.online ? "dot dot-green" : "dot dot-red"
                }
              />
              {health === null
                ? "Checking API…"
                : health.online
                  ? `Healthy · ${health.latencyMs} ms`
                  : "API unreachable"}
            </div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              aria-label="Open navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="menu" size={20} />
            </button>

            <div className="crumbs">
              <span>Workspace</span>
              <Icon
                name="chevron-right"
                size={13}
                className="crumb-sep"
              />
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="icon-btn theme-toggle"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              title={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
            </button>

            <span
              className={
                health === null
                  ? "status-pill is-checking"
                  : health.online
                    ? "status-pill is-online"
                    : "status-pill is-offline"
              }
              title={health?.message ?? "Checking API health"}
            >
              <span className="status-dot" />
              {health === null
                ? "Checking"
                : health.online
                  ? "API online"
                  : "API offline"}
            </span>

            <span className="env-chip">sandbox</span>

            {authStatus === "loading" ? null : user ? (
              <span
                className="user-chip"
                title={`${user.name} · ${user.email}`}
              >
                <span className="user-avatar">{initials}</span>
                <span className="user-name">{user.name}</span>
                <button
                  type="button"
                  className="user-signout"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </span>
            ) : (
              <Link to="/login" className="btn btn-secondary btn-sm">
                <Icon name="lock" size={13} />
                Sign in
              </Link>
            )}

            <Link
              to="/keys"
              className={
                credentials
                  ? "active-key-chip"
                  : "active-key-chip is-empty"
              }
            >
              <Icon name="key" size={14} />
              <span>
                {credentials
                  ? maskKeyId(credentials.keyId)
                  : "No API key"}
              </span>
            </Link>
          </div>
        </header>

        <main className="page" key={location.pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}
