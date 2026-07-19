import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { Case } from "@/types";
import { formatAnalystName } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion } from "framer-motion";
import { 
  ChevronRight, 
  Grid, 
  List, 
  Plus, 
  Search, 
  RefreshCw, 
  AlertCircle, 
  Briefcase, 
  User, 
  Calendar,
  ArrowRight
} from "lucide-react";

// ─── Priority badge ─────────────────────────────────────────────────────────
function PriorityBadge({ priority }: { priority: string }) {
  if (priority === "Critical") return <Badge variant="destructive" className="bg-red-500/20 text-red-400 border-red-500/50 hover:bg-red-500/30 font-mono tracking-widest text-[10px]">CRITICAL</Badge>;
  if (priority === "High") return <Badge variant="default" className="bg-orange-500/20 text-orange-400 border-orange-500/50 hover:bg-orange-500/30 font-mono tracking-widest text-[10px]">ELEVATED</Badge>;
  if (priority === "Medium") return <Badge variant="default" className="bg-blue-500/20 text-blue-400 border-blue-500/50 hover:bg-blue-500/30 font-mono tracking-widest text-[10px]">ROUTINE</Badge>;
  return <Badge variant="outline" className="text-white/50 border-white/20 font-mono tracking-widest text-[10px]">LOW</Badge>;
}

// ─── Status badge ───────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { dot: string; label: string }> = {
    Open:        { dot: "bg-blue-500 animate-pulse", label: "Open" },
    "In Progress": { dot: "bg-amber-500 animate-pulse", label: "Processing" },
    Completed:   { dot: "bg-emerald-500",             label: "Completed" },
    Archived:    { dot: "bg-white/30",                label: "Archived" },
  };
  const { dot, label } = map[status] ?? map["Open"];
  return (
    <span className="flex items-center gap-2 text-xs font-medium text-white/70">
      <span className={`w-2 h-2 rounded-full ${dot} shadow-[0_0_8px_currentColor]`} />
      {label}
    </span>
  );
}

// ─── Case Card ──────────────────────────────────────────────────────────────
function CaseCard({ c, onClick }: { c: Case; onClick: () => void }) {
  const created = format(new Date(c.created_at), "MMM dd, yyyy");

  return (
    <Card
      className="bg-black/40 border-white/10 overflow-hidden hover:border-white/30 transition-all duration-300 cursor-pointer group hover:bg-white/5 hover:-translate-y-1 shadow-lg"
      onClick={onClick}
    >
      {/* Card header strip */}
      <div className="relative h-24 bg-gradient-to-br from-white/5 to-transparent border-b border-white/5 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
        </div>
        <Briefcase className="w-10 h-10 text-primary/20 group-hover:scale-110 transition-transform duration-500" />
        <div className="absolute top-3 left-3">
          <PriorityBadge priority={c.priority} />
        </div>
        <div className="absolute top-3 right-3">
          <StatusBadge status={c.status} />
        </div>
      </div>

      <CardContent className="p-5">
        <p className="text-xs font-mono text-primary/80 mb-2">{c.case_number}</p>
        <h3 className="text-sm font-semibold text-white leading-snug mb-2 line-clamp-2 group-hover:text-blue-400 transition-colors duration-200">
          {c.title}
        </h3>
        {c.description && (
          <p className="text-xs text-white/50 line-clamp-2 mb-4">
            {c.description}
          </p>
        )}

        {/* Footer meta */}
        <div className="flex items-center justify-between pt-4 border-t border-white/5">
          <span className="flex items-center gap-1.5 text-xs font-medium text-white/60">
            <User className="w-3.5 h-3.5" />
            {formatAnalystName(c.assigned_to)}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-medium text-white/60">
            <Calendar className="w-3.5 h-3.5" />
            {created}
          </span>
        </div>
      </CardContent>
    </Card>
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
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-[1440px] mx-auto space-y-6"
    >
      {/* ── Breadcrumbs ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-xs font-medium text-white/50 mb-2">
        <button onClick={() => navigate("/dashboard")} className="hover:text-primary transition-colors">Home</button>
        <ChevronRight className="w-3 h-3" />
        <span className="text-white">Cases</span>
      </div>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Active Cases</h1>
          <p className="text-sm text-white/60 mt-1">
            Manage and analyze ongoing forensic investigations across the network.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/10 p-1 rounded-lg">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode("grid")}
              className={`h-8 w-8 rounded ${viewMode === "grid" ? "bg-white/10 text-primary" : "text-white/50 hover:text-white"}`}
            >
              <Grid className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setViewMode("list")}
              className={`h-8 w-8 rounded ${viewMode === "list" ? "bg-white/10 text-primary" : "text-white/50 hover:text-white"}`}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
          <Button
            onClick={() => navigate("/cases/new")}
            className="bg-primary text-black hover:bg-primary/90 font-bold gap-2 shadow-[0_0_15px_rgba(166,200,255,0.2)]"
          >
            <Plus className="w-4 h-4" />
            New Investigation
          </Button>
        </div>
      </div>

      {/* ── Filters Bar ────────────────────────────────────────────────── */}
      <Card className="bg-black/60 backdrop-blur-xl border-white/10">
        <div className="p-4 flex flex-col lg:flex-row gap-4 items-center">
          {/* Search */}
          <div className="relative w-full lg:w-80 flex-shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <Input
              className="bg-white/5 border-white/10 text-white pl-10 h-10 focus-visible:ring-primary focus-visible:border-primary placeholder:text-white/30"
              placeholder="Filter cases by ID or alias..."
              type="text"
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            />
          </div>

          {/* Filter dropdowns */}
          <div className="flex w-full overflow-x-auto gap-3 scrollbar-hide items-center">
            <select
              className="h-10 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white cursor-pointer focus:ring-1 focus:ring-primary outline-none hover:bg-white/10 transition-colors min-w-[140px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="" className="bg-zinc-900">Status: All</option>
              <option value="Open" className="bg-zinc-900">Open</option>
              <option value="In Progress" className="bg-zinc-900">In Progress</option>
              <option value="Completed" className="bg-zinc-900">Completed</option>
              <option value="Archived" className="bg-zinc-900">Archived</option>
            </select>

            <select
              className="h-10 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white cursor-pointer focus:ring-1 focus:ring-primary outline-none hover:bg-white/10 transition-colors min-w-[140px]"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="" className="bg-zinc-900">Priority: All</option>
              <option value="Critical" className="bg-zinc-900">Critical</option>
              <option value="High" className="bg-zinc-900">High</option>
              <option value="Medium" className="bg-zinc-900">Medium</option>
              <option value="Low" className="bg-zinc-900">Low</option>
            </select>

            {(search || statusFilter || priorityFilter) && (
              <Button
                variant="outline"
                onClick={() => { setSearch(""); setStatusFilter(""); setPriorityFilter(""); }}
                className="h-10 border-white/10 text-white/70 hover:text-white hover:bg-white/10 gap-2 whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                Reset
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* ── Cases Grid / List ────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white/5 border border-white/10 rounded-xl h-56 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <p className="text-red-400 font-medium">Failed to load cases. Please try again.</p>
        </div>
      ) : !cases || cases.length === 0 ? (
        <EmptyState onNew={() => navigate("/cases/new")} />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
          {cases.map((c: Case) => (
            <CaseCard key={c.id} c={c} onClick={() => navigate(`/cases/${c.id}`)} />
          ))}
        </div>
      ) : (
        <Card className="bg-black/40 border-white/10 overflow-hidden">
          <Table>
            <TableHeader className="bg-white/5 border-b border-white/10">
              <TableRow className="hover:bg-transparent border-none">
                {["Case ID", "Title", "Status", "Priority", "Investigator", "Created", ""].map((h) => (
                  <TableHead key={h} className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12">
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((c: Case) => (
                <TableRow
                  key={c.id}
                  className="border-white/5 hover:bg-white/5 cursor-pointer transition-colors group"
                  onClick={() => navigate(`/cases/${c.id}`)}
                >
                  <TableCell className="font-mono text-sm text-primary">{c.case_number}</TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-white max-w-[240px] truncate">{c.title}</p>
                    {c.description && (
                      <p className="text-xs text-white/50 max-w-[240px] truncate mt-1">{c.description}</p>
                    )}
                  </TableCell>
                  <TableCell><StatusBadge status={c.status} /></TableCell>
                  <TableCell><PriorityBadge priority={c.priority} /></TableCell>
                  <TableCell className="text-sm text-white/80">
                    {formatAnalystName(c.assigned_to)}
                  </TableCell>
                  <TableCell className="text-xs text-white/50 font-medium">
                    {format(new Date(c.created_at), "MMM dd, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <ArrowRight className="inline-block w-4 h-4 text-white/30 group-hover:text-primary transition-all opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="px-6 py-4 border-t border-white/5 flex justify-between items-center bg-white/[0.02]">
            <span className="text-xs font-medium text-white/50">
              Showing {cases.length} investigation{cases.length !== 1 ? "s" : ""}
            </span>
          </div>
        </Card>
      )}
    </motion.div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────
function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <Card className="bg-black/40 border-white/10 flex flex-col items-center justify-center h-[400px] text-center p-8">
      <div className="w-16 h-16 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-6">
        <Briefcase className="w-8 h-8 text-blue-400" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">No investigations found</h3>
      <p className="text-white/60 mb-8 max-w-sm text-sm">
        Start by creating a new investigation to begin your forensic analysis.
      </p>
      <Button
        onClick={onNew}
        className="bg-primary text-black hover:bg-primary/90 font-bold gap-2"
      >
        <Plus className="w-4 h-4" />
        New Investigation
      </Button>
    </Card>
  );
}
