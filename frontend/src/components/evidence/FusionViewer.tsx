import React from "react";
import { FusionResultData } from "../../types/analysis";
import { reportsApi } from "../../api/reports";
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  FileText, 
  CheckCircle2, 
  Activity, 
  Cpu, 
  Layers, 
  Download,
  Fingerprint
} from "lucide-react";

interface FusionViewerProps {
  data: FusionResultData;
  caseId: string;
  onClose?: () => void;
}

export function FusionViewer({ data, caseId, onClose }: FusionViewerProps) {
  const isAuthentic = data.verdict === "VERIFIED_AUTHENTIC";
  const isManipulated = data.verdict === "MANIPULATION_DETECTED";

  const bannerColor = isAuthentic 
    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
    : isManipulated
    ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
    : "bg-amber-500/10 border-amber-500/30 text-amber-400";

  const bannerIcon = isAuthentic
    ? <ShieldCheck className="w-6 h-6 text-emerald-400" />
    : isManipulated
    ? <ShieldAlert className="w-6 h-6 text-rose-400" />
    : <AlertTriangle className="w-6 h-6 text-amber-400" />;

  const downloadReport = async () => {
    try {
      const blob = await reportsApi.downloadInvestigationReport(caseId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `aletheia-court-report-${caseId.substring(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      console.error("Failed to download PDF report", e);
    }
  };

  const breakdown = data.signal_breakdown || {
    metadata_risk: 0,
    ela_risk: 0,
    copy_move_risk: 0,
    ai_generation_risk: 0
  };

  return (
    <div className="flex flex-col h-full max-h-[82vh] bg-[#111111] text-[#e5e2e1] overflow-y-auto p-6 rounded-xl border border-white/5 space-y-6">
      {/* Top Verdict Banner */}
      <div className={`p-5 rounded-xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${bannerColor}`}>
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-black/30 border border-white/10">
            {bannerIcon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-['Space_Mono'] uppercase tracking-wider opacity-70">Forensic Fusion Verdict</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-['Space_Mono'] bg-black/40 border border-current">
                {data.primary_modality?.replace("_", " ") || "VERIFIED"}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold font-['Geist'] tracking-tight mt-0.5">
              {data.verdict_label || data.verdict}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <span className="text-xs font-['Space_Mono'] opacity-70 block">Authenticity Index</span>
            <span className="text-3xl font-bold font-['Space_Mono'] text-white">
              {data.authenticity_score ?? 100}%
            </span>
          </div>
          <button
            onClick={downloadReport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00dbe9] hover:bg-[#00f0ff] text-[#002022] font-semibold font-['Geist'] text-sm transition-all shadow-[0_0_15px_rgba(0,219,233,0.3)] shrink-0"
          >
            <Download className="w-4 h-4" />
            Download PDF Report
          </button>
        </div>
      </div>

      {/* Grid: 4 Signal Risk Factor Breakdown */}
      <div>
        <h3 className="text-xs font-['Space_Mono'] uppercase tracking-wider text-[#b9cacb] mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#00dbe9]" /> Multi-Modal Signal Decomposition
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Metadata */}
          <div className="bg-[#181818] p-4 rounded-xl border border-white/5 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-[#b9cacb] font-medium font-['Geist'] flex items-center gap-1.5">
                  <Fingerprint className="w-3.5 h-3.5 text-[#00dbe9]" /> EXIF Metadata
                </span>
                <span className="font-['Space_Mono'] text-xs font-bold text-white">{breakdown.metadata_risk}%</span>
              </div>
              <p className="text-[11px] text-[#849495] line-clamp-2 mt-1">Structure, camera device fingerprints & timestamp integrity</p>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-[#00dbe9] transition-all duration-500" style={{ width: `${breakdown.metadata_risk}%` }} />
            </div>
          </div>

          {/* ELA */}
          <div className="bg-[#181818] p-4 rounded-xl border border-white/5 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-[#b9cacb] font-medium font-['Geist'] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#e9b3ff]" /> Error Level Analysis
                </span>
                <span className="font-['Space_Mono'] text-xs font-bold text-white">{breakdown.ela_risk}%</span>
              </div>
              <p className="text-[11px] text-[#849495] line-clamp-2 mt-1">Recompression difference and high-frequency noise variance</p>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-[#e9b3ff] transition-all duration-500" style={{ width: `${breakdown.ela_risk}%` }} />
            </div>
          </div>

          {/* Copy-Move */}
          <div className="bg-[#181818] p-4 rounded-xl border border-white/5 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-[#b9cacb] font-medium font-['Geist'] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#ff007f]" /> Copy-Move Cloning
                </span>
                <span className="font-['Space_Mono'] text-xs font-bold text-white">{breakdown.copy_move_risk}%</span>
              </div>
              <p className="text-[11px] text-[#849495] line-clamp-2 mt-1">ORB keypoint translation vectors and duplicate region clusters</p>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-[#ff007f] transition-all duration-500" style={{ width: `${breakdown.copy_move_risk}%` }} />
            </div>
          </div>

          {/* AI Generation */}
          <div className="bg-[#181818] p-4 rounded-xl border border-white/5 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-[#b9cacb] font-medium font-['Geist'] flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#00f0ff]" /> AI Heuristics
                </span>
                <span className="font-['Space_Mono'] text-xs font-bold text-white">{breakdown.ai_generation_risk}%</span>
              </div>
              <p className="text-[11px] text-[#849495] line-clamp-2 mt-1">FFT spectrum, Shannon entropy & diffusion artifact markers</p>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-[#00f0ff] transition-all duration-500" style={{ width: `${breakdown.ai_generation_risk}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Findings Narrative & Court Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Narrative Findings */}
        <div className="lg:col-span-2 bg-[#181818] p-5 rounded-xl border border-white/5 space-y-4">
          <h3 className="text-sm font-semibold text-white font-['Geist'] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00dbe9]" /> Calibrated Forensic Observations
          </h3>
          <p className="text-xs text-[#b9cacb] leading-relaxed font-['Geist']">
            {data.interpretation}
          </p>

          <div className="space-y-2 mt-3 pt-3 border-t border-white/5">
            {data.findings && data.findings.length > 0 ? (
              data.findings.map((f, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-[#e5e2e1] font-['Geist'] bg-black/20 p-2.5 rounded-lg border border-white/5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00dbe9] mt-1.5 shrink-0" />
                  <span>{f}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#849495]">No critical tampering markers observed.</p>
            )}
          </div>
        </div>

        {/* Actionable Judicial Recommendation */}
        <div className="bg-[#181818] p-5 rounded-xl border border-white/5 flex flex-col justify-between space-y-4">
          <div>
            <span className="text-[11px] font-['Space_Mono'] uppercase tracking-wider text-[#b9cacb] block mb-2">
              Evidentiary Recommendation
            </span>
            <div className="p-4 rounded-xl bg-black/30 border border-white/5">
              <p className="text-sm font-medium text-white font-['Geist']">
                {data.recommendation}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-white/5">
            <div className="flex justify-between text-xs font-['Space_Mono'] text-[#849495]">
              <span>Signals Verified</span>
              <span className="text-white">{data.signals_evaluated?.length || 0}/4</span>
            </div>
            <div className="flex justify-between text-xs font-['Space_Mono'] text-[#849495]">
              <span>Tamper Probability</span>
              <span className="text-rose-400 font-bold">{data.tamper_probability ?? 0}%</span>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="w-full py-2 bg-white/5 hover:bg-white/10 text-[#e5e2e1] rounded-lg text-xs font-['Space_Mono'] transition-colors border border-white/10 mt-auto"
            >
              Close Workstation
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
