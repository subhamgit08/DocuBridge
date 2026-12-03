import { CopyButton } from "./CopyButton";

type CodeBlockProps = {
  code: string;
  language?: string;
  title?: string;
};

export function CodeBlock({
  code,
  language,
  title
}: CodeBlockProps) {
  return (
    <div className="code-card">
      <div className="code-head">
        <span className="code-title">
          {title ?? language ?? "code"}
        </span>
        <CopyButton value={code} />
      </div>

      <div className="code-scroll">
        <pre>
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
