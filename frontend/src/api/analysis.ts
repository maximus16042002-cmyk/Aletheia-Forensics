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

  triggerEla: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/cases/${caseId}/evidence/${evidenceId}/analyze?analysis_type=ELA`);
    return res.data;
  },

  getElaAnalysis: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.get<AnalysisResult[]>(`/cases/${caseId}/evidence/${evidenceId}/analysis`);
    return res.data;
  },

  triggerAiDetection: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/cases/${caseId}/evidence/${evidenceId}/analyze?analysis_type=AI_DETECTION`);
    return res.data;
  },

  triggerCopyMove: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/cases/${caseId}/evidence/${evidenceId}/analyze?analysis_type=COPY_MOVE`);
    return res.data;
  },

  triggerFusion: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.post<AnalysisResult>(`/cases/${caseId}/evidence/${evidenceId}/analyze?analysis_type=FUSION`);
    return res.data;
  },

  getAnalyses: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.get<AnalysisResult[]>(`/cases/${caseId}/evidence/${evidenceId}/analysis`);
    return res.data;
  }
};
