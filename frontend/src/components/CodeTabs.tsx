import { useState } from "react";

import { CopyButton } from "./CopyButton";

export type CodeTab = {
  label: string;
  code: string;
};

export function CodeTabs({ tabs }: { tabs: CodeTab[] }) {
  const [active, setActive] = useState(0);

  const current = tabs[active] ?? tabs[0];

  if (!current) {
    return null;
  }

  return (
    <div className="code-card">
      <div className="code-head">
        <div className="code-tabs" role="tablist">
          {tabs.map((tab, index) => (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={index === active}
              className={
                index === active
                  ? "code-tab is-active"
                  : "code-tab"
              }
              onClick={() => setActive(index)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <CopyButton value={current.code} />
      </div>

      <div className="code-scroll">
        <pre>
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  );
}
