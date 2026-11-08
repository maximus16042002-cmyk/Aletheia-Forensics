export type AnalysisStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type AnalysisType = "EXIF" | "ELA" | "AI_DETECTION" | "COPY_MOVE" | "FUSION";

export interface ExifResultData {
    camera_make?: string;
    camera_model?: string;
    software?: string;
    creation_timestamp?: string;
    modification_timestamp?: string;
    gps_coordinates?: any;
    dimensions?: string;
    mime_type?: string;
    file_size?: number;
    filename?: string;
    extension?: string;
    sha256_hash?: string;
    md5_hash?: string;
    upload_timestamp?: string;
    lens?: string;
    iso?: string;
    exposure_time?: string;
    f_number?: string;
    flash?: string;
    white_balance?: string;
    focal_length?: string;
    orientation?: string;
    forensic_observations?: string[];
    [key: string]: any;
}

export interface ElaResultData {
    compression_quality?: number;
    max_difference?: number;
    average_difference?: number;
    percentage_of_pixels_above_threshold?: number;
    number_of_connected_high_difference_regions?: number;
    ela_anomaly_score?: number;
    interpretation?: string;
    dimensions?: string;
    [key: string]: unknown;
}

export interface AiHeuristic {
  name: string;
  score: number;
  weight: number;
  contribution: number;
  explanation: string;
}

export interface AiDetectionResultData {
  verdict: "Likely Authentic" | "Inconclusive" | "Possibly AI Generated" | "Likely AI Generated" | "Generated";
  confidence: number;
  evidence: string[];
  generator: string | null;
  heuristics?: AiHeuristic[];
  [key: string]: unknown;
}

export interface CopyMoveRegion {
  source: { x: number; y: number; width: number; height: number };
  target: { x: number; y: number; width: number; height: number };
  matches_count: number;
}

export interface CopyMoveResultData {
  copy_move_detected: boolean;
  copy_move_score: number;
  match_count: number;
  cluster_count: number;
  duplicate_regions: CopyMoveRegion[];
  total_keypoints_analyzed: number;
  interpretation: string;
  dimensions?: string;
  [key: string]: unknown;
}

export interface FusionResultData {
  verdict: "VERIFIED_AUTHENTIC" | "SUSPICIOUS_ANOMALIES" | "MANIPULATION_DETECTED";
  verdict_label: string;
  authenticity_score: number;
  tamper_probability: number;
  primary_modality: string;
  interpretation: string;
  signals_evaluated: string[];
  signal_breakdown: {
    metadata_risk: number;
    ela_risk: number;
    copy_move_risk: number;
    ai_generation_risk: number;
  };
  findings: string[];
  filename?: string;
  file_hash?: string;
  recommendation: string;
  [key: string]: unknown;
}

export interface AnalysisResult {
    id: string;
    evidence_id: string;
    analysis_type: AnalysisType;
    status: AnalysisStatus;
    result_data: ExifResultData | ElaResultData | AiDetectionResultData | CopyMoveResultData | FusionResultData | null;
    output_file_path: string | null;
    error_message: string | null;
    created_at: string;
    updated_at: string;
}
