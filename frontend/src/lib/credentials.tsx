import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState
} from "react";
import type { ReactNode } from "react";
import type { ApiCredentials } from "./api";

export type StoredCredentials = ApiCredentials & {
  name: string;
};

type CredentialsContextValue = {
  credentials: StoredCredentials | null;
  setCredentials: (credentials: StoredCredentials) => void;
  clearCredentials: () => void;
};

const STORAGE_KEY = "docubridge.active-key.v1";

const readStoredCredentials = (): StoredCredentials | null => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<StoredCredentials>;

    if (
      typeof parsed.keyId === "string" &&
      typeof parsed.secret === "string"
    ) {
      return {
        keyId: parsed.keyId,
        secret: parsed.secret,
        name: typeof parsed.name === "string" ? parsed.name : ""
      };
    }

    return null;
  } catch {
    return null;
  }
};

const CredentialsContext =
  createContext<CredentialsContextValue | null>(null);

export const CredentialsProvider = ({
  children
}: {
  children: ReactNode;
}) => {
  const [credentials, setCredentialsState] =
    useState<StoredCredentials | null>(readStoredCredentials);

  const setCredentials = useCallback(
    (next: StoredCredentials) => {
      setCredentialsState(next);
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(next)
      );
    },
    []
  );

  const clearCredentials = useCallback(() => {
    setCredentialsState(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ credentials, setCredentials, clearCredentials }),
    [credentials, setCredentials, clearCredentials]
  );

  return (
    <CredentialsContext.Provider value={value}>
      {children}
    </CredentialsContext.Provider>
  );
};

export const useCredentials = (): CredentialsContextValue => {
  const context = useContext(CredentialsContext);

  if (!context) {
    throw new Error(
      "useCredentials must be used within a CredentialsProvider"
    );
  }

  return context;
};
