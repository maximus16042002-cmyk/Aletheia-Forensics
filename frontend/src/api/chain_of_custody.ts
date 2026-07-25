import { apiClient } from "./client";

export interface ChainOfCustodyRecord {
  id: string;
  case_id: string;
  evidence_id?: string;
  user_id: string;
  user_name: string;
  action: string;
  notes?: string;
  previous_hash?: string;
  current_hash?: string;
  timestamp: string;
}

export const chainOfCustodyApi = {
  getRecent: async (limit: number = 50) => {
    const res = await apiClient.get<ChainOfCustodyRecord[]>("/chain-of-custody", { params: { limit } });
    return res.data;
  },

  getForCase: async (caseId: string) => {
    const res = await apiClient.get<ChainOfCustodyRecord[]>(`/chain-of-custody/case/${caseId}`);
    return res.data;
  },
  
  getForEvidence: async (evidenceId: string) => {
    const res = await apiClient.get<ChainOfCustodyRecord[]>(`/chain-of-custody/evidence/${evidenceId}`);
    return res.data;
  }
};
