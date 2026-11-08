import { useQuery } from "@tanstack/react-query";
import { useNavigate, useOutletContext } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { casesApi } from "@/api/cases";
import { Case } from "@/types";
import { formatAnalystName } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, AlertCircle } from "lucide-react";
import { chainOfCustodyApi, ChainOfCustodyRecord } from "@/api/chain_of_custody";

// ─── Case Card (Bento Grid) ──────────────────────────────────────────────
function CaseCard({ c, onClick }: { c: Case; onClick: () => void }) {
  const meta = c.forensic_summary || {
    evidence_count: 0,
    has_metadata: false,
    has_ela: false,
    has_copy_move: false,
    has_ai: false,
    has_fusion: false,
    is_manipulated: false,
    is_verified: false
  };

  // Status colors based on real meta
  const isError = meta.is_manipulated;
  const isSuccess = meta.is_verified && !meta.is_manipulated;
  
  const glowClass = isError ? "bg-[#ff453a]/10" : isSuccess ? "bg-[#00dbe9]/5" : "bg-[#e9b3ff]/5";
  const pillColor = isError ? "bg-[#ff453a]/20 text-[#ff453a] border-[#ff453a]/30" : isSuccess ? "bg-[#00dbe9]/10 text-[#00dbe9] border-[#00dbe9]/30" : "bg-[#e9b3ff]/10 text-[#e9b3ff] border-[#e9b3ff]/30";
  const pillText = isError ? "MANIPULATED" : isSuccess ? "VERIFIED" : "IN PROGRESS";
  const pillIcon = isError ? "warning" : isSuccess ? "verified" : "sync";

  return (
    <div 
      onClick={onClick}
      className="bg-[#1c1b1b]/80 backdrop-blur-[20px] border border-white/5 rounded-xl p-5 flex flex-col gap-4 group hover:border-[#3b494b]/60 transition-colors relative overflow-hidden cursor-pointer h-full"
    >
      {/* Decorative glow */}
      <div className={`absolute -top-10 -right-10 w-32 h-32 ${glowClass} blur-2xl rounded-full pointer-events-none`}></div>
      
      <div className="flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-['Geist'] text-[18px] font-semibold text-[#e5e2e1] truncate max-w-[200px]">{c.title || c.case_number}</h2>
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-['Space_Mono'] tracking-wider border flex items-center gap-1 ${pillColor}`}>
              <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>{pillIcon}</span> {pillText}
            </span>
          </div>
          <p className="font-['Space_Mono'] text-[12px] text-[#b9cacb]">
            Lead: <span className="text-[#e5e2e1] uppercase">{formatAnalystName(c.assigned_to)}</span> • Ev: {meta.evidence_count}
          </p>
        </div>
        <button className="text-[#b9cacb] opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => { e.stopPropagation(); }}>
          <span className="material-symbols-outlined">more_horiz</span>
        </button>
      </div>

      {/* Pipeline Visualization */}
      <div className="bg-[#131313]/50 rounded-lg p-3 border border-[#3b494b]/20 mt-auto">
        <div className="flex justify-between items-center relative">
          <div className="absolute top-1/2 left-0 w-full h-px bg-[#3b494b]/30 -translate-y-1/2 z-0"></div>
          
          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className="w-6 h-6 rounded bg-[#00dbe9]/20 border border-[#00dbe9] flex items-center justify-center text-[#00dbe9]">
              <span className="material-symbols-outlined text-[14px]">cloud_upload</span>
            </div>
            <span className="font-['Space_Mono'] text-[8px] text-[#b9cacb]">UPLD</span>
          </div>
          
          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className={`w-6 h-6 rounded border flex items-center justify-center ${meta.has_metadata ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">data_object</span>
            </div>
            <span className="font-['Space_Mono'] text-[8px] text-[#b9cacb]">META</span>
          </div>
          
          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className={`w-6 h-6 rounded border flex items-center justify-center ${meta.has_ela && isError ? 'bg-[#ff453a]/20 border-[#ff453a] text-[#ff453a] shadow-[0_0_8px_rgba(255,69,58,0.3)]' : meta.has_ela ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">image_search</span>
            </div>
            <span className={`font-['Space_Mono'] text-[8px] ${meta.has_ela && isError ? 'text-[#ff453a] font-bold' : 'text-[#b9cacb]'}`}>ELA</span>
          </div>

          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className={`w-6 h-6 rounded border flex items-center justify-center ${meta.has_copy_move && isError ? 'bg-[#ff453a]/20 border-[#ff453a] text-[#ff453a] shadow-[0_0_8px_rgba(255,69,58,0.3)]' : meta.has_copy_move ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">content_copy</span>
            </div>
            <span className={`font-['Space_Mono'] text-[8px] ${meta.has_copy_move && isError ? 'text-[#ff453a] font-bold' : 'text-[#b9cacb]'}`}>CLON</span>
          </div>
          
          <div className="flex flex-col items-center gap-1 z-10 relative">
             <div className={`w-6 h-6 rounded border flex items-center justify-center ${meta.has_ai && isError ? 'bg-[#ff453a]/20 border-[#ff453a] text-[#ff453a] shadow-[0_0_8px_rgba(255,69,58,0.3)]' : meta.has_ai ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">smart_toy</span>
            </div>
            <span className="font-['Space_Mono'] text-[8px] text-[#b9cacb]">AI</span>
          </div>

          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className={`w-6 h-6 rounded border flex items-center justify-center ${meta.has_fusion && isError ? 'bg-[#ff453a]/20 border-[#ff453a] text-[#ff453a] shadow-[0_0_8px_rgba(255,69,58,0.3)]' : meta.has_fusion ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">shield</span>
            </div>
            <span className={`font-['Space_Mono'] text-[8px] ${meta.has_fusion ? 'text-[#00dbe9] font-bold' : 'text-[#b9cacb]'}`}>FUSN</span>
          </div>
          
          <div className="flex flex-col items-center gap-1 z-10 relative">
            <div className={`w-6 h-6 rounded border flex items-center justify-center ${isSuccess ? 'bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9] shadow-[0_0_8px_rgba(0,219,233,0.3)]' : 'bg-[#131313] border-[#3b494b]/50 text-[#b9cacb]'}`}>
              <span className="material-symbols-outlined text-[14px]">article</span>
            </div>
            <span className={`font-['Space_Mono'] text-[8px] ${isSuccess ? 'text-[#00dbe9] font-bold' : 'text-[#b9cacb]'}`}>RPRT</span>
          </div>
        </div>
      </div>

      {/* Thumbnails & Suspicious Count */}
      <div className="flex items-center gap-3 mt-1">
        <div className="flex -space-x-2">
          <div className="w-8 h-8 rounded border border-[#849495] bg-[#201f1f] flex items-center justify-center font-['Space_Mono'] text-[10px] text-[#b9cacb] z-20">
            +{meta.evidence_count}
          </div>
        </div>
        <div className="flex-1 text-right">
          {isError ? (
            <span className="font-['Space_Mono'] text-[12px] text-[#ff453a] flex items-center justify-end gap-1">
              <span className="material-symbols-outlined text-sm">warning</span> Suspicious Files
            </span>
          ) : isSuccess ? (
             <span className="font-['Space_Mono'] text-[12px] text-[#b9cacb] flex items-center justify-end gap-1">
              Analysis Complete
            </span>
          ) : (
             <span className="font-['Space_Mono'] text-[12px] text-[#b9cacb] flex items-center justify-end gap-1">
              Pending Review
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ... Inside CasesListPage ...
export function CasesListPage() {
  const { search } = useOutletContext<{ search: string }>();
  const navigate = useNavigate();

  const { data: cases, isLoading, error } = useQuery({
    queryKey: ["cases", search],
    queryFn: () => casesApi.list({ search: search || undefined }),
  });

  const { data: auditEvents } = useQuery({
    queryKey: ["recentAudit"],
    queryFn: () => chainOfCustodyApi.getRecent(10),
    refetchInterval: 10000, // Poll every 10s
  });

  // Helper to format event icons and colors
  const getEventStyle = (action: string) => {
    if (action.includes("Archived") || action.includes("Deleted")) return { icon: "delete", color: "bg-[#ff453a]/20 border-[#ff453a] text-[#ff453a]" };
    if (action.includes("Analysis Triggered") || action.includes("Analysis")) return { icon: "smart_toy", color: "bg-[#e9b3ff]/20 border-[#e9b3ff] text-[#e9b3ff]" };
    if (action.includes("Report Generated")) return { icon: "article", color: "bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]" };
    return { icon: "upload_file", color: "bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9]" };
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col lg:flex-row p-6 gap-6 relative z-10 font-sans">
      
      {/* Canvas: Investigation Cards */}
      <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-3 scrollbar-hide">
        <div className="flex justify-between items-end mb-4 shrink-0">
          <div>
            <h1 className="font-['Geist'] text-[24px] font-semibold text-[#e5e2e1]">Active Investigations</h1>
            <p className="font-['Geist'] text-[14px] text-[#b9cacb] mt-1">Showing {cases?.length || 0} high-priority cases.</p>
          </div>
          <div className="flex gap-2">
            <button className="px-3 py-1.5 bg-[#1c1b1b]/80 backdrop-blur-[20px] border border-white/5 rounded text-[#e5e2e1] font-['Space_Mono'] text-[12px] flex items-center gap-2 hover:bg-[#353534]/40 transition-colors">
              <span className="material-symbols-outlined text-sm">filter_list</span> Filter
            </button>
            <button className="px-3 py-1.5 bg-[#1c1b1b]/80 backdrop-blur-[20px] border border-white/5 rounded text-[#e5e2e1] font-['Space_Mono'] text-[12px] flex items-center gap-2 hover:bg-[#353534]/40 transition-colors">
              <span className="material-symbols-outlined text-sm">sort</span> Sort: Priority
            </button>
          </div>
        </div>

        {/* Bento Grid */}
        {isLoading ? (
           <div className="flex flex-col items-center justify-center h-48 text-[#b9cacb]">
            <Loader2 className="w-8 h-8 animate-spin mb-4 opacity-50" strokeWidth={1.5} />
            <p className="text-[13px] font-medium font-['Geist']">Loading cases...</p>
          </div>
        ) : error ? (
           <div className="flex flex-col items-center justify-center h-48 text-center bg-[#93000a]/20 border border-[#ffb4ab]/20 rounded-2xl">
            <AlertCircle className="w-8 h-8 text-[#ffb4ab] mb-3" />
            <p className="text-[14px] text-[#ffb4ab] font-semibold">Failed to load investigations.</p>
          </div>
        ) : !cases || cases.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center bg-[#1c1b1b]/80 rounded-2xl border-dashed border-white/10">
            <span className="material-symbols-outlined text-4xl text-[#b9cacb] mb-4">folder_open</span>
            <h3 className="font-['Geist'] text-[24px] font-bold text-[#e5e2e1] mb-2">No active investigations</h3>
            <button
              onClick={() => navigate("/cases/new")}
              className="mt-4 px-6 py-2 rounded-lg bg-gradient-to-r from-[#00dbe9] to-[#00f0ff] text-[#002022] font-semibold flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">add</span> INITIALIZE CASE
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 auto-rows-max">
            <AnimatePresence>
              {cases.map((c: Case, idx: number) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="h-full"
                >
                  <CaseCard c={c} onClick={() => navigate(`/cases/${c.id}`)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Right Sidebar: Live Timeline */}
      <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-4">
        <div className="bg-[#1c1b1b]/80 backdrop-blur-[20px] border border-white/5 rounded-xl flex-1 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[#3b494b]/30 bg-[#1c1b1b]/50 shrink-0 flex justify-between items-center">
            <h3 className="font-['Geist'] text-[18px] font-semibold text-[#e5e2e1] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00dbe9] text-sm">stream</span> Live Feed
            </h3>
            <span className="w-2 h-2 rounded-full bg-[#00dbe9] animate-pulse shadow-[0_0_6px_#00f0ff]"></span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 scrollbar-hide flex flex-col gap-4 relative">
            {/* Timeline Line */}
            <div className="absolute left-[27px] top-4 bottom-4 w-px bg-[#3b494b]/20"></div>
            
            {auditEvents?.map((event: ChainOfCustodyRecord) => {
              const style = getEventStyle(event.action);
              return (
                <div key={event.id} className="flex gap-3 relative z-10">
                  <div className={`mt-1 w-6 h-6 rounded-full ${style.color} border flex items-center justify-center shrink-0`}>
                    <span className="material-symbols-outlined text-[12px] text-inherit">{style.icon}</span>
                  </div>
                  <div className="flex flex-col gap-1 w-full">
                    <div className="flex justify-between items-start">
                      <span className="font-['Geist'] text-[13px] text-[#e5e2e1] leading-tight font-semibold truncate max-w-[150px]" title={event.action}>{event.action}</span>
                      <span className="font-['Space_Mono'] text-[10px] text-[#b9cacb] shrink-0 whitespace-nowrap">
                        {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                    <p className="font-['Space_Mono'] text-[12px] text-[#b9cacb]/80 line-clamp-2" title={event.notes}>
                      {event.notes || "No additional notes"}
                    </p>
                  </div>
                </div>
              );
            })}

            {!auditEvents?.length && (
              <div className="text-center mt-10 text-[#b9cacb] font-['Space_Mono'] text-xs">
                No recent activity.
              </div>
            )}
          </div>
        </div>
      </aside>

    </div>
  );
}
