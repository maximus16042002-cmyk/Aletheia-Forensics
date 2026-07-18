import { apiClient } from "./client";

export const storageApi = {
  getEvidenceUrl: async (evidenceId: string) => {
    const res = await apiClient.get<{ url: string }>(`/evidence/${evidenceId}/url`);
    return res.data.url;
  },

  getAnalysisUrl: async (evidenceId: string, analysisId: string) => {
    const res = await apiClient.get<{ url: string }>(`/evidence/${evidenceId}/analysis/${analysisId}/url`);
    return res.data.url;
  }
};
