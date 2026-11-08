export type Role = "Admin" | "Analyst";

export interface User {
  id: string;
  email: string;
  role: Role;
}

export type CaseStatus = "Open" | "In Progress" | "On Hold" | "Completed" | "Archived";
export type CasePriority = "Low" | "Medium" | "High" | "Critical";

export interface ForensicSummary {
  evidence_count: number;
  has_metadata: boolean;
  has_ela: boolean;
  has_copy_move?: boolean;
  has_ai: boolean;
  has_fusion?: boolean;
  is_manipulated: boolean;
  is_verified: boolean;
}

export interface Case {
  id: string;
  case_number: string;
  title: string;
  description: string;
  status: CaseStatus;
  priority: CasePriority;
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  forensic_summary?: ForensicSummary;
}

export interface CaseStats {
  total: number;
  open: number;
  closed: number;
  critical: number;
}

export interface Evidence {
  id: string;
  case_id: string;
  filename: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  file_hash: string;
  storage_path: string;
  original_folder_path?: string | null;
  relative_path?: string | null;
  batch_upload_id?: string | null;
  uploaded_by: string;
  uploaded_at: string;
}

export * from './analysis';
