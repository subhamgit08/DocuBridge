export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
};

export const formatDateTime = (
  iso: string | null | undefined
): string => {
  if (!iso) {
    return "—";
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
};

export const formatRelative = (iso: string | null | undefined): string => {
  if (!iso) {
    return "Never";
  }

  const timestamp = new Date(iso).getTime();

  if (Number.isNaN(timestamp)) {
    return "Never";
  }

  const diff = Date.now() - timestamp;

  if (diff < 60_000) {
    return "Just now";
  }

  const minutes = Math.floor(diff / 60_000);

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
  }

  return formatDate(iso);
};

export const maskKeyId = (keyId: string): string => {
  if (keyId.length <= 18) {
    return keyId;
  }

  return `${keyId.slice(0, 13)}…${keyId.slice(-4)}`;
};

export const extractionMethodLabel = (method: string): string => {
  switch (method) {
    case "pdf-text":
      return "Digital text";
    case "ocr":
      return "OCR";
    case "mixed":
      return "Hybrid";
    default:
      return method;
  }
};

export const pluralize = (
  count: number,
  singular: string,
  plural = `${singular}s`
): string => `${count} ${count === 1 ? singular : plural}`;
