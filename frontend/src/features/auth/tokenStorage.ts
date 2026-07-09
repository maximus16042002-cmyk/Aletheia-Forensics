import type { Role } from "@/stores/authStore";

export type StoredUser = {
  id: string;
  email: string;
  role: Role;
  is_active: boolean;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

const ACCESS_TOKEN_KEY = "forensics.accessToken";
const REFRESH_TOKEN_KEY = "forensics.refreshToken";
const USER_KEY = "forensics.user";

export function getTokens(): AuthTokens | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

  if (!accessToken || !refreshToken) {
    return null;
  }

  return { accessToken, refreshToken };
}

export function setTokens(tokens: AuthTokens) {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function getStoredUser(): StoredUser | null {
  const value = localStorage.getItem(USER_KEY);
  if (!value) {
    return null;
  }

  return JSON.parse(value) as StoredUser;
}

export function setStoredUser(user: StoredUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthStorage() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
