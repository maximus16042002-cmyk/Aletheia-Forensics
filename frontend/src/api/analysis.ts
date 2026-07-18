import { apiClient } from "./client";
import type { AnalysisResult } from "../types";

export const analysisApi = {
  triggerExif: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/cases/${caseId}/evidence/${evidenceId}/analyze?analysis_type=EXIF`);
    return res.data;
  },

  getExifAnalysis: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.get<AnalysisResult[]>(`/cases/${caseId}/evidence/${evidenceId}/analysis`);
    return res.data;
  },

  triggerEla: async (evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/evidence/${evidenceId}/analysis/ela`);
    return res.data;
  },

  getElaAnalysis: async (analysisId: string) => {
    const res = await apiClient.get<AnalysisResult>(`/evidence/analysis/${analysisId}`);
    return res.data;
  },

  triggerAiDetection: async (evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/evidence/${evidenceId}/analysis/ai-detection`);
    return res.data;
  }
};
