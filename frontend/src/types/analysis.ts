export type AnalysisStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
export type AnalysisType = "EXIF" | "ELA" | "AI_DETECTION";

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

export interface AnalysisResult {
    id: string;
    evidence_id: string;
    analysis_type: AnalysisType;
    status: AnalysisStatus;
    result_data: ExifResultData | ElaResultData | AiDetectionResultData | null;
    output_file_path: string | null;
    error_message: string | null;
    created_at: string;
    updated_at: string;
}
