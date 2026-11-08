import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useOutletContext } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { casesApi } from "@/api/cases";
import { Case } from "@/types";
import { formatAnalystName } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Loader2, 
  AlertCircle, 
  Search, 
  Filter, 
  ArrowUpDown, 
  PlusCircle, 
  FolderKanban, 
  UploadCloud, 
  Binary, 
  ScanLine, 
  Copy, 
  Cpu, 
  ShieldCheck, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight,
  Activity
} from "lucide-react";
import { chainOfCustodyApi, ChainOfCustodyRecord } from "@/api/chain_of_custody";

// ─── Interactive Case Card Component ──────────────────────────────────────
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

  const isError = meta.is_manipulated;
  const isSuccess = meta.is_verified && !meta.is_manipulated;
  
  const statusBadge = isError ? {
    label: "MANIPULATED",
    icon: AlertTriangle,
    bg: "bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-[0_0_10px_rgba(244,63,94,0.15)]"
  } : isSuccess ? {
    label: "VERIFIED",
    icon: CheckCircle2,
    bg: "bg-[#00dbe9]/10 text-[#00dbe9] border-[#00dbe9]/30 shadow-[0_0_10px_rgba(0,219,233,0.15)]"
  } : {
    label: "IN PROGRESS",
    icon: Clock,
    bg: "bg-purple-500/10 text-purple-400 border-purple-500/30"
  };

  const StatusIcon = statusBadge.icon;

  const pipeline = [
    { key: "upld", label: "UPLD", active: true, icon: UploadCloud, name: "Evidence Upload" },
    { key: "meta", label: "META", active: meta.has_metadata, icon: Binary, name: "EXIF Analysis" },
    { key: "ela", label: "ELA", active: meta.has_ela, icon: ScanLine, name: "Error Level Analysis", alert: meta.has_ela && isError },
    { key: "clon", label: "CLON", active: meta.has_copy_move, icon: Copy, name: "Copy-Move Cloning", alert: meta.has_copy_move && isError },
    { key: "ai", label: "AI", active: meta.has_ai, icon: Cpu, name: "GenAI Forensics", alert: meta.has_ai && isError },
    { key: "fusn", label: "FUSN", active: meta.has_fusion, icon: ShieldCheck, name: "Fusion Engine", alert: meta.has_fusion && isError },
    { key: "rprt", label: "RPRT", active: isSuccess || isError, icon: FileText, name: "Audit Report" },
  ];

  return (
    <motion.div 
      whileHover={{ y: -3, scale: 1.008 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      onClick={onClick}
      className="bg-[#111317]/80 backdrop-blur-xl border border-white/5 hover:border-white/20 rounded-2xl p-5 flex flex-col gap-4 group transition-all relative overflow-hidden cursor-pointer shadow-xl"
    >
      {/* Decorative ambient gradient */}
      <div className={`absolute -top-10 -right-10 w-36 h-36 rounded-full blur-3xl pointer-events-none transition-all ${
        isError ? "bg-rose-500/10 group-hover:bg-rose-500/20" : isSuccess ? "bg-[#00dbe9]/10 group-hover:bg-[#00dbe9]/20" : "bg-purple-500/10 group-hover:bg-purple-500/20"
      }`} />

      {/* Card Header */}
      <div className="flex justify-between items-start relative z-10">
        <div className="min-w-0 pr-2">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h2 className="font-['Space_Grotesk'] text-[17px] font-bold text-white truncate group-hover:text-[#00dbe9] transition-colors">
              {c.title || c.case_number}
            </h2>
            <span className={`px-2 py-0.5 rounded text-[10px] font-['JetBrains_Mono'] tracking-wider border flex items-center gap-1 font-semibold ${statusBadge.bg}`}>
              <StatusIcon className="w-3 h-3" />
              {statusBadge.label}
            </span>
          </div>
          <p className="font-['JetBrains_Mono'] text-[11px] text-white/50">
            Dossier: <span className="text-white/80">{c.case_number}</span> • Lead: <span className="text-[#00dbe9]">{formatAnalystName(c.assigned_to)}</span> • Ev: <span className="text-white">{meta.evidence_count}</span>
          </p>
        </div>

        <div className="w-8 h-8 rounded-lg bg-white/[0.03] group-hover:bg-[#00dbe9]/15 border border-white/10 group-hover:border-[#00dbe9]/30 flex items-center justify-center text-white/40 group-hover:text-[#00dbe9] transition-all shrink-0">
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>

      {/* High-Tech Forensic Pipeline Stepper */}
      <div className="bg-black/40 rounded-xl p-3 border border-white/5 mt-auto relative z-10">
        <div className="flex justify-between items-center relative">
          {/* Track line behind steps */}
          <div className="absolute top-1/2 left-3 right-3 h-0.5 bg-white/10 -translate-y-1/2 z-0"></div>
          
          {pipeline.map((step) => {
            const Icon = step.icon;
            const isAlert = step.alert;
            const isActive = step.active;

            return (
              <div 
                key={step.key} 
                className="flex flex-col items-center gap-1 z-10 relative group/node"
                title={`${step.name}: ${isActive ? (isAlert ? "Tampering Flagged" : "Completed") : "Pending"}`}
              >
                <div className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all ${
                  isAlert 
                    ? "bg-rose-500/20 border-rose-500 text-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.4)]"
                    : isActive 
                    ? "bg-[#00dbe9]/20 border-[#00dbe9] text-[#00dbe9] shadow-[0_0_8px_rgba(0,219,233,0.3)]"
                    : "bg-[#0d0f12] border-white/10 text-white/30"
                }`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className={`font-['JetBrains_Mono'] text-[8px] font-bold tracking-wider ${
                  isAlert ? "text-rose-400" : isActive ? "text-[#00dbe9]" : "text-white/30"
                }`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Card Footer Meta */}
      <div className="flex items-center justify-between text-[11px] font-['JetBrains_Mono'] text-white/40 pt-1 border-t border-white/5 relative z-10">
        <span>Priority: <span className={c.priority === "Critical" ? "text-rose-400 font-bold" : "text-white/70"}>{c.priority}</span></span>
        <span className="text-[#00dbe9] font-medium group-hover:underline">Open Workstation →</span>
      </div>
    </motion.div>
  );
}

// ─── Main Cases List Page ──────────────────────────────────────────────────
export function CasesListPage() {
  const { search } = useOutletContext<{ search: string }>();
  const navigate = useNavigate();
  const [filterTab, setFilterTab] = useState<"ALL" | "CRITICAL" | "VERIFIED" | "PENDING">("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "OLDEST" | "PRIORITY">("NEWEST");
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(handler);
  }, [search]);

  const { data: cases, isLoading, error } = useQuery({
    queryKey: ["cases", debouncedSearch],
    queryFn: () => casesApi.list({ search: debouncedSearch || undefined }),
  });

  const { data: auditEvents } = useQuery({
    queryKey: ["recentAudit"],
    queryFn: () => chainOfCustodyApi.getRecent(10),
    refetchInterval: 10000,
  });

  // Filtered and Sorted Cases
  const processedCases = useMemo(() => {
    if (!cases) return [];
    let list = [...cases];

    if (filterTab === "CRITICAL") {
      list = list.filter(c => c.forensic_summary?.is_manipulated || c.priority === "Critical");
    } else if (filterTab === "VERIFIED") {
      list = list.filter(c => c.forensic_summary?.is_verified && !c.forensic_summary?.is_manipulated);
    } else if (filterTab === "PENDING") {
      list = list.filter(c => !c.forensic_summary?.is_verified && !c.forensic_summary?.is_manipulated);
    }

    if (sortBy === "NEWEST") {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortBy === "OLDEST") {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === "PRIORITY") {
      const pMap: Record<string, number> = { Critical: 3, High: 2, Normal: 1, Low: 0 };
      list.sort((a, b) => (pMap[b.priority] ?? 0) - (pMap[a.priority] ?? 0));
    }

    return list;
  }, [cases, filterTab, sortBy]);

  const getEventStyle = (action: string) => {
    if (action.includes("Archived") || action.includes("Deleted")) return { icon: AlertTriangle, color: "text-rose-400 bg-rose-500/15 border-rose-500/30" };
    if (action.includes("Analysis")) return { icon: Cpu, color: "text-purple-400 bg-purple-500/15 border-purple-500/30" };
    if (action.includes("Report")) return { icon: FileText, color: "text-[#00dbe9] bg-[#00dbe9]/15 border-[#00dbe9]/30" };
    return { icon: UploadCloud, color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30" };
  };

  return (
    <div className="flex-1 overflow-hidden flex flex-col lg:flex-row p-4 md:p-6 lg:p-8 gap-6 relative z-10 font-sans">
      
      {/* ── Main Left Section: Cases Directory ── */}
      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4 scrollbar-hide">
        
        {/* Header & Controls Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 bg-white/[0.02] border border-white/5 rounded-2xl p-4 backdrop-blur-xl">
          <div>
            <h1 className="font-['Space_Grotesk'] text-2xl font-bold text-white flex items-center gap-2.5">
              <FolderKanban className="w-6 h-6 text-[#00dbe9]" />
              Active Investigations Vault
            </h1>
            <p className="font-['Inter'] text-xs text-white/50 mt-0.5">
              Showing {processedCases.length} of {cases?.length || 0} registered case dossiers.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/40 border border-white/5 overflow-x-auto w-full sm:w-auto">
            {(["ALL", "CRITICAL", "VERIFIED", "PENDING"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-['Space_Grotesk'] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  filterTab === tab
                    ? "bg-[#00dbe9]/15 border border-[#00dbe9]/30 text-[#00dbe9] shadow-[0_0_10px_rgba(0,219,233,0.2)]"
                    : "text-white/50 hover:text-white"
                }`}
              >
                {tab === "ALL" ? "All Dossiers" : tab === "CRITICAL" ? "Tampered" : tab === "VERIFIED" ? "Verified" : "In Progress"}
              </button>
            ))}
          </div>
        </div>

        {/* Content Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 text-white/50">
            <Loader2 className="w-8 h-8 animate-spin mb-3 text-[#00dbe9]" />
            <p className="text-xs font-['JetBrains_Mono'] tracking-wider">Accessing Vault Registry...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-64 text-center bg-rose-500/10 border border-rose-500/20 rounded-2xl p-6">
            <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
            <p className="text-sm text-rose-400 font-semibold font-['Space_Grotesk']">Failed to load investigations database.</p>
          </div>
        ) : processedCases.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-80 text-center bg-[#111317]/60 rounded-2xl border border-dashed border-white/10 p-8">
            <FolderKanban className="w-12 h-12 text-white/20 mb-3" />
            <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white mb-1">No investigations match this query</h3>
            <p className="text-xs text-white/50 font-['Inter'] max-w-sm mb-5">
              Initialize a new investigation dossier to ingest evidence and run automated forensic verifications.
            </p>
            <button
              onClick={() => navigate("/cases/new")}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00dbe9] to-[#00f0ff] text-[#002022] font-['Space_Grotesk'] font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_15px_rgba(0,219,233,0.3)] hover:opacity-90 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#002022]" /> Initialize Case
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 auto-rows-max">
            <AnimatePresence>
              {processedCases.map((c: Case, idx: number) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="h-full"
                >
                  <CaseCard c={c} onClick={() => navigate(`/cases/${c.id}`)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* ── Right Sidebar: Real-time Custody Feed ── */}
      <aside className="w-full lg:w-80 shrink-0 flex flex-col gap-4">
        <div className="bg-[#111317]/80 backdrop-blur-xl border border-white/5 rounded-2xl flex-1 flex flex-col overflow-hidden shadow-xl">
          <div className="p-4 border-b border-white/5 bg-black/40 shrink-0 flex justify-between items-center">
            <h3 className="font-['Space_Grotesk'] text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#00dbe9]" />
              Immutable Ledger Feed
            </h3>
            <span className="w-2 h-2 rounded-full bg-[#00dbe9] animate-pulse shadow-[0_0_8px_#00dbe9]"></span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 scrollbar-hide flex flex-col gap-3 relative">
            {auditEvents?.map((event: ChainOfCustodyRecord) => {
              const style = getEventStyle(event.action);
              const EventIcon = style.icon;

              return (
                <div key={event.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col gap-1.5 hover:border-white/10 transition-all">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${style.color}`}>
                        <EventIcon className="w-3 h-3" />
                      </div>
                      <span className="font-['Space_Grotesk'] text-xs font-bold text-white truncate">
                        {event.action}
                      </span>
                    </div>
                    <span className="font-['JetBrains_Mono'] text-[9px] text-white/40 shrink-0">
                      {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="font-['Inter'] text-[11px] text-white/50 line-clamp-2 leading-relaxed">
                    {event.notes || "Cryptographic event recorded in database"}
                  </p>
                </div>
              );
            })}

            {!auditEvents?.length && (
              <div className="text-center py-12 text-white/40 font-['JetBrains_Mono'] text-xs">
                No recent activity recorded.
              </div>
            )}
          </div>
        </div>
      </aside>

    </div>
  );
}
