import { create } from "zustand";

import { apiClient } from "@/api/client";
import {
  clearAuthStorage,
  getStoredUser,
  getTokens,
  setStoredUser,
  setTokens,
  type StoredUser,
} from "@/features/auth/tokenStorage";

export type Role = "Analyst" | "Admin";

type AuthState = {
  user: StoredUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: getStoredUser(),
  isAuthenticated: Boolean(getTokens() && getStoredUser()),
  login: async (email, password) => {
    const response = await apiClient.post<{
      access_token: string;
      refresh_token: string;
      user: StoredUser;
    }>("/auth/login", { email, password });

    setTokens({
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
    });
    setStoredUser(response.data.user);
    set({ user: response.data.user, isAuthenticated: true });
  },
  register: async (email, password) => {
    const response = await apiClient.post<{
      access_token: string;
      refresh_token: string;
      user: StoredUser;
    }>("/auth/register", { email, password });

    setTokens({
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
    });
    setStoredUser(response.data.user);
    set({ user: response.data.user, isAuthenticated: true });
  },
  logout: async () => {
    try {
      await apiClient.post("/auth/logout");
    } finally {
      clearAuthStorage();
      set({ user: null, isAuthenticated: false });
    }
  },
  hydrate: () => {
    const user = getStoredUser();
    const tokens = getTokens();
    set({ user, isAuthenticated: Boolean(user && tokens) });
  },
}));

window.addEventListener("auth:logout", () => {
  useAuthStore.setState({ user: null, isAuthenticated: false });
});
