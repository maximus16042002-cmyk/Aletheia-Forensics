import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { casesApi } from "@/api/cases";

// ─── Stat Card ─────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  subColor?: string;
  icon: string;
  iconColor?: string;
  valueColor?: string;
}

function StatCard({ label, value, sub, subColor, icon, iconColor = "text-primary", valueColor = "text-primary" }: StatCardProps) {
  return (
    <div className="stat-card group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        <span className={`material-symbols-outlined text-4xl ${iconColor}`}>{icon}</span>
      </div>
      <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-4">{label}</p>
      <div className="flex items-baseline gap-2">
        <span className={`font-display-lg text-display-lg tracking-tight ${valueColor}`}>{value}</span>
        {sub && (
          <span className={`font-label-xs text-label-xs ${subColor ?? "text-outline"}`}>{sub}</span>
        )}
      </div>
    </div>
  );
}

// ─── Dashboard Page ─────────────────────────────────────────────────────────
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
    <div className="animate-fade-in">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-xl">
        <div>
          <h2 className="font-display-lg text-display-lg text-on-surface mb-2">Overview</h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
            Real-time forensic operations and analysis metrics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-md py-[10px] rounded-lg border border-white/10 bg-transparent text-on-surface font-technical-sm text-technical-sm hover:bg-white/5 transition-all duration-200 active:scale-95">
            <span className="material-symbols-outlined text-[18px]">filter_list</span>
            Filter
          </button>
          <button
            onClick={() => navigate("/cases/new")}
            className="flex items-center gap-2 px-md py-[10px] rounded-lg bg-primary text-on-primary font-technical-sm text-technical-sm font-medium hover:bg-primary-fixed transition-all duration-200 active:scale-95 glow-primary"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Investigation
          </button>
        </div>
      </header>

      {/* ── Stats Grid ──────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-xl">
        <StatCard
          label="Active Cases"
          value={isLoading ? "…" : (stats?.total ?? 0)}
          sub="+3 this week"
          icon="folder_open"
          iconColor="text-primary"
          valueColor="text-primary"
        />
        <StatCard
          label="Evidence Files"
          value={isLoading ? "…" : (stats?.open ?? 0)}
          sub="Processed"
          icon="draft"
          iconColor="text-tertiary"
          valueColor="text-tertiary"
        />
        <StatCard
          label="Analyses Run"
          value="856"
          sub="Last 30 days"
          icon="data_usage"
          iconColor="text-secondary"
          valueColor="text-secondary"
        />
        <StatCard
          label="Suspected Manipulations"
          value={isLoading ? "…" : (stats?.critical ?? 0)}
          subColor="text-error/70 bg-error/10 px-2 py-0.5 rounded"
          sub="High Priority"
          icon="warning"
          iconColor="text-error"
          valueColor="text-error"
        />
      </section>

      {/* ── Recent Cases Table ───────────────────────────────────────────── */}
      <section className="mb-xl">
        <div className="flex items-center justify-between mb-md">
          <h3 className="font-headline-md text-headline-md text-on-surface">Recent Investigations</h3>
          <Link
            to="/cases"
            className="font-technical-sm text-technical-sm text-primary hover:text-primary-fixed transition-colors flex items-center gap-1"
          >
            View all
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>

        <div className="bg-[#121214] border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5">
                <th className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">Case ID</th>
                <th className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">Title</th>
                <th className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider hidden md:table-cell">Status</th>
                <th className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider hidden lg:table-cell">Priority</th>
                <th className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {!recentCases || recentCases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-lg py-8 text-center font-technical-sm text-technical-sm text-on-surface-variant">
                    No cases yet. <button onClick={() => navigate("/cases/new")} className="text-primary hover:underline">Create one →</button>
                  </td>
                </tr>
              ) : (
                recentCases.map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-white/[0.03] cursor-pointer transition-colors group"
                    onClick={() => navigate(`/cases/${c.id}`)}
                  >
                    <td className="px-lg py-md font-technical-sm text-technical-sm text-primary group-hover:text-primary-fixed transition-colors">
                      {c.case_number}
                    </td>
                    <td className="px-lg py-md">
                      <p className="font-technical-sm text-technical-sm text-on-surface truncate max-w-[280px]">{c.title}</p>
                    </td>
                    <td className="px-lg py-md hidden md:table-cell">
                      <StatusChip status={c.status} />
                    </td>
                    <td className="px-lg py-md hidden lg:table-cell">
                      <PriorityChip priority={c.priority} />
                    </td>
                    <td className="px-lg py-md text-right">
                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100">
                        arrow_forward
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Quick Actions ───────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-md">
        {[
          { icon: "add_circle", label: "New Investigation", desc: "Start a fresh forensic case", to: "/cases/new", color: "text-primary" },
          { icon: "folder_open", label: "Browse Cases", desc: "View all active cases", to: "/cases", color: "text-secondary" },
          { icon: "upload_file", label: "Upload Evidence", desc: "Ingest new evidence files", to: "/cases", color: "text-tertiary" },
        ].map(({ icon, label, desc, to, color }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className="bg-[#121214] border border-white/5 rounded-xl p-lg text-left group hover:border-white/10 transition-all duration-200 hover:bg-white/[0.03] active:scale-[0.99]"
          >
            <span className={`material-symbols-outlined text-2xl mb-3 ${color}`}>{icon}</span>
            <p className="font-technical-sm text-technical-sm text-on-surface mb-1">{label}</p>
            <p className="font-label-xs text-label-xs text-on-surface-variant">{desc}</p>
          </button>
        ))}
      </section>
    </div>
  );
}

// ─── Small helpers ─────────────────────────────────────────────────────────
function StatusChip({ status }: { status: string }) {
  const map: Record<string, string> = {
    Open: "chip-routine",
    "In Progress": "chip-processing",
    Completed: "chip-completed",
    Archived: "text-on-surface-variant border-outline-variant/30 bg-transparent border",
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded font-label-xs text-label-xs ${map[status] ?? "chip-routine"}`}>
      {status}
    </span>
  );
}

function PriorityChip({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    Critical: "chip-critical",
    High:     "chip-elevated",
    Medium:   "chip-routine",
    Low:      "text-on-surface-variant/70 border border-outline-variant/20 bg-transparent",
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded font-label-xs text-label-xs ${map[priority] ?? "chip-routine"}`}>
      {priority}
    </span>
  );
}
