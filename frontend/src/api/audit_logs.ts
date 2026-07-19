import { apiClient } from "./client";

export interface AuditLog {
  id: string;
  user_id?: string;
  endpoint: string;
  http_method: string;
  action: string;
  status: number;
  ip_address?: string;
  timestamp: string;
}

export interface AuditLogListResponse {
  items: AuditLog[];
  total: number;
  page: number;
  size: number;
}

export const auditLogsApi = {
  list: async (params?: { user_id?: string; action?: string; page?: number; size?: number }) => {
    const res = await apiClient.get<AuditLogListResponse>("/audit-logs", { params });
    return res.data;
  }
};
