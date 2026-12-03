import { Link } from "react-router-dom";

import { useCredentials } from "../lib/credentials";
import { Icon } from "./icons";

export function CredentialBar() {
  const { credentials } = useCredentials();

  if (credentials) {
    return (
      <div className="cred-bar">
        <span className="cred-bar-icon">
          <Icon name="key" size={15} />
        </span>
        <span className="cred-bar-text">
          Requests are signed with{" "}
          <code>{credentials.name || "active key"}</code>
        </span>
        <Link to="/keys" className="cred-bar-link">
          Manage keys
          <Icon name="arrow-right" size={13} />
        </Link>
      </div>
    );
  }

  return (
    <div className="cred-bar cred-bar-warn">
      <span className="cred-bar-icon">
        <Icon name="alert" size={15} />
      </span>
      <span className="cred-bar-text">
        No active API key in this browser. The document endpoints only
        return results for a valid key pair.
      </span>
      <Link to="/keys" className="cred-bar-link">
        Create a key
        <Icon name="arrow-right" size={13} />
      </Link>
    </div>
  );
}
