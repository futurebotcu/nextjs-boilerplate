"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { getSocket, connectSocket, disconnectSocket } from "@/lib/socket/client";

// ============ Types ============

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  bio?: string;
  photoUrl?: string;
  gender: "male" | "female";
  mode: "serious" | "casual" | "social";
  status: "pending" | "waitlisted" | "active" | "suspended";
  waitlistPosition?: number;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSocketConnected: boolean;
  error: string | null;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  clearError: () => void;
}

// ============ Constants ============

const AUTH_STORAGE_KEY = "tanis_auth";
const TOKEN_REFRESH_INTERVAL = 6 * 24 * 60 * 60 * 1000; // 6 days (tokens expire in 7)

// ============ Context ============

const AuthContext = createContext<AuthContextValue | null>(null);

// ============ Provider ============

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isLoading: true,
    isAuthenticated: false,
    isSocketConnected: false,
    error: null,
  });

  // Load stored auth on mount
  useEffect(() => {
    const loadStoredAuth = async () => {
      try {
        const stored = localStorage.getItem(AUTH_STORAGE_KEY);
        if (!stored) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return;
        }

        const { user, accessToken, refreshToken, expiresAt } = JSON.parse(stored);

        // Check if token is expired or about to expire
        const now = Date.now();
        if (expiresAt && now >= expiresAt - TOKEN_REFRESH_INTERVAL) {
          // Token needs refresh
          const refreshed = await refreshTokenInternal(refreshToken);
          if (!refreshed) {
            // Refresh failed, clear auth
            localStorage.removeItem(AUTH_STORAGE_KEY);
            setState((prev) => ({ ...prev, isLoading: false }));
            return;
          }
          return; // refreshTokenInternal will update state
        }

        // Token is valid, restore state
        setState({
          user,
          accessToken,
          isLoading: false,
          isAuthenticated: true,
          isSocketConnected: false,
          error: null,
        });

        // Connect socket after auth is restored
        await connectSocketWithToken(accessToken);
      } catch (error) {
        console.error("[Auth] Failed to load stored auth:", error);
        localStorage.removeItem(AUTH_STORAGE_KEY);
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    };

    loadStoredAuth();
  }, []);

  // Connect socket with token
  const connectSocketWithToken = useCallback(async (token: string) => {
    try {
      const socket = connectSocket();

      // Set up auth success/error listeners
      socket.on("auth:success", (data) => {
        console.log("[Auth] Socket authenticated:", data.name);
        setState((prev) => ({ ...prev, isSocketConnected: true }));
      });

      socket.on("auth:error", (data) => {
        console.error("[Auth] Socket auth error:", data.message);
        setState((prev) => ({
          ...prev,
          isSocketConnected: false,
          error: data.message,
        }));
      });

      socket.on("disconnect", () => {
        console.log("[Auth] Socket disconnected");
        setState((prev) => ({ ...prev, isSocketConnected: false }));
      });

      socket.on("connect", () => {
        console.log("[Auth] Socket connected, authenticating...");
        socket.emit("authenticate", { token });
      });

      // If already connected, authenticate immediately
      if (socket.connected) {
        socket.emit("authenticate", { token });
      }
    } catch (error) {
      console.error("[Auth] Socket connection error:", error);
    }
  }, []);

  // Refresh token internal
  const refreshTokenInternal = async (refreshToken: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();

      // Calculate new expiry
      const expiresAt = Date.now() + data.expiresIn * 1000;

      // Store new auth
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresAt,
        })
      );

      setState({
        user: data.user,
        accessToken: data.accessToken,
        isLoading: false,
        isAuthenticated: true,
        isSocketConnected: false,
        error: null,
      });

      // Reconnect socket with new token
      await connectSocketWithToken(data.accessToken);

      return true;
    } catch (error) {
      console.error("[Auth] Token refresh failed:", error);
      return false;
    }
  };

  // Login
  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const response = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            error: data.message || "Giriş başarısız",
          }));
          return false;
        }

        // Map API response to AuthUser format
        const user: AuthUser = {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          bio: data.user.bio,
          photoUrl: data.user.photoUrl,
          gender: data.user.gender,
          mode: data.user.mode,
          status: data.user.status,
          waitlistPosition: data.user.waitlistPosition,
        };

        // Calculate expiry
        const expiresAt = Date.now() + data.expiresIn * 1000;

        // Store auth
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({
            user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            expiresAt,
          })
        );

        setState({
          user,
          accessToken: data.accessToken,
          isLoading: false,
          isAuthenticated: true,
          isSocketConnected: false,
          error: null,
        });

        // Connect socket with new token
        await connectSocketWithToken(data.accessToken);

        return true;
      } catch (error) {
        console.error("[Auth] Login error:", error);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: "Bağlantı hatası. Lütfen tekrar deneyin.",
        }));
        return false;
      }
    },
    [connectSocketWithToken]
  );

  // Logout
  const logout = useCallback(async () => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const { refreshToken } = JSON.parse(stored);
        // Call logout API to invalidate refresh token
        await fetch("/api/v1/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch (error) {
      console.error("[Auth] Logout API error:", error);
    }

    // Disconnect socket
    disconnectSocket();

    // Clear local state
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setState({
      user: null,
      accessToken: null,
      isLoading: false,
      isAuthenticated: false,
      isSocketConnected: false,
      error: null,
    });
  }, []);

  // Refresh token (exposed)
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!stored) return false;

      const { refreshToken: token } = JSON.parse(stored);
      return await refreshTokenInternal(token);
    } catch {
      return false;
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
    refreshToken,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ============ Hook ============

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// ============ Helper Hook: Require Auth ============

export function useRequireAuth(redirectTo = "/") {
  const auth = useAuth();

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      window.location.href = redirectTo;
    }
  }, [auth.isLoading, auth.isAuthenticated, redirectTo]);

  return auth;
}

// ============ Helper Hook: Get Token ============

export function useAccessToken(): string | null {
  const { accessToken } = useAuth();
  return accessToken;
}
