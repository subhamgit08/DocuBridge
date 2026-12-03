import { useCopy } from "../lib/useCopy";
import { Icon } from "./icons";

type CopyButtonProps = {
  value: string;
  label?: string;
  className?: string;
};

export function CopyButton({
  value,
  label,
  className
}: CopyButtonProps) {
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      className={`copy-btn${className ? ` ${className}` : ""}`}
      onClick={() => void copy(value)}
    >
      <Icon name={copied ? "check" : "copy"} size={13} />
      {copied ? "Copied" : (label ?? "Copy")}
    </button>
  );
}
