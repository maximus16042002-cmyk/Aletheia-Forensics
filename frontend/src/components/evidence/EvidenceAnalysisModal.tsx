import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";
import { analysisApi } from "../../api/analysis";
import { storageApi } from "../../api/storage";
import { AnalysisType, ExifResultData, ElaResultData, AiDetectionResultData } from "../../types/analysis";
import { ExifViewer } from "./ExifViewer";
import { ElaViewer } from "./ElaViewer";
import { AiDetectionViewer } from "./AiDetectionViewer";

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

  const { data: analysis, isLoading, error, refetch } = useQuery({
    queryKey: ["analysis", evidenceId, analysisType, analysisId],
    queryFn: async () => {
      if (analysisType === "EXIF") {
        const results = await analysisApi.getExifAnalysis(caseId, evidenceId);
        if (analysisId) return results.find(r => r.id === analysisId) || null;
        return null;
      } else if (analysisType === "ELA" || analysisType === "AI_DETECTION") {
        if (!analysisId) return null;
        return await analysisApi.getElaAnalysis(analysisId); // This endpoint works for any analysis by ID
      }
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
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoadingStepIndex(0);
    }
    return () => clearInterval(interval);
  }, [isPolling, steps.length]);

  // Fetch signed URLs when analysis completes
  useEffect(() => {
    async function fetchUrls() {
      if (isOpen && analysis?.status === "COMPLETED" && analysis.id) {
        try {
          const origUrl = await storageApi.getEvidenceUrl(evidenceId);
          setOriginalImageUrl(origUrl);

          if (analysisType === "ELA" && analysis.output_file_path) {
            const elaUrl = await storageApi.getAnalysisUrl(evidenceId, analysis.id);
            setElaImageUrl(elaUrl);
          }
        } catch (err) {
          console.error("Failed to fetch signed URLs", err);
        }
      }
    }
    fetchUrls();
  }, [isOpen, analysis?.id, analysis?.status, analysis?.output_file_path, evidenceId, analysisType]);

  if (!isOpen) return null;

  const analysisLabel = analysisType === "EXIF" ? "EXIF FORENSICS" : analysisType === "AI_DETECTION" ? "AI ORIGIN ANALYSIS" : "ELA ANALYSIS";
  const analysisIcon = analysisType === "EXIF" ? "image_search" : analysisType === "AI_DETECTION" ? "psychology" : "filter_center_focus";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-background/90 backdrop-blur-md animate-in fade-in duration-200 p-4 sm:p-6 overflow-y-auto">
      <div className="bg-surface border border-outline-variant/20 rounded-xl shadow-2xl w-full max-w-7xl flex flex-col overflow-hidden my-4">

        {/* Header — Stitch styled */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/15 bg-surface-container-low/80 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[22px]">{analysisIcon}</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">
              {analysisType === "EXIF" ? "EXIF Metadata Extraction" : analysisType === "AI_DETECTION" ? "AI Origin Analysis" : "Error Level Analysis"}
            </h2>
            {isPolling && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary/10 text-primary font-label-caps text-label-caps border border-primary/20">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {analysis?.status || "PROCESSING"}
              </span>
            )}
            {analysis?.status === "COMPLETED" && (
              <span className="px-2.5 py-1 rounded bg-[#10b981]/10 text-[#10b981] font-label-caps text-label-caps border border-[#10b981]/20">
                COMPLETED
              </span>
            )}
            {analysis?.status === "FAILED" && (
              <span className="px-2.5 py-1 rounded bg-error/10 text-error font-label-caps text-label-caps border border-error/20">
                FAILED
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isPolling && (
              <button
                onClick={() => refetch()}
                className="flex items-center gap-2 px-3 py-1.5 rounded border border-outline-variant/30 text-on-surface-variant hover:text-primary hover:border-primary/30 transition-colors font-label-caps text-label-caps"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-error/10 hover:text-error text-on-surface-variant transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 bg-background overflow-auto">
          {isLoading && !analysis ? (
            <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
              <Loader2 className="w-10 h-10 animate-spin mb-4 text-primary" />
              <p className="font-body-md text-body-md">Fetching analysis data...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64 text-error bg-error/5 rounded-lg border border-error/20">
              <p className="font-label-caps text-label-caps mb-2">ERROR LOADING ANALYSIS</p>
              <p className="font-body-md text-body-md opacity-80">{error instanceof Error ? error.message : "Unknown error occurred"}</p>
            </div>
          ) : !analysis ? (
            <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
              <p className="font-body-md text-body-md">No analysis data found.</p>
            </div>
          ) : isPolling ? (
            <div className="flex flex-col items-center justify-center py-16">
              {/* Spinning ring */}
              <div className="relative mb-8">
                <div className="w-20 h-20 rounded-full border-4 border-primary/10 animate-pulse"></div>
                <div className="w-20 h-20 rounded-full border-4 border-primary border-t-transparent animate-spin absolute inset-0"></div>
                <span className="material-symbols-outlined text-primary text-[28px] absolute inset-0 flex items-center justify-center">{analysisIcon}</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-on-surface mb-2">Forensic Engine Active</h3>
              <p className="font-body-md text-body-md text-on-surface-variant mb-8">{analysisLabel} in progress</p>
              <div className="space-y-4 text-sm max-w-sm w-full mx-auto bg-surface-container-low rounded-xl border border-outline-variant/20 p-6">
                {steps.map((step, idx) => (
                  <div key={step} className={`flex items-center gap-3 transition-all ${idx === loadingStepIndex ? 'text-primary' : idx < loadingStepIndex ? 'text-on-surface' : 'text-on-surface-variant/30'}`}>
                    {idx < loadingStepIndex ? (
                      <div className="w-5 h-5 rounded-full bg-[#10b981]/15 border border-[#10b981]/30 flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-[#10b981]" />
                      </div>
                    ) : idx === loadingStepIndex ? (
                      <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-outline-variant/30 shrink-0" />
                    )}
                    <span className={`font-body-md text-body-md ${idx === loadingStepIndex ? 'font-medium' : ''}`}>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : analysis.status === "FAILED" ? (
            <div className="flex flex-col items-center justify-center h-64 text-error bg-error/5 rounded-lg border border-error/20 p-6 text-center">
              <span className="material-symbols-outlined text-[48px] mb-4 opacity-80">error</span>
              <h3 className="font-headline-md text-headline-md mb-2">Analysis Failed</h3>
              <p className="font-body-md text-body-md opacity-80 max-w-md">{analysis.error_message || "The analysis pipeline encountered an error while processing this evidence."}</p>
            </div>
          ) : analysisType === "EXIF" && analysis.result_data ? (
            originalImageUrl ? (
              <ExifViewer data={analysis.result_data as ExifResultData} originalImageUrl={originalImageUrl} />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
                <p className="font-body-md text-body-md">Loading secure image URLs...</p>
              </div>
            )
          ) : analysisType === "ELA" && analysis.result_data ? (
            originalImageUrl && elaImageUrl ? (
              <ElaViewer
                data={analysis.result_data as ElaResultData}
                originalImageUrl={originalImageUrl}
                elaImageUrl={elaImageUrl}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-on-surface-variant">
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
                <p className="font-body-md text-body-md">Loading secure image URLs...</p>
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
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
                <p className="font-body-md text-body-md">Loading secure image URLs...</p>
              </div>
            )
          ) : null}
        </div>

      </div>
    </div>
  );
}
