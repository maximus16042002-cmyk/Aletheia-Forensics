import { apiClient } from "./client";
import type { Case, CaseStats } from "../types";

export const casesApi = {
  list: async (params?: { search?: string; status?: string; priority?: string; skip?: number; limit?: number }) => {
    const res = await apiClient.get<Case[]>("/cases", { params });
    return res.data;
  },

  getStats: async () => {
    const res = await apiClient.get<CaseStats>("/cases/stats");
    return res.data;
  },

  get: async (id: string) => {
    const res = await apiClient.get<Case>(`/cases/${id}`);
    return res.data;
  },

  create: async (data: Partial<Case>) => {
    const res = await apiClient.post<Case>("/cases", data);
    return res.data;
  },

  update: async (id: string, data: Partial<Case>) => {
    const res = await apiClient.put<Case>(`/cases/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete(`/cases/${id}`);
    return res.data;
  },

  archive: async (id: string) => {
    const res = await apiClient.post<Case>(`/cases/${id}/archive`);
    return res.data;
  },

  restore: async (id: string) => {
    const res = await apiClient.post<Case>(`/cases/${id}/restore`);
    return res.data;
  },

  duplicate: async (id: string) => {
    const res = await apiClient.post<Case>(`/cases/${id}/duplicate`);
    return res.data;
  },

  export: async (id: string) => {
    const res = await apiClient.get(`/cases/${id}/export`);
    return res.data;
  }
};
