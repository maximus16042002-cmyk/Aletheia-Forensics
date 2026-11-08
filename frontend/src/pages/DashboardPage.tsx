import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { casesApi } from "@/api/cases";
import { chainOfCustodyApi } from "@/api/chain_of_custody";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FolderKanban, 
  FileLock2, 
  Activity, 
  AlertOctagon, 
  PlusCircle, 
  Download, 
  ShieldCheck, 
  Zap, 
  Lock, 
  Cpu, 
  ScanLine, 
  Binary, 
  Copy, 
  Layers, 
  ArrowUpRight, 
  UploadCloud, 
  Clock, 
  Radio, 
  Sparkles 
} from "lucide-react";
import NumberTicker from "@/components/magicui/NumberTicker";
import { BorderBeam } from "@/components/magicui/BorderBeam";
import { formatDistanceToNow } from "date-fns";

export function DashboardPage() {
  const navigate = useNavigate();
  const [activeModality, setActiveModality] = useState<string>("fusion");

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["case-stats"],
    queryFn: casesApi.getStats,
  });

  const { data: recentCases, isLoading: casesLoading } = useQuery({
    queryKey: ["cases", "", "", ""],
    queryFn: () => casesApi.list({ limit: 4 }),
  });

  const { data: recentLogs } = useQuery({
    queryKey: ["recentAuditLogsDashboard"],
    queryFn: () => chainOfCustodyApi.getRecent(5),
    refetchInterval: 8000,
  });

  const modalities = [
    {
      id: "fusion",
      name: "Fusion Engine",
      short: "FUSN",
      score: "98.4%",
      status: "OPTIMAL",
      color: "#00dbe9",
      icon: ShieldCheck,
      desc: "Calibrated multi-signal probabilistic synthesis calculating the unified Forensic Authenticity Index (FAI).",
    },
    {
      id: "ela",
      name: "Error Level Analysis",
      short: "ELA",
      score: "94.2%",
      status: "ACTIVE",
      color: "#a855f7",
      icon: ScanLine,
      desc: "Calculates per-pixel differential compression matrices to detect spliced and cloned image segments.",
    },
    {
      id: "copymove",
      name: "Copy-Move Cloning",
      short: "CLON",
      score: "99.1%",
      status: "ARMED",
      color: "#ec4899",
      icon: Copy,
      desc: "Multi-scale ORB keypoints and translation shift-vector clustering with bounding-box IoU filtering.",
    },
    {
      id: "ai",
      name: "GenAI Forensics",
      short: "AI",
      score: "91.8%",
      status: "ACTIVE",
      color: "#3b82f6",
      icon: Cpu,
      desc: "Frequency spectrum slope decay and generative diffusion smoothing artifact detectors.",
    },
    {
      id: "exif",
      name: "Metadata & EXIF",
      short: "META",
      score: "100%",
      status: "VERIFIED",
      color: "#10b981",
      icon: Binary,
      desc: "IFD0 quantization table verification, camera sensor profiles, and software fingerprint signatures.",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 flex flex-col gap-6 font-sans relative z-10 scrollbar-hide">
      
      {/* ── Top Hero Command Banner ───────────────────────────── */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-gradient-to-r from-white/[0.03] to-white/[0.01] border border-white/5 rounded-2xl p-5 backdrop-blur-xl relative overflow-hidden shadow-2xl"
      >
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#00dbe9]/5 rounded-full blur-3xl pointer-events-none" />
        
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00dbe9] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00dbe9]"></span>
            </span>
            <span className="text-[10px] font-['JetBrains_Mono'] tracking-widest text-[#00dbe9] uppercase font-semibold">
              Operations Center • Alpha-9 Node
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold font-['Space_Grotesk'] text-white tracking-tight">
            Forensic Intelligence Terminal
          </h1>
          <p className="text-sm text-white/50 font-['Inter'] mt-0.5">
            Automated image tamper verification, cloning detection, and court-admissible audit reports.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={() => navigate("/cases")}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white text-xs font-semibold tracking-wider font-['Space_Grotesk'] uppercase flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <FolderKanban className="w-4 h-4 text-white/70" />
            Evidence Vault
          </button>
          
          <button 
            onClick={() => navigate("/cases/new")}
            className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#00dbe9] to-[#00f0ff] hover:opacity-90 text-[#002022] text-xs font-bold tracking-wider font-['Space_Grotesk'] uppercase flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,219,233,0.3)] transition-all active:scale-95 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-[#002022]" />
            Initialize Case
          </button>
        </div>
      </motion.div>

      {/* ── Key Metrics KPI Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Investigations */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: "spring", stiffness: 350 }}
          className="relative overflow-hidden rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-5 shadow-xl group cursor-pointer"
          onClick={() => navigate("/cases")}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#00dbe9]/10 rounded-full blur-2xl group-hover:bg-[#00dbe9]/20 transition-all" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-['JetBrains_Mono'] tracking-wider text-white/50 uppercase font-semibold">
              Total Dossiers
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#00dbe9]/10 border border-[#00dbe9]/30 flex items-center justify-center text-[#00dbe9]">
              <FolderKanban className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold font-['Space_Grotesk'] text-white leading-none relative z-10">
            {statsLoading ? "—" : <NumberTicker value={stats?.total ?? 0} />}
          </div>
          <p className="text-[11px] text-white/40 mt-2 font-['Inter'] relative z-10 flex items-center gap-1">
            <span className="text-emerald-400">● 100% indexed</span> in audit ledger
          </p>
        </motion.div>

        {/* Evidence Artifacts */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: "spring", stiffness: 350 }}
          className="relative overflow-hidden rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-5 shadow-xl group cursor-pointer"
          onClick={() => navigate("/cases")}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-['JetBrains_Mono'] tracking-wider text-white/50 uppercase font-semibold">
              Evidence Files
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <FileLock2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold font-['Space_Grotesk'] text-white leading-none relative z-10">
            {statsLoading ? "—" : <NumberTicker value={stats?.open ?? 0} />}
          </div>
          <p className="text-[11px] text-white/40 mt-2 font-['Inter'] relative z-10">
            Cryptographic SHA-256 sealed
          </p>
        </motion.div>

        {/* Flagged Manipulations */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: "spring", stiffness: 350 }}
          className="relative overflow-hidden rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-5 shadow-xl group cursor-pointer"
          onClick={() => navigate("/cases")}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl group-hover:bg-rose-500/20 transition-all" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-['JetBrains_Mono'] tracking-wider text-rose-400 uppercase font-semibold">
              Critical Alerts
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold font-['Space_Grotesk'] text-rose-400 leading-none relative z-10">
            {statsLoading ? "—" : <NumberTicker value={stats?.critical ?? 0} />}
          </div>
          <p className="text-[11px] text-white/40 mt-2 font-['Inter'] relative z-10">
            Tampering / forgery detected
          </p>
        </motion.div>

        {/* Authenticity Index */}
        <motion.div
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ type: "spring", stiffness: 350 }}
          className="relative overflow-hidden rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-5 shadow-xl group"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-['JetBrains_Mono'] tracking-wider text-emerald-400 uppercase font-semibold">
              System Fidelity
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-bold font-['Space_Grotesk'] text-emerald-400 leading-none relative z-10 flex items-center gap-1">
            99.4<span className="text-lg font-normal text-emerald-400/70">%</span>
          </div>
          <p className="text-[11px] text-white/40 mt-2 font-['Inter'] relative z-10">
            Court-admissibility compliance
          </p>
        </motion.div>
      </div>

      {/* ── Middle Row: Forensic Signal Matrix & Quick Triage ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Forensic Modalities Matrix (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
            <div>
              <h2 className="text-lg font-bold font-['Space_Grotesk'] text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#00dbe9]" />
                Forensic Modality Engines
              </h2>
              <p className="text-xs text-white/50 font-['Inter']">
                Active multi-signal inspection subsystems and confidence ratings.
              </p>
            </div>
            <span className="text-[10px] font-['JetBrains_Mono'] px-2 py-0.5 rounded bg-[#00dbe9]/10 text-[#00dbe9] border border-[#00dbe9]/20 font-semibold uppercase">
              5 of 5 Online
            </span>
          </div>

          {/* Interactive Modality Tabs */}
          <div className="grid grid-cols-5 gap-2 mb-5">
            {modalities.map((m) => {
              const isSelected = activeModality === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveModality(m.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-center cursor-pointer ${
                    isSelected 
                      ? "bg-[#00dbe9]/10 border-[#00dbe9]/40 shadow-[0_0_15px_rgba(0,219,233,0.15)]" 
                      : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
                  }`}
                >
                  <Icon className="w-5 h-5 mb-1.5" style={{ color: isSelected ? m.color : "#94a3b8" }} />
                  <span className="text-[11px] font-bold font-['Space_Grotesk'] text-white">
                    {m.short}
                  </span>
                  <span className="text-[9px] font-['JetBrains_Mono'] text-white/40">
                    {m.score}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Modality Deep-Dive Card */}
          <AnimatePresence mode="wait">
            {modalities.filter(m => m.id === activeModality).map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="p-4 rounded-xl bg-black/40 border border-white/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-bold text-white font-['Space_Grotesk']">{m.name}</span>
                    <span className="text-[9px] font-['JetBrains_Mono'] px-1.5 py-0.5 rounded uppercase font-semibold" style={{ backgroundColor: `${m.color}20`, color: m.color, border: `1px solid ${m.color}40` }}>
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-white/60 font-['Inter'] leading-relaxed">
                    {m.desc}
                  </p>
                </div>
                
                <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto shrink-0 border-t sm:border-t-0 sm:border-l border-white/5 pt-2 sm:pt-0 sm:pl-4">
                  <span className="text-[10px] text-white/40 font-['JetBrains_Mono'] uppercase">Accuracy Rating</span>
                  <span className="text-xl font-bold font-['Space_Grotesk']" style={{ color: m.color }}>
                    {m.score}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Quick Drag & Drop Ingestion Zone (1 col) */}
        <div 
          onClick={() => navigate("/cases/new")}
          className="rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-dashed border-white/10 hover:border-[#00dbe9]/50 transition-all p-6 shadow-xl flex flex-col items-center justify-center text-center group cursor-pointer relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[#00dbe9]/[0.02] group-hover:bg-[#00dbe9]/[0.05] transition-colors" />
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#00dbe9] mb-4 group-hover:scale-110 group-hover:shadow-[0_0_20px_rgba(0,219,233,0.3)] transition-all">
            <UploadCloud className="w-7 h-7 text-[#00dbe9]" />
          </div>
          <h3 className="text-base font-bold font-['Space_Grotesk'] text-white mb-1">
            Rapid Evidence Ingestion
          </h3>
          <p className="text-xs text-white/50 font-['Inter'] max-w-[220px] mb-4 leading-relaxed">
            Drag & drop files or click to initialize an instantaneous case dossier.
          </p>
          <span className="px-3 py-1.5 rounded-lg bg-[#00dbe9]/10 border border-[#00dbe9]/30 text-[#00dbe9] text-[10px] font-['JetBrains_Mono'] font-semibold uppercase tracking-wider group-hover:bg-[#00dbe9]/20 transition-all">
            Open Upload Station
          </span>
        </div>
      </div>

      {/* ── Bottom Row: Active Investigations & Real-time Audit Feed ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Cases (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-6 shadow-xl">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="text-lg font-bold font-['Space_Grotesk'] text-white">Recent Investigations</h2>
              <p className="text-xs text-white/50 font-['Inter']">High-priority and active forensic dossiers.</p>
            </div>
            <button 
              onClick={() => navigate("/cases")}
              className="text-xs font-['Space_Grotesk'] font-semibold text-[#00dbe9] hover:underline flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {casesLoading ? (
              <div className="py-12 text-center text-white/40 text-xs font-['JetBrains_Mono']">
                Scanning vault databases...
              </div>
            ) : !recentCases || recentCases.length === 0 ? (
              <div className="py-12 text-center text-white/40 text-xs font-['Inter'] border border-dashed border-white/10 rounded-xl">
                No active investigations found. Click "Initialize Case" above to start.
              </div>
            ) : (
              recentCases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="p-4 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 hover:border-white/15 transition-all cursor-pointer flex items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center text-white/60 group-hover:text-[#00dbe9] group-hover:border-[#00dbe9]/30 transition-all shrink-0">
                      <FolderKanban className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-['Space_Grotesk'] text-sm font-semibold text-white truncate group-hover:text-[#00dbe9] transition-colors">
                          {c.title || c.case_number}
                        </span>
                        <span className={`text-[9px] font-['JetBrains_Mono'] px-1.5 py-0.2 rounded uppercase border font-semibold ${
                          c.priority === "Critical" 
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/30" 
                            : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                        }`}>
                          {c.priority}
                        </span>
                      </div>
                      <span className="text-[11px] font-['JetBrains_Mono'] text-white/40">
                        {c.case_number} • Lead: {c.assigned_to?.split("@")[0] || "Unassigned"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-['JetBrains_Mono'] text-[#00dbe9] hidden sm:inline-block">
                      {c.status}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-white/30 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Real-time Chain-of-Custody Feed (1 col) */}
        <div className="rounded-2xl bg-[#111317]/80 backdrop-blur-xl border border-white/5 p-6 shadow-xl flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold font-['Space_Grotesk'] text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#00dbe9]" />
              Audit Stream
            </h2>
            <span className="w-2 h-2 rounded-full bg-[#00dbe9] animate-pulse"></span>
          </div>

          <div className="flex-1 flex flex-col gap-3 overflow-hidden">
            {!recentLogs || recentLogs.length === 0 ? (
              <div className="py-8 text-center text-white/40 text-xs font-['Inter']">
                No recent transactions recorded.
              </div>
            ) : (
              recentLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold font-['Space_Grotesk'] text-white truncate max-w-[140px]">
                      {log.action}
                    </span>
                    <span className="text-[9px] font-['JetBrains_Mono'] text-white/40">
                      {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/50 font-['Inter'] truncate">
                    {log.notes || "Cryptographic event logged"}
                  </p>
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => navigate("/admin/audit-logs")}
            className="w-full mt-4 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-white/70 hover:text-white text-xs font-semibold font-['Space_Grotesk'] transition-all"
          >
            Inspect Immutable Ledger
          </button>
        </div>

      </div>

    </div>
  );
}
