import type { ReactNode } from "react";

import { Icon } from "./icons";
import type { IconName } from "./icons";

export type AlertTone = "info" | "success" | "warning" | "danger";

const TONE_ICONS: Record<AlertTone, IconName> = {
  info: "shield",
  success: "check",
  warning: "alert",
  danger: "alert"
};

type AlertProps = {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  actions?: ReactNode;
};

export function Alert({
  tone = "info",
  title,
  children,
  actions
}: AlertProps) {
  return (
    <div
      className={`alert alert-${tone}`}
      role={tone === "danger" ? "alert" : undefined}
    >
      <span className="alert-icon">
        <Icon name={TONE_ICONS[tone]} size={16} />
      </span>

      <div className="alert-content">
        {title ? <strong className="alert-title">{title}</strong> : null}
        {children ? <div className="alert-body">{children}</div> : null}
        {actions ? <div className="alert-actions">{actions}</div> : null}
      </div>
    </div>
  );
}
