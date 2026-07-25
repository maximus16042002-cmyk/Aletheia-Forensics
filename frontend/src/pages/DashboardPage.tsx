import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { casesApi } from "@/api/cases";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FolderOpen, 
  FileText, 
  Activity, 
  AlertTriangle, 
  Plus,
  Download,
  ShieldCheck,
  Zap,
  Lock
} from "lucide-react";
import NumberTicker from "@/components/magicui/NumberTicker";

export function DashboardPage() {
  const navigate = useNavigate();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["case-stats"],
    queryFn: casesApi.getStats,
  });

  const { data: recentCases } = useQuery({
    queryKey: ["cases", "", "", ""],
    queryFn: () => casesApi.list({ limit: 5 }),
  });

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="flex-1 flex flex-col min-w-0"
    >
      {/* ── Page Header ───────────────────────────── */}
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <motion.h1 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="font-display-lg text-[32px] text-on-surface tracking-tight font-bold"
          >
            Overview
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="font-body-md text-[14px] text-on-surface-variant mt-1"
          >
            Active session: Forensics Lab Alpha-9
          </motion.p>
        </div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="flex gap-3"
        >
          <button className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl font-label-caps text-[11px] tracking-wider text-on-surface flex items-center gap-2 hover:bg-white/10 hover-lift transition-all">
            <Download className="w-4 h-4" /> EXPORT REPORT
          </button>
          <button 
            onClick={() => navigate("/cases/new")} 
            className="bg-primary/20 border border-primary/30 text-white font-label-caps text-[11px] tracking-wider px-4 py-2 rounded-xl hover:bg-primary/30 hover:border-primary/50 transition-all hover-lift flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
          >
            <Plus className="w-4 h-4" /> NEW CASE
          </button>
        </motion.div>
      </div>

      <div className="space-y-6">
        {/* ── Bento Grid Layout ──────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">
          
          {/* System Integrity Gauge (Spans 1 col) */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-panel glass-reflection hover-lift rounded-[24px] p-6 flex flex-col items-center justify-center relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-tertiary/5 opacity-50 blur-xl rounded-full scale-150 group-hover:bg-tertiary/10 transition-all duration-700"></div>
            <h2 className="font-label-caps text-[11px] text-on-surface-variant absolute top-6 left-6 uppercase tracking-wider">System Integrity</h2>
            
            <div className="relative w-40 h-40 mt-8 mb-4">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" fill="none" r="45" stroke="rgba(255,255,255,0.05)" strokeWidth="4"></circle>
                <circle className="gauge-animate" cx="50" cy="50" fill="none" r="45" stroke="var(--color-tertiary)" strokeDasharray="283" strokeDashoffset="283" strokeWidth="4" style={{ filter: 'drop-shadow(0 0 4px rgba(76, 215, 246, 0.4))', animation: 'gauge-fill 1.5s cubic-bezier(0.4, 0, 0.2, 1) forwards' }}></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display-lg text-[32px] font-bold text-tertiary drop-shadow-[0_0_10px_rgba(76,215,246,0.5)]">94%</span>
                <span className="font-mono-data text-[11px] text-on-surface-variant mt-1">SECURE</span>
              </div>
            </div>
            
            <div className="w-full flex justify-between items-center text-[11px] font-mono-data text-on-surface-variant mt-2 pt-4 border-t border-white/5">
              <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-tertiary shadow-[0_0_4px_var(--color-tertiary)]"></span> Nodes: 128</span>
              <span>Threats: 0</span>
            </div>
          </motion.div>

          {/* Active Investigations (Spans 2 cols) */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-panel glass-reflection hover-lift rounded-[24px] p-6 md:col-span-2 xl:col-span-2 flex flex-col"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Active Investigations</h2>
              <button onClick={() => navigate("/cases")} className="text-primary hover:text-primary-fixed-dim transition-colors text-[11px] font-label-caps uppercase tracking-wider">View All</button>
            </div>
            <div className="flex-1 flex flex-col gap-3 justify-center">
              <AnimatePresence>
                {!recentCases || recentCases.length === 0 ? (
                  <div className="h-24 flex items-center justify-center text-on-surface-variant text-sm border border-white/5 border-dashed rounded-xl">
                    No active cases. <button onClick={() => navigate("/cases/new")} className="ml-2 text-primary hover:underline">Create one</button>
                  </div>
                ) : (
                  recentCases.slice(0, 2).map((c, idx) => (
                    <motion.div 
                      key={c.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + (idx * 0.1) }}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      className="bg-black/20 rounded-xl p-4 border border-white/5 hover-lift transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl -mr-8 -mt-8 group-hover:bg-primary/20 transition-all"></div>
                      <div className="flex justify-between items-start mb-2 relative z-10">
                        <span className="px-2 py-1 bg-white/5 text-on-surface border border-white/10 rounded-[6px] font-mono-data text-[10px] uppercase">{c.case_number}</span>
                        <Lock className={`w-4 h-4 ${c.priority === 'Critical' ? 'text-error' : 'text-primary'}`} />
                      </div>
                      <div className="relative z-10">
                        <h3 className="font-title-md text-[15px] font-semibold text-on-surface mb-1 truncate">{c.title}</h3>
                        <p className="font-body-md text-[12px] text-on-surface-variant truncate max-w-[80%]">{c.description || 'No description provided.'}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-[11px] text-on-surface-variant relative z-10">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1.5"><FolderOpen className="w-3.5 h-3.5" /> 3 files</span>
                          <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" /> Processing</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-[4px] font-label-caps tracking-wider ${c.priority === 'Critical' ? 'bg-error/10 text-error border border-error/20' : 'bg-primary/10 text-primary border border-primary/20'}`}>{c.priority}</span>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Quick Actions (Spans 1 col) */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel glass-reflection hover-lift rounded-[24px] p-6 flex flex-col h-full"
          >
            <h2 className="font-label-caps text-[11px] text-on-surface-variant mb-6 uppercase tracking-wider">Quick Actions</h2>
            <div className="flex-1 flex flex-col gap-3">
              <button 
                onClick={() => navigate('/cases/new')}
                className="w-full flex-1 bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-xl flex flex-col items-center justify-center gap-2 group transition-all text-primary hover-lift"
              >
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="font-label-caps text-[11px] tracking-wider uppercase">New Case</span>
              </button>
              
              <button className="w-full flex-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex flex-col items-center justify-center gap-2 group transition-all text-on-surface hover-lift">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="font-label-caps text-[11px] tracking-wider uppercase text-on-surface-variant group-hover:text-on-surface transition-colors">Quick Scan</span>
              </button>
            </div>
          </motion.div>
        </div>

        {/* ── Key Metrics ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="glass-panel p-5 rounded-[20px] flex flex-col gap-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><FolderOpen className="w-12 h-12" /></div>
            <span className="text-[11px] font-label-caps text-on-surface-variant uppercase tracking-wider">Total Cases</span>
            <div className="text-[28px] font-bold text-on-surface font-display-lg leading-none">
              {isLoading ? "…" : <NumberTicker value={stats?.total ?? 0} />}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-panel p-5 rounded-[20px] flex flex-col gap-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><FileText className="w-12 h-12" /></div>
            <span className="text-[11px] font-label-caps text-on-surface-variant uppercase tracking-wider">Evidence Files</span>
            <div className="text-[28px] font-bold text-on-surface font-display-lg leading-none">
              {isLoading ? "…" : <NumberTicker value={stats?.open ?? 0} />}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="glass-panel p-5 rounded-[20px] flex flex-col gap-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-primary"><Activity className="w-12 h-12" /></div>
            <span className="text-[11px] font-label-caps text-on-surface-variant uppercase tracking-wider">Analyses Run</span>
            <div className="text-[28px] font-bold text-primary font-display-lg leading-none">
              856
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="glass-panel p-5 rounded-[20px] flex flex-col gap-2 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-error"><AlertTriangle className="w-12 h-12" /></div>
            <span className="text-[11px] font-label-caps text-on-surface-variant uppercase tracking-wider text-error">Critical Alerts</span>
            <div className="text-[28px] font-bold text-error font-display-lg leading-none">
              {isLoading ? "…" : <NumberTicker value={stats?.critical ?? 0} />}
            </div>
          </motion.div>
        </div>

      </div>
    </motion.div>
  );
}
