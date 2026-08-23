import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { STORAGE_KEYS } from "@/lib/storage-keys";
import { type UserRole } from "@/types/enums";

export interface AuthUser {
  userId:   number;
  fullName: string | null;
  email:    string;
  role:     UserRole;
  status:   string;
  isVerified?: boolean;
  lastLoginAt?: string | null;
  previousLoginAt?: string | null;
  mustChangePassword?: boolean;
  phoneNumber?: string;
  address?: string | null;
  designation?: string | null;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  slaWarnings?: boolean;
  departmentId?: number;
  departmentName?: string;
  avatarUrl?: string;
}

interface AuthContextValue {
  user:            AuthUser | null;
  accessToken:     string | null;
  isAuthenticated: boolean;
  isInitializing:  boolean;
  login:      (token: string, refreshToken: string, user: AuthUser) => void;
  logout:     () => void;
  updateUser: (partialUser: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function clearAuthStorage() {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  } catch {
    // Fallback for private browsing environments with restricted storage permissions
  }
}

function loadInitialAuth(): { user: AuthUser | null; token: string | null } {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const rawUser = localStorage.getItem(STORAGE_KEYS.USER);

    // Strict validation: BOTH token AND valid user JSON must exist
    if (!token || !rawUser) {
      clearAuthStorage();
      return { user: null, token: null };
    }

    const parsed = JSON.parse(rawUser);
    if (!parsed || typeof parsed !== "object" || !parsed.email || !parsed.role) {
      clearAuthStorage();
      return { user: null, token: null };
    }

    return { user: parsed, token };
  } catch {
    clearAuthStorage();
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<{ user: AuthUser | null; token: string | null }>(loadInitialAuth);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  useEffect(() => {
    setIsInitializing(false);
  }, []);

  const login = useCallback((token: string, refreshToken: string, u: AuthUser) => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN,  token);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      localStorage.setItem(STORAGE_KEYS.USER,          JSON.stringify(u));
    } catch {
      // Handle private storage quota errors
    }
    setAuthState({ user: u, token });
  }, []);

  const logout = useCallback(() => {
    clearAuthStorage();
    setAuthState({ user: null, token: null });
  }, []);

  const updateUser = useCallback((partialUser: Partial<AuthUser>) => {
    setAuthState((prev) => {
      if (!prev.user) return prev;
      const updatedUser = { ...prev.user, ...partialUser };
      try {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
      } catch {
        // Fallback for storage errors
      }
      return { ...prev, user: updatedUser };
    });
  }, []);

  // Multi-tab synchronization: Sync authentication state across tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (
        e.key === STORAGE_KEYS.ACCESS_TOKEN ||
        e.key === STORAGE_KEYS.USER ||
        e.key === STORAGE_KEYS.REFRESH_TOKEN ||
        e.key === null
      ) {
        setAuthState(loadInitialAuth());
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const isAuthenticated = Boolean(authState.user && authState.token);

  return (
    <AuthContext.Provider
      value={{
        user: isAuthenticated ? authState.user : null,
        accessToken: isAuthenticated ? authState.token : null,
        isAuthenticated,
        isInitializing,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
