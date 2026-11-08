import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw, Image as ImageIcon } from "lucide-react";
import { motion } from "framer-motion";
import { analysisApi } from "../../api/analysis";
import { storageApi } from "../../api/storage";
import { 
  AnalysisType, 
  ExifResultData, 
  ElaResultData, 
  AiDetectionResultData, 
  CopyMoveResultData, 
  FusionResultData 
} from "../../types/analysis";
import { ExifViewer } from "./ExifViewer";
import { ElaViewer } from "./ElaViewer";
import { AiDetectionViewer } from "./AiDetectionViewer";
import { CopyMoveViewer } from "./CopyMoveViewer";
import { FusionViewer } from "./FusionViewer";

interface EvidenceAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  caseId: string;
  evidenceId: string;
  analysisType: AnalysisType;
  initialAnalysisId?: string;
}

export function EvidenceAnalysisModal({ isOpen, onClose, caseId, evidenceId, analysisType, initialAnalysisId }: EvidenceAnalysisModalProps) {
  const analysisId = initialAnalysisId;
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [elaImageUrl, setElaImageUrl] = useState<string | null>(null);
  const [copyMoveImageUrl, setCopyMoveImageUrl] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  const { data: analysis, isLoading, error, refetch } = useQuery({
    queryKey: ["analysis", evidenceId, analysisType, analysisId],
    queryFn: async () => {
      const results = await analysisApi.getAnalyses(caseId, evidenceId);
      if (analysisId) return results.find(r => r.id === analysisId) || null;
      return results.find(r => r.analysis_type === analysisType) || null;
    },
    enabled: isOpen && !!analysisId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data.status === "PENDING" || data.status === "PROCESSING")) {
        return 2000;
      }
      return false;
    }
  });

  const isPolling = analysis?.status === "PENDING" || analysis?.status === "PROCESSING";

  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const steps = analysisType === "ELA" ? [
    "Downloading evidence...",
    "Recompressing image...",
    "Calculating variance map...",
    "Generating heatmap...",
    "Computing anomaly score...",
    "Finalizing forensic assessment..."
  ] : analysisType === "COPY_MOVE" ? [
    "Downloading evidence...",
    "Extracting ORB keypoints & descriptors...",
    "Computing spatial vector displacements...",
    "Clustering translation shift vectors...",
    "Generating cloned region overlays...",
    "Finalizing forensic assessment..."
  ] : analysisType === "FUSION" ? [
    "Gathering multi-modal evidence signals...",
    "Normalizing EXIF, ELA, and Copy-Move indices...",
    "Evaluating synthetic AI generation heuristics...",
    "Executing calibrated fusion model...",
    "Finalizing judicial authenticity verdict..."
  ] : analysisType === "AI_DETECTION" ? [
    "Downloading evidence...",
    "Extracting binary metadata...",
    "Scanning for C2PA manifests...",
    "Detecting generative AI signatures...",
    "Finalizing forensic assessment..."
  ] : [
    "Downloading evidence...",
    "Extracting metadata...",
    "Computing cryptographic hashes...",
    "Finalizing forensic assessment..."
  ];

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isPolling) {
      interval = setInterval(() => {
        setLoadingStepIndex(prev => (prev < steps.length - 1 ? prev + 1 : prev));
      }, 1000);
    } else {
      setLoadingStepIndex(0);
    }
    return () => clearInterval(interval);
  }, [isPolling, steps.length]);

  // Fetch signed URLs when analysis completes
  useEffect(() => {
    async function fetchUrls() {
      if (isOpen && analysis?.status === "COMPLETED" && analysis.id) {
        try {
          setUrlError(null);
          const origUrl = await storageApi.getEvidenceUrl(evidenceId);
          setOriginalImageUrl(origUrl);

          if (analysisType === "ELA" && analysis.output_file_path) {
            const elaUrl = await storageApi.getAnalysisUrl(evidenceId, analysis.id);
            setElaImageUrl(elaUrl);
          } else if (analysisType === "COPY_MOVE" && analysis.output_file_path) {
            const cmUrl = await storageApi.getAnalysisUrl(evidenceId, analysis.id);
            setCopyMoveImageUrl(cmUrl);
          }
        } catch (err: any) {
          console.error("Failed to fetch signed URLs", err);
          setUrlError(err?.message || "Failed to load forensic image artifacts.");
        }
      }
    }
    fetchUrls();
  }, [isOpen, analysis?.id, analysis?.status, analysis?.output_file_path, evidenceId, analysisType]);

  if (!isOpen) return null;

  // Full Workstation view for ELA
  if (
    analysisType === "ELA" &&
    analysis?.status === "COMPLETED" &&
    analysis.result_data &&
    originalImageUrl &&
    elaImageUrl
  ) {
    return (
      <ElaViewer
        data={analysis.result_data as ElaResultData}
        originalImageUrl={originalImageUrl}
        elaImageUrl={elaImageUrl}
        caseId={caseId}
        onClose={onClose}
      />
    );
  }

  // Full Workstation view for Copy-Move
  if (
    analysisType === "COPY_MOVE" &&
    analysis?.status === "COMPLETED" &&
    analysis.result_data &&
    originalImageUrl &&
    copyMoveImageUrl
  ) {
    return (
      <CopyMoveViewer
        data={analysis.result_data as CopyMoveResultData}
        originalImageUrl={originalImageUrl}
        overlayImageUrl={copyMoveImageUrl}
        caseId={caseId}
        onClose={onClose}
      />
    );
  }

  // Full Workstation view for Fusion
  if (
    analysisType === "FUSION" &&
    analysis?.status === "COMPLETED" &&
    analysis.result_data
  ) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6 overflow-hidden">
        <div className="bg-[#111111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-[1200px] overflow-hidden max-h-[92vh] flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <h2 className="font-['Geist'] text-lg font-semibold text-white">Forensic Fusion Intelligence</h2>
            <button onClick={onClose} className="text-xs text-[#b9cacb] hover:text-white px-3 py-1 rounded bg-white/5 border border-white/10">
              Close
            </button>
          </div>
          <div className="p-4 flex-1 overflow-y-auto">
            <FusionViewer
              data={analysis.result_data as FusionResultData}
              caseId={caseId}
              onClose={onClose}
            />
          </div>
        </div>
      </div>
    );
  }

  const analysisLabel = 
    analysisType === "EXIF" ? "EXIF FORENSICS" : 
    analysisType === "AI_DETECTION" ? "AI ORIGIN ANALYSIS" : 
    analysisType === "COPY_MOVE" ? "COPY-MOVE CLONE DETECTION" :
    analysisType === "FUSION" ? "FUSION INTELLIGENCE ENGINE" :
    "ELA ANALYSIS";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 p-4 sm:p-6 overflow-hidden">
      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-xl shadow-2xl w-full max-w-[1400px] flex flex-col overflow-hidden max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30 bg-surface-container-lowest">
          <div className="flex items-center gap-3">
            <h2 className="font-title-md font-semibold text-on-surface tracking-tight">
              {analysisType === "EXIF" ? "EXIF Metadata Extraction" : 
               analysisType === "AI_DETECTION" ? "AI Origin Analysis" : 
               analysisType === "COPY_MOVE" ? "Copy-Move Forgery Detection" :
               analysisType === "FUSION" ? "Forensic Fusion Intelligence" :
               "Error Level Analysis"}
            </h2>
            {isPolling && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary/10 text-secondary font-mono-data text-[10px] tracking-widest border border-secondary/20 uppercase">
                <Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.5} />
                {analysis?.status || "PROCESSING"}
              </span>
            )}
            {analysis?.status === "COMPLETED" && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-mono-data text-[10px] tracking-widest border border-emerald-500/20 uppercase">
                COMPLETED
              </span>
            )}
            {analysis?.status === "FAILED" && (
              <span className="px-2 py-0.5 rounded-md bg-error/10 text-error font-mono-data text-[10px] tracking-widest border border-error/20 uppercase">
                FAILED
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isPolling && (
              <button
                onClick={() => refetch()}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-white/[0.04] bg-white/[0.02] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.04] transition-colors font-medium text-[12px]"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                Refresh
              </button>
            )}
            <button
              onClick={onClose}
              className="text-[13px] font-medium text-on-surface-variant hover:text-on-surface transition-colors px-2 py-1"
            >
              Close
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 bg-surface-container-lowest overflow-y-auto">
          {!analysisId ? (
            <div className="flex flex-col items-center justify-center py-16">
               <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" strokeWidth={1.5} />
               <h3 className="text-lg font-semibold text-on-surface mb-2">Connecting to Forensic Engine...</h3>
               <p className="text-[13px] text-on-surface-variant">Allocating secure analysis container.</p>
            </div>
          ) : isLoading && !analysis ? (
            <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
              <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" strokeWidth={1.5} />
              <p className="text-[13px] font-medium">Fetching analysis data...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64 text-error bg-error/10 rounded-lg border border-error/20">
              <p className="text-[11px] font-mono-data tracking-widest uppercase mb-2">ERROR LOADING ANALYSIS</p>
              <p className="text-[13px] opacity-80">{error instanceof Error ? error.message : "Unknown error occurred"}</p>
            </div>
          ) : !analysis ? (
            <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
              <p className="text-[13px] font-medium">No analysis data found.</p>
            </div>
          ) : isPolling ? (
            <div className="flex flex-col items-center justify-center py-16">
              {analysisType === "AI_DETECTION" ? (
                <div className="w-full relative h-[300px] max-w-2xl mx-auto mb-8 glass-panel rounded-xl overflow-hidden shadow-2xl bg-black/40">
                  <div className="absolute inset-8 border border-white/10 border-dashed rounded-xl flex items-center justify-center bg-white/[0.02]">
                    <ImageIcon className="w-16 h-16 text-on-surface-variant/20" />
                  </div>
                  <motion.div 
                    className="absolute inset-0 bg-gradient-to-b from-transparent via-tertiary/20 to-transparent"
                    animate={{ y: ["-100%", "200%"] }}
                    transition={{ duration: 2, ease: "linear", repeat: Infinity }}
                  />
                  <motion.div 
                    className="absolute left-0 right-0 h-[2px] bg-tertiary shadow-[0_0_15px_rgba(76,215,246,0.8)]"
                    animate={{ top: ["0%", "100%", "0%"] }}
                    transition={{ duration: 2, ease: "linear", repeat: Infinity }}
                  />
                  <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay"></div>
                </div>
              ) : (
                <div className="relative mb-8">
                  <div className="w-20 h-20 rounded-full border border-secondary/20 animate-pulse"></div>
                  <div className="w-20 h-20 rounded-full border border-secondary border-t-transparent animate-spin absolute inset-0 shadow-[0_0_15px_rgba(208,188,255,0.3)]"></div>
                </div>
              )}
              <h3 className="text-lg font-semibold text-on-surface mb-2">Forensic Engine Active</h3>
              <p className="text-[13px] text-on-surface-variant mb-8">{analysisLabel} in progress</p>
              <div className="space-y-4 text-[13px] max-w-sm w-full mx-auto bg-surface-container/50 rounded-xl border border-white/5 p-6 backdrop-blur-md shadow-lg">
                {steps.map((step, idx) => (
                  <div key={step} className={`flex items-center gap-3 transition-all ${idx === loadingStepIndex ? 'text-on-surface font-medium' : idx < loadingStepIndex ? 'text-on-surface/80' : 'text-on-surface/30'}`}>
                    {idx < loadingStepIndex ? (
                      <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                    ) : idx === loadingStepIndex ? (
                      <Loader2 className="w-5 h-5 animate-spin text-secondary shrink-0" strokeWidth={1.5} />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-white/20 shrink-0" />
                    )}
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : analysis.status === "FAILED" ? (
            <div className="flex flex-col items-center justify-center h-64 text-error bg-error/10 rounded-lg border border-error/20 p-6 text-center">
              <h3 className="text-sm font-semibold mb-2">Analysis Failed</h3>
              <p className="text-[13px] opacity-80 max-w-md">{analysis.error_message || "The analysis pipeline encountered an error while processing this evidence."}</p>
            </div>
          ) : analysisType === "EXIF" && analysis.result_data ? (
            originalImageUrl ? (
              <ExifViewer data={analysis.result_data as ExifResultData} originalImageUrl={originalImageUrl} />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
                <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" strokeWidth={1.5} />
                <p className="text-[13px] font-medium">Loading secure image URLs...</p>
              </div>
            )
          ) : analysisType === "AI_DETECTION" && analysis.result_data ? (
            originalImageUrl ? (
              <AiDetectionViewer
                data={analysis.result_data as AiDetectionResultData}
                originalImageUrl={originalImageUrl}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
                <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" strokeWidth={1.5} />
                <p className="text-[13px] font-medium">Loading secure image URLs...</p>
              </div>
            )
          ) : urlError ? (
            <div className="flex flex-col items-center justify-center h-64 text-error bg-error/10 rounded-lg border border-error/20 p-6 text-center">
              <h3 className="text-sm font-semibold mb-2">Visualization Load Error</h3>
              <p className="text-[13px] opacity-80 max-w-md mb-4">{urlError}</p>
              <button
                onClick={() => {
                  setUrlError(null);
                  refetch();
                }}
                className="px-4 py-2 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface text-xs font-medium hover:bg-surface-bright"
              >
                Retry Loading
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-white/50">
              <Loader2 className="w-8 h-8 animate-spin mb-4 text-[#00dbe9]" />
              <p className="text-xs font-['JetBrains_Mono']">Loading forensic visualization...</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
