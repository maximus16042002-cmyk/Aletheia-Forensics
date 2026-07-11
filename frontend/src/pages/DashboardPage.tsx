import { useQuery } from "@tanstack/react-query";
import { casesApi } from "@/api/cases";
import { Briefcase, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function DashboardPage() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["case-stats"],
    queryFn: casesApi.getStats,
  });

  if (isLoading) {
    return <div className="flex justify-center py-20 text-muted-foreground animate-pulse">Loading dashboard statistics...</div>;
  }

  if (error) {
    return <div className="text-destructive py-20 text-center">Failed to load statistics. Please try again.</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">Platform activity and forensic case statistics.</p>
        </div>
        <Button asChild>
          <Link to="/cases/new">Create Case</Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="bg-primary/20 p-3 rounded-lg text-primary">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Cases</p>
              <p className="text-3xl font-bold text-card-foreground">{stats?.total || 0}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="bg-blue-500/20 p-3 rounded-lg text-blue-500">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Open Cases</p>
              <p className="text-3xl font-bold text-card-foreground">{stats?.open || 0}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500/20 p-3 rounded-lg text-emerald-500">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Completed</p>
              <p className="text-3xl font-bold text-card-foreground">{stats?.closed || 0}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-destructive/30 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="bg-destructive/20 p-3 rounded-lg text-destructive">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Critical Priority</p>
              <p className="text-3xl font-bold text-card-foreground">{stats?.critical || 0}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-border pt-8">
        <h2 className="text-xl font-semibold mb-4">Quick Links</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Link to="/cases?status=Open" className="group rounded-lg border border-border bg-card p-5 hover:border-primary transition-colors">
            <h3 className="font-medium text-card-foreground group-hover:text-primary transition-colors">View Open Cases</h3>
            <p className="mt-1 text-sm text-muted-foreground">Investigate cases currently in progress.</p>
          </Link>
          <Link to="/cases?priority=Critical" className="group rounded-lg border border-border bg-card p-5 hover:border-destructive transition-colors">
            <h3 className="font-medium text-card-foreground group-hover:text-destructive transition-colors">Critical Cases</h3>
            <p className="mt-1 text-sm text-muted-foreground">Immediate action required.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
