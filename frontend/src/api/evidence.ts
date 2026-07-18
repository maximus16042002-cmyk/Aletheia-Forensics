import { AxiosProgressEvent } from "axios";
import { apiClient } from "./client";
import type { Evidence } from "../types";

export const evidenceApi = {
  list: async (caseId: string) => {
    const res = await apiClient.get<{ evidence: Evidence[] }>(`/cases/${caseId}/evidence`);
    return res.data.evidence;
  },

  get: async (id: string) => {
    const res = await apiClient.get<Evidence>(`/evidence/${id}`);
    return res.data;
  },

  getUrl: async (id: string) => {
    const res = await apiClient.get<{ url: string }>(`/evidence/${id}/url`);
    return res.data.url;
  },

  getAnalysisUrl: async (evidenceId: string, analysisId: string) => {
    const res = await apiClient.get<{ url: string }>(`/evidence/${evidenceId}/analysis/${analysisId}/url`);
    return res.data.url;
  },

  upload: async (
    caseId: string, 
    file: File, 
    onUploadProgress?: (progressEvent: AxiosProgressEvent) => void,
    metadata?: { original_folder_path?: string; relative_path?: string; batch_upload_id?: string }
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    
    if (metadata?.original_folder_path) formData.append("original_folder_path", metadata.original_folder_path);
    if (metadata?.relative_path) formData.append("relative_path", metadata.relative_path);
    if (metadata?.batch_upload_id) formData.append("batch_upload_id", metadata.batch_upload_id);

    const res = await apiClient.post<Evidence>(`/cases/${caseId}/evidence`, formData, {
      onUploadProgress
    });
    return res.data;
  },

  delete: async (id: string) => {
    const res = await apiClient.delete(`/evidence/${id}`);
    return res.data;
  }
};
