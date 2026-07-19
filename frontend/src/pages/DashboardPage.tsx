import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { casesApi } from "@/api/cases";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { 
  FolderOpen, 
  FileText, 
  Activity, 
  AlertTriangle, 
  Filter, 
  Plus, 
  ArrowRight,
  UploadCloud,
  FileSearch
} from "lucide-react";

// ─── Stat Card ─────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  subColor?: string;
  icon: React.ElementType;
  iconColor?: string;
  valueColor?: string;
}

function StatCard({ label, value, sub, subColor, icon: Icon, iconColor = "text-primary", valueColor = "text-white" }: StatCardProps) {
  return (
    <Card className="bg-black/40 border-white/10 backdrop-blur-md overflow-hidden relative group hover:border-white/20 transition-all duration-300">
      <div className="absolute -right-4 -top-4 opacity-10 group-hover:opacity-20 transition-opacity duration-500 group-hover:scale-110">
        <Icon className={`w-24 h-24 ${iconColor}`} />
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-white/60 uppercase tracking-wider">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
          <span className={`text-4xl font-bold tracking-tight ${valueColor}`}>{value}</span>
          {sub && (
            <span className={`text-xs font-semibold ${subColor ?? "text-white/40"}`}>{sub}</span>
          )}
        </div>
      </CardContent>
    </Card>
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
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-8"
    >
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Overview</h2>
          <p className="text-white/60 max-w-2xl text-sm">
            Real-time forensic operations and analysis metrics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="border-white/10 text-white hover:bg-white/5 gap-2 h-10">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
          <Button 
            onClick={() => navigate("/cases/new")}
            className="bg-primary text-black hover:bg-primary/90 gap-2 h-10 font-bold shadow-[0_0_15px_rgba(166,200,255,0.2)]"
          >
            <Plus className="w-4 h-4" />
            New Investigation
          </Button>
        </div>
      </header>

      {/* ── Stats Grid ──────────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Active Cases"
          value={isLoading ? "…" : (stats?.total ?? 0)}
          sub="+3 this week"
          icon={FolderOpen}
          iconColor="text-blue-500"
          valueColor="text-blue-400"
        />
        <StatCard
          label="Evidence Files"
          value={isLoading ? "…" : (stats?.open ?? 0)}
          sub="Processed"
          icon={FileText}
          iconColor="text-purple-500"
          valueColor="text-purple-400"
        />
        <StatCard
          label="Analyses Run"
          value="856"
          sub="Last 30 days"
          icon={Activity}
          iconColor="text-emerald-500"
          valueColor="text-emerald-400"
        />
        <StatCard
          label="Suspected Manipulations"
          value={isLoading ? "…" : (stats?.critical ?? 0)}
          subColor="text-red-400 bg-red-400/10 px-2 py-0.5 rounded"
          sub="High Priority"
          icon={AlertTriangle}
          iconColor="text-red-500"
          valueColor="text-red-400"
        />
      </section>

      {/* ── Recent Cases Table ───────────────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white tracking-tight">Recent Investigations</h3>
          <Link
            to="/cases"
            className="text-sm font-semibold text-primary hover:text-blue-400 transition-colors flex items-center gap-1"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <Card className="bg-black/40 border-white/10 backdrop-blur-md overflow-hidden">
          <Table>
            <TableHeader className="bg-white/5 border-b border-white/10">
              <TableRow className="hover:bg-transparent border-none">
                <TableHead className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12">Case ID</TableHead>
                <TableHead className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12">Title</TableHead>
                <TableHead className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12 hidden md:table-cell">Status</TableHead>
                <TableHead className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12 hidden lg:table-cell">Priority</TableHead>
                <TableHead className="text-white/50 text-xs uppercase tracking-widest font-semibold h-12 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!recentCases || recentCases.length === 0 ? (
                <TableRow className="border-white/5 hover:bg-white/5">
                  <TableCell colSpan={5} className="h-24 text-center text-white/50 text-sm">
                    No cases yet. <button onClick={() => navigate("/cases/new")} className="text-primary hover:underline font-semibold">Create one →</button>
                  </TableCell>
                </TableRow>
              ) : (
                recentCases.map((c) => (
                  <TableRow 
                    key={c.id} 
                    className="border-white/5 hover:bg-white/5 cursor-pointer group transition-colors"
                    onClick={() => navigate(`/cases/${c.id}`)}
                  >
                    <TableCell className="font-mono text-sm text-primary group-hover:text-blue-400 transition-colors">
                      {c.case_number}
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-white truncate max-w-[280px]">{c.title}</p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <StatusChip status={c.status} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <PriorityChip priority={c.priority} />
                    </TableCell>
                    <TableCell className="text-right">
                      <ArrowRight className="inline-block w-4 h-4 text-white/30 group-hover:text-primary transition-all opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0" />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </section>

      {/* ── Quick Actions ───────────────────────────────────────────────── */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: Plus, label: "New Investigation", desc: "Start a fresh forensic case", to: "/cases/new", color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
          { icon: FileSearch, label: "Browse Cases", desc: "View all active cases", to: "/cases", color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
          { icon: UploadCloud, label: "Upload Evidence", desc: "Ingest new evidence files", to: "/cases", color: "text-purple-400", bg: "bg-purple-400/10", border: "border-purple-400/20" },
        ].map(({ icon: Icon, label, desc, to, color, bg, border }) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className="flex flex-col text-left bg-black/40 border-white/10 rounded-xl p-6 hover:border-white/30 transition-all duration-300 hover:bg-white/5 group"
          >
            <div className={`p-3 rounded-lg ${bg} ${border} border mb-4 group-hover:scale-110 transition-transform duration-300`}>
              <Icon className={`w-6 h-6 ${color}`} />
            </div>
            <p className="font-semibold text-white mb-1">{label}</p>
            <p className="text-sm text-white/50">{desc}</p>
          </button>
        ))}
      </section>
    </motion.div>
  );
}

// ─── Small helpers ─────────────────────────────────────────────────────────
function StatusChip({ status }: { status: string }) {
  if (status === "Open") return <Badge variant="default" className="bg-blue-500/20 text-blue-400 border-blue-500/50 hover:bg-blue-500/30">Open</Badge>;
  if (status === "In Progress") return <Badge variant="default" className="bg-amber-500/20 text-amber-400 border-amber-500/50 hover:bg-amber-500/30">In Progress</Badge>;
  if (status === "Completed") return <Badge variant="default" className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30">Completed</Badge>;
  return <Badge variant="outline" className="text-white/50 border-white/20">Archived</Badge>;
}

function PriorityChip({ priority }: { priority: string }) {
  if (priority === "Critical") return <Badge variant="destructive" className="bg-red-500/20 text-red-400 border-red-500/50 hover:bg-red-500/30">Critical</Badge>;
  if (priority === "High") return <Badge variant="default" className="bg-orange-500/20 text-orange-400 border-orange-500/50 hover:bg-orange-500/30">High</Badge>;
  if (priority === "Medium") return <Badge variant="default" className="bg-blue-500/20 text-blue-400 border-blue-500/50 hover:bg-blue-500/30">Medium</Badge>;
  return <Badge variant="outline" className="text-white/50 border-white/20">Low</Badge>;
}
