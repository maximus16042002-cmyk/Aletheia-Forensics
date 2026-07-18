import { apiClient } from "./client";

export const reportsApi = {
  downloadInvestigationReport: async (caseId: string) => {
    const response = await apiClient.get(`/cases/${caseId}/report`, { responseType: "blob" });
    return response.data as Blob;
  },
};
