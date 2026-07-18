import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { Case } from "@/types";
import { formatAnalystName } from "@/lib/utils";

// ─── Priority badge ─────────────────────────────────────────────────────────
function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    Critical: { cls: "chip-critical", label: "CRITICAL" },
    High:     { cls: "chip-elevated", label: "ELEVATED" },
    Medium:   { cls: "chip-routine",  label: "ROUTINE" },
    Low:      { cls: "text-on-surface-variant/60 border border-outline-variant/20", label: "LOW" },
  };
  const { cls, label } = map[priority] ?? map["Medium"];
  return (
    <span className={`inline-flex px-2 py-0.5 rounded font-label-xs text-label-xs ${cls}`}>{label}</span>
  );
}

// ─── Status badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { dot: string; label: string }> = {
    Open:        { dot: "bg-primary animate-pulse", label: "Open" },
    "In Progress": { dot: "bg-secondary animate-pulse", label: "Processing" },
    Completed:   { dot: "bg-[#64dd9b]",             label: "Completed" },
    Archived:    { dot: "bg-outline",                label: "Archived" },
  };
  const { dot, label } = map[status] ?? map["Open"];
  return (
    <span className="flex items-center gap-1.5 font-label-xs text-label-xs text-on-surface-variant">
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

// ─── Case Card ──────────────────────────────────────────────────────────────
function CaseCard({ c, onClick }: { c: Case; onClick: () => void }) {
  const created = format(new Date(c.created_at), "MMM dd, yyyy");

  return (
    <div
      className="bg-[#121214] border border-white/5 rounded-xl overflow-hidden hover:border-white/10 transition-all duration-200 cursor-pointer group hover:bg-white/[0.02] hover:-translate-y-0.5 active:scale-[0.99]"
      onClick={onClick}
    >
      {/* Card header strip */}
      <div className="relative h-20 bg-gradient-to-br from-surface-container-high to-background border-b border-white/5 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "linear-gradient(rgba(166,200,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(166,200,255,0.3) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
        </div>
        <span className="material-symbols-outlined text-4xl text-primary/20">work</span>
        {/* Priority badge */}
        <div className="absolute top-3 left-3">
          <PriorityBadge priority={c.priority} />
        </div>
        {/* Status dot */}
        <div className="absolute top-3 right-3">
          <StatusBadge status={c.status} />
        </div>
      </div>

      {/* Card body */}
      <div className="p-lg">
        <p className="font-label-xs text-label-xs text-on-surface-variant mb-1">{c.case_number}</p>
        <h3 className="font-technical-sm text-technical-sm text-on-surface leading-snug mb-3 line-clamp-2 group-hover:text-primary transition-colors duration-200">
          {c.title}
        </h3>
        {c.description && (
          <p className="font-label-xs text-label-xs text-on-surface-variant/70 line-clamp-2 mb-3">
            {c.description}
          </p>
        )}

        {/* Footer meta */}
        <div className="flex items-center justify-between pt-3 border-t border-white/5">
          <span className="flex items-center gap-1 font-label-xs text-label-xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px]">person</span>
            {formatAnalystName(c.assigned_to)}
          </span>
          <span className="flex items-center gap-1 font-label-xs text-label-xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[14px]">calendar_today</span>
            {created}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── CasesListPage ──────────────────────────────────────────────────────────
export function CasesListPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const navigate = useNavigate();

  const { data: cases, isLoading, error } = useQuery({
    queryKey: ["cases", search, statusFilter, priorityFilter],
    queryFn: () =>
      casesApi.list({
        search: search || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
      }),
  });

  return (
    <div className="animate-fade-in max-w-[1440px] mx-auto">
      {/* ── Breadcrumbs ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-xs mb-md font-technical-sm text-technical-sm text-on-surface-variant">
        <button onClick={() => navigate("/dashboard")} className="hover:text-primary transition-colors">Home</button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-on-surface">Cases</span>
      </div>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md mb-xl">
        <div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tight">Active Cases</h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-xs">
            Manage and analyze ongoing forensic investigations across the network.
          </p>
        </div>
        <div className="flex items-center gap-sm">
          {/* View toggle */}
          <div className="flex items-center gap-xs bg-surface-container-low border border-white/5 p-xs rounded-lg">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-xs rounded transition-colors ${viewMode === "grid" ? "bg-surface-container text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"}`}
            >
              <span className="material-symbols-outlined text-[20px]" style={viewMode === "grid" ? { fontVariationSettings: "'FILL' 1" } : {}}>
                grid_view
              </span>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-xs rounded transition-colors ${viewMode === "list" ? "bg-surface-container text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface hover:bg-white/5"}`}
            >
              <span className="material-symbols-outlined text-[20px]" style={viewMode === "list" ? { fontVariationSettings: "'FILL' 1" } : {}}>
                view_list
              </span>
            </button>
          </div>
          <button
            onClick={() => navigate("/cases/new")}
            className="flex items-center gap-xs bg-primary text-on-primary px-md py-sm rounded-lg font-technical-sm text-technical-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-all duration-200 active:scale-95 glow-primary"
          >
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>add</span>
            New Investigation
          </button>
        </div>
      </div>

      {/* ── Filters Bar ────────────────────────────────────────────────── */}
      <div className="bg-surface-dim/80 backdrop-blur-xl border border-white/5 rounded-xl p-md mb-xl flex flex-col lg:flex-row gap-md items-center shadow-lg shadow-black/20">
        {/* Search */}
        <div className="relative w-full lg:w-80 flex-shrink-0">
          <span
            className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline text-[18px]"
            style={{ fontVariationSettings: "'FILL' 0" }}
          >
            filter_alt
          </span>
          <input
            className="w-full bg-surface-container border-b border-white/10 px-md pl-10 py-sm font-technical-sm text-technical-sm text-on-surface focus:border-primary focus:bg-surface-container-high transition-all outline-none rounded-t-sm placeholder:text-on-surface-variant/50"
            placeholder="Filter cases by ID or alias..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filter dropdowns */}
        <div className="flex w-full overflow-x-auto gap-sm scrollbar-hide items-center">
          <select
            className="appearance-none bg-surface-container border border-white/5 rounded-lg px-md py-sm font-technical-sm text-technical-sm text-on-surface cursor-pointer focus:border-primary outline-none hover:bg-surface-container-high transition-colors min-w-[140px]"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Status: All</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>

          <select
            className="appearance-none bg-surface-container border border-white/5 rounded-lg px-md py-sm font-technical-sm text-technical-sm text-on-surface cursor-pointer focus:border-primary outline-none hover:bg-surface-container-high transition-colors min-w-[140px]"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">Priority: All</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {(search || statusFilter || priorityFilter) && (
            <button
              onClick={() => { setSearch(""); setStatusFilter(""); setPriorityFilter(""); }}
              className="flex items-center gap-1 font-technical-sm text-technical-sm text-on-surface-variant hover:text-primary transition-colors px-sm py-sm border border-white/5 rounded-lg hover:border-primary/30 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── Cases Grid / List ────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-md">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#121214] border border-white/5 rounded-xl h-52 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <span className="material-symbols-outlined text-4xl text-error mb-3">error</span>
          <p className="font-technical-sm text-technical-sm text-error">Failed to load cases</p>
        </div>
      ) : !cases || cases.length === 0 ? (
        <EmptyState onNew={() => navigate("/cases/new")} />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-md">
          {cases.map((c: Case) => (
            <CaseCard key={c.id} c={c} onClick={() => navigate(`/cases/${c.id}`)} />
          ))}
        </div>
      ) : (
        <div className="bg-[#121214] border border-white/5 rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-white/5">
                {["Case ID", "Title", "Status", "Priority", "Investigator", "Created", ""].map((h) => (
                  <th key={h} className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {cases.map((c: Case) => (
                <tr
                  key={c.id}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors group"
                  onClick={() => navigate(`/cases/${c.id}`)}
                >
                  <td className="px-lg py-md font-technical-sm text-technical-sm text-primary">{c.case_number}</td>
                  <td className="px-lg py-md">
                    <p className="font-technical-sm text-technical-sm text-on-surface max-w-[240px] truncate">{c.title}</p>
                    {c.description && (
                      <p className="font-label-xs text-label-xs text-on-surface-variant max-w-[240px] truncate">{c.description}</p>
                    )}
                  </td>
                  <td className="px-lg py-md"><StatusBadge status={c.status} /></td>
                  <td className="px-lg py-md"><PriorityBadge priority={c.priority} /></td>
                  <td className="px-lg py-md font-technical-sm text-technical-sm text-on-surface">
                    {formatAnalystName(c.assigned_to)}
                  </td>
                  <td className="px-lg py-md font-label-xs text-label-xs text-on-surface-variant">
                    {format(new Date(c.created_at), "MMM dd, yyyy")}
                  </td>
                  <td className="px-lg py-md text-right">
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100">
                      arrow_forward
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-lg py-md border-t border-white/5 flex justify-between items-center">
            <span className="font-label-xs text-label-xs text-on-surface-variant">
              Showing {cases.length} investigation{cases.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────
function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-center">
      <div className="w-16 h-16 rounded-full bg-primary-container/10 border border-primary/20 flex items-center justify-center mb-4">
        <span className="material-symbols-outlined text-2xl text-primary">work_outline</span>
      </div>
      <h3 className="font-headline-md text-headline-md text-on-surface mb-2">No investigations found</h3>
      <p className="font-body-md text-body-md text-on-surface-variant mb-6 max-w-sm">
        Start by creating a new investigation to begin your forensic analysis.
      </p>
      <button
        onClick={onNew}
        className="flex items-center gap-2 bg-primary text-on-primary px-md py-sm rounded-lg font-technical-sm text-technical-sm hover:bg-primary-fixed transition-all duration-200 active:scale-95"
      >
        <span className="material-symbols-outlined text-[18px]">add</span>
        New Investigation
      </button>
    </div>
  );
}
