import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import type { ReactNode } from "react";

import {
  getCurrentUser,
  logIn,
  logOut,
  signUp
} from "./api";
import type { AuthUser, SignupInput } from "./api";
import { useCredentials } from "./credentials";

type AuthStatus = "loading" | "ready";

type AuthContextValue = {
  user: AuthUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (input: SignupInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { clearCredentials } = useCredentials();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const refresh = useCallback(async () => {
    try {
      setUser(await getCurrentUser());
    } catch {
      setUser(null);
    } finally {
      setStatus("ready");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const nextUser = await logIn(email, password);

    setUser(nextUser);
    setStatus("ready");

    return nextUser;
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    const nextUser = await signUp(input);

    setUser(nextUser);
    setStatus("ready");

    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    await logOut();
    setUser(null);
    clearCredentials();
  }, [clearCredentials]);

  const value = useMemo(
    () => ({ user, status, login, signup, logout, refresh }),
    [user, status, login, signup, logout, refresh]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
