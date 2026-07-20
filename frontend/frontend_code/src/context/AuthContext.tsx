import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { type UserRole } from "@/types/enums";

interface AuthUser {
  userId:   number;
  fullName: string;
  email:    string;
  role:     UserRole;
  status:   string;
}

interface AuthContextValue {
  user:            AuthUser | null;
  accessToken:     string | null;
  isAuthenticated: boolean;
  login:  (token: string, refreshToken: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]               = useState<AuthUser | null>(loadUser);
  const [accessToken, setAccessToken] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
  );

  const login = useCallback((token: string, refreshToken: string, u: AuthUser) => {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN,  token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    localStorage.setItem(STORAGE_KEYS.USER,          JSON.stringify(u));
    setAccessToken(token);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, accessToken, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
