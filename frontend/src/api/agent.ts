import { apiClient } from "./client";

export interface AgentChatResponse {
  response: string;
  engine: string;
  mode: string;
  grounding?: {
    signals_verified?: string[];
    file_hash?: string;
  };
}

export interface SemanticChecklistItem {
  category: string;
  status: string;
  observation: string;
}

export interface AgentAuditResponse {
  case_id: string;
  evidence_id: string;
  filename: string;
  file_hash: string;
  tamper_probability: number;
  authenticity_score: number;
  verdict: string;
  primary_modality: string;
  semantic_checklist: SemanticChecklistItem[];
  courtroom_admissibility: string;
}

export const agentApi = {
  chat: async (
    caseId: string,
    evidenceId: string,
    message: string,
    history: Array<{ role: string; content: string }> = []
  ) => {
    const res = await apiClient.post<AgentChatResponse>(
      `/cases/${caseId}/evidence/${evidenceId}/agent/chat`,
      { message, history }
    );
    return res.data;
  },

  getAudit: async (caseId: string, evidenceId: string) => {
    const res = await apiClient.get<AgentAuditResponse>(
      `/cases/${caseId}/evidence/${evidenceId}/agent/audit`
    );
    return res.data;
  }
};
