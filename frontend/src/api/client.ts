import axios from "axios";

import { clearAuthStorage, getTokens, setTokens } from "@/features/auth/tokenStorage";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 5000,
});

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 5000,
});

apiClient.interceptors.request.use((config) => {
  const tokens = getTokens();
  if (tokens) {
    config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = String(originalRequest?.url ?? "");

    if (
      status !== 401 ||
      originalRequest?._retry ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    const tokens = getTokens();
    if (!tokens) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const response = await refreshClient.post<{
        access_token: string;
        refresh_token: string;
      }>("/auth/refresh", { refresh_token: tokens.refreshToken });

      setTokens({
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
      });

      originalRequest.headers.Authorization = `Bearer ${response.data.access_token}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      clearAuthStorage();
      window.dispatchEvent(new Event("auth:logout"));
      return Promise.reject(refreshError);
    }
  },
);
