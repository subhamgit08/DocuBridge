import { useCallback, useEffect, useRef, useState } from "react";

export const copyText = async (text: string): Promise<void> => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
};

export const useCopy = (resetMs = 1600) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (text: string) => {
      try {
        await copyText(text);
        setCopied(true);

        if (timer.current !== null) {
          window.clearTimeout(timer.current);
        }

        timer.current = window.setTimeout(
          () => setCopied(false),
          resetMs
        );
      } catch {
        setCopied(false);
      }
    },
    [resetMs]
  );

  return { copied, copy };
};
