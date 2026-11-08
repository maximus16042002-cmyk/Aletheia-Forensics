import React from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  Loader2, 
  Search, 
  ScanLine, 
  Copy, 
  Cpu, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Clock 
} from "lucide-react";
import { analysisApi } from "../../api/analysis";
import { AnalysisType } from "../../types/analysis";

interface AnalysisHistoryProps {
  caseId: string;
  evidenceId: string;
  onViewAnalysis: (analysisId: string, type: AnalysisType) => void;
}

export function AnalysisHistory({ caseId, evidenceId, onViewAnalysis }: AnalysisHistoryProps) {
  const { data: history, isLoading } = useQuery({
    queryKey: ["analysis", "history", evidenceId],
    queryFn: () => analysisApi.getAnalyses(caseId, evidenceId),
    enabled: !!evidenceId,
    refetchInterval: 5000,
  });

  const getAnalysisMeta = (type: string) => {
    switch (type) {
      case "EXIF":
        return { icon: Search, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" };
      case "ELA":
        return { icon: ScanLine, color: "text-purple-400 bg-purple-500/10 border-purple-500/30" };
      case "COPY_MOVE":
        return { icon: Copy, color: "text-pink-400 bg-pink-500/10 border-pink-500/30" };
      case "AI_DETECTION":
        return { icon: Cpu, color: "text-blue-400 bg-blue-500/10 border-blue-500/30" };
      case "FUSION":
        return { icon: ShieldCheck, color: "text-[#00dbe9] bg-[#00dbe9]/10 border-[#00dbe9]/30" };
      default:
        return { icon: Search, color: "text-white/60 bg-white/5 border-white/10" };
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-white/50 py-3 text-xs font-['JetBrains_Mono']">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00dbe9]" />
        <span>Syncing inspection ledger...</span>
      </div>
    );
  }

  if (!history || history.length === 0) {
    return (
      <div className="p-3 text-white/40 text-xs italic text-center border border-dashed border-white/10 rounded-xl my-1 font-['Inter']">
        No analyses executed yet. Choose a module above.
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {history.map((record: any) => {
        const isCompleted = record.status === "COMPLETED";
        const isFailed = record.status === "FAILED";
        const meta = getAnalysisMeta(record.analysis_type);
        const Icon = meta.icon;

        return (
          <div
            key={record.id}
            className="flex items-center justify-between bg-white/[0.02] border border-white/5 hover:border-[#00dbe9]/40 hover:bg-white/[0.06] rounded-xl px-3 py-2 cursor-pointer transition-all group"
            onClick={() => onViewAnalysis(record.id, record.analysis_type)}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`p-1 rounded-md border ${meta.color}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className="font-['Space_Grotesk'] text-[11px] font-bold text-white group-hover:text-[#00dbe9] transition-colors">
                {record.analysis_type}
              </span>
              <span className="font-['JetBrains_Mono'] text-[9px] text-white/40 hidden sm:block">
                {format(new Date(record.created_at), 'MMM dd, HH:mm')}
              </span>
            </div>
            
            <div className="flex items-center gap-1.5 shrink-0">
              {isCompleted ? (
                <span className="flex items-center gap-1 font-['JetBrains_Mono'] text-[9px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 font-semibold">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  DONE
                </span>
              ) : isFailed ? (
                <span className="flex items-center gap-1 font-['JetBrains_Mono'] text-[9px] text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 font-semibold">
                  <XCircle className="w-2.5 h-2.5" />
                  FAIL
                </span>
              ) : (
                <span className="flex items-center gap-1 font-['JetBrains_Mono'] text-[9px] text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20 font-semibold">
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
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
