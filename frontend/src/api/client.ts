import axios, { AxiosError, AxiosRequestConfig } from "axios";
import { clearAuthStorage, getTokens, setTokens } from "@/features/auth/tokenStorage";
import { toast } from "sonner";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 60000, // increased for uploads
});

const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  timeout: 10000,
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token as string);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.request.use((config) => {
  const tokens = getTokens();
  if (tokens && config.headers) {
    if (typeof config.headers.set === 'function') {
      config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
    } else {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const requestUrl = String(originalRequest?.url ?? "");

    if (
      status !== 401 ||
      originalRequest._retry ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh")
    ) {
      // Ignore intentional cancellations
      if (axios.isCancel(error)) {
        return Promise.reject(error);
      }

      // Global Error Toasts for common faults
      if (!error.response && error.request) {
        toast.error("Network Failure", { description: "Could not connect to the forensics subsystem." });
      } else if (status && status >= 500) {
        toast.error("System Fault", { description: "The server encountered an unexpected error." });
      } else if (status === 403) {
        toast.error("Access Denied", { description: "You do not have clearance for this operation." });
      } else if (status === 404) {
        toast.error("Not Found", { description: "The requested resource could not be located." });
      }
      return Promise.reject(error);
    }

    const tokens = getTokens();
    if (!tokens) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(token => {
        if (originalRequest.headers) {
           if (typeof originalRequest.headers.set === 'function') {
              originalRequest.headers.set("Authorization", `Bearer ${token}`);
           } else {
              originalRequest.headers.Authorization = `Bearer ${token}`;
           }
        }
        return apiClient(originalRequest);
      }).catch(err => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const response = await refreshClient.post<{
        access_token: string;
        refresh_token: string;
      }>("/auth/refresh", { refresh_token: tokens.refreshToken });

      const newAccessToken = response.data.access_token;

      setTokens({
        accessToken: newAccessToken,
        refreshToken: response.data.refresh_token,
      });

      processQueue(null, newAccessToken);

      if (originalRequest.headers) {
          if (typeof originalRequest.headers.set === 'function') {
             originalRequest.headers.set("Authorization", `Bearer ${newAccessToken}`);
          } else {
             originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
      }
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearAuthStorage();
      window.dispatchEvent(new Event("auth:logout"));
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
