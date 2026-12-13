import { createContext, useContext, useState, type ReactNode } from "react";
import { login, register } from "../services/auth";
import { setBearerToken } from "../services/http";
import type { Session } from "../types";
import type { AuthFormValues } from "../components/AuthForm";

interface AuthContextValue {
  session: Session | null;
  authenticate: (values: AuthFormValues) => Promise<void>;
  signOut: () => void;
}

const storageKey = "gather.session";
const AuthContext = createContext<AuthContextValue | null>(null);

const isSession = (value: unknown): value is Session => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Session>;
  return typeof candidate.token === "string" &&
    typeof candidate.user?.id === "string" &&
    typeof candidate.user.name === "string" &&
    typeof candidate.user.email === "string" &&
    (candidate.user.role === "USER" || candidate.user.role === "ADMIN");
};

const readStoredSession = (): Session | null => {
  const raw = sessionStorage.getItem(storageKey);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isSession(parsed)) return parsed;
  } catch {
    sessionStorage.removeItem(storageKey);
  }
  sessionStorage.removeItem(storageKey);
  return null;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    const stored = readStoredSession();
    setBearerToken(stored?.token ?? null);
    return stored;
  });

  const authenticate = async (values: AuthFormValues) => {
    const credentials = { name: values.name, email: values.email, password: values.password };
    const authenticated = values.mode === "register"
      ? await register(credentials)
      : await login(credentials);
    setBearerToken(authenticated.token);
    sessionStorage.setItem(storageKey, JSON.stringify(authenticated));
    setSession(authenticated);
  };

  const signOut = () => {
    setSession(null);
    setBearerToken(null);
    sessionStorage.removeItem(storageKey);
  };

  return (
    <AuthContext.Provider value={{ session, authenticate, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
