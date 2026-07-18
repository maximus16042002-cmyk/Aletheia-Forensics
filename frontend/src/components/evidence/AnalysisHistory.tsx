import React from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { analysisApi } from "../../api/analysis";
import { AnalysisType } from "../../types/analysis";

interface AnalysisHistoryProps {
  caseId: string;
  evidenceId: string;
  onViewAnalysis: (analysisId: string, type: AnalysisType) => void;
}

export function AnalysisHistory({ caseId, evidenceId, onViewAnalysis }: AnalysisHistoryProps) {
  const { data: history, isLoading } = useQuery({
    queryKey: ["analysis", "history"],
    queryFn: () => analysisApi.getExifAnalysis(caseId, evidenceId),
    enabled: !!evidenceId,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-on-surface-variant py-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span className="font-technical-sm text-technical-sm">Loading history...</span>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <p className="font-technical-sm text-technical-sm text-on-surface-variant py-1">No analysis runs yet.</p>
    );
  }

  return (
    <div className="space-y-2">
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {history.map((record: any) => {
        const isExif = record.analysis_type === "EXIF";
        const isCompleted = record.status === "COMPLETED";
        const isFailed = record.status === "FAILED";

        return (
          <div
            key={record.id}
            className="flex items-center justify-between bg-surface border border-white/5 hover:border-primary/30 hover:bg-white/5 rounded px-3 py-2 cursor-pointer transition-colors"
            onClick={() => onViewAnalysis(record.id, record.analysis_type)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`material-symbols-outlined text-[16px] ${isExif ? 'text-primary' : 'text-[#F97316]'}`}>
                {isExif ? "image_search" : "filter_center_focus"}
              </span>
              <span className="font-label-caps text-label-caps text-on-surface">{record.analysis_type}</span>
              <span className="font-technical-sm text-[10px] text-on-surface-variant hidden sm:block">
                {format(new Date(record.created_at), 'MMM dd, HH:mm')}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isCompleted ? (
                <span className="flex items-center gap-1 font-technical-sm text-[10px] text-[#10b981]">
                  <span className="material-symbols-outlined text-[12px]">check_circle</span>
                  Done
                </span>
              ) : isFailed ? (
                <span className="flex items-center gap-1 font-technical-sm text-[10px] text-error">
                  <span className="material-symbols-outlined text-[12px]">cancel</span>
                  Failed
                </span>
              ) : (
                <span className="flex items-center gap-1 font-technical-sm text-[10px] text-on-surface-variant">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {record.status}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
