import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { Button } from "@/components/ui/button";
import { Case, CaseStatus, CasePriority } from "@/types";
import { Search, Briefcase, Plus, AlertCircle } from "lucide-react";

const PriorityBadge = ({ priority }: { priority: CasePriority }) => {
  const styles = {
    Low: "bg-slate-500/20 text-slate-400 border-slate-500/30",
    Medium: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    High: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    Critical: "bg-destructive/20 text-destructive border-destructive/30",
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[priority]}`}>
      {priority}
    </span>
  );
};

const StatusBadge = ({ status }: { status: CaseStatus }) => {
  const styles = {
    "Open": "bg-blue-500/20 text-blue-400 border-blue-500/30",
    "In Progress": "bg-purple-500/20 text-purple-400 border-purple-500/30",
    "On Hold": "bg-orange-500/20 text-orange-400 border-orange-500/30",
    "Completed": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    "Archived": "bg-slate-500/20 text-slate-400 border-slate-500/30",
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}>
      {status}
    </span>
  );
};

export function CasesListPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  
  const { data: cases, isLoading, error } = useQuery({
    queryKey: ["cases", search, statusFilter, priorityFilter],
    queryFn: () => casesApi.list({ 
      search: search || undefined, 
      status: statusFilter || undefined, 
      priority: priorityFilter || undefined 
    }),
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cases</h1>
          <p className="text-muted-foreground mt-1">Manage and monitor forensic investigations.</p>
        </div>
        <Button asChild>
          <Link to="/cases/new">
            <Plus className="w-4 h-4 mr-2" />
            New Case
          </Link>
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 bg-card p-4 rounded-lg border border-border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by case number or title..."
            className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <select 
            className="bg-background border border-border rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
          <select 
            className="bg-background border border-border rounded-md text-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground animate-pulse">Loading cases...</div>
        ) : error ? (
          <div className="p-8 text-center text-destructive flex flex-col items-center">
            <AlertCircle className="w-8 h-8 mb-2" />
            Failed to load cases.
          </div>
        ) : cases && cases.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-secondary/30 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold">Case Number</th>
                  <th className="px-6 py-4 font-semibold">Title</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Priority</th>
                  <th className="px-6 py-4 font-semibold">Created Date</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cases.map((c: Case) => (
                  <tr key={c.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-muted-foreground">{c.case_number}</td>
                    <td className="px-6 py-4 font-medium">{c.title}</td>
                    <td className="px-6 py-4"><StatusBadge status={c.status} /></td>
                    <td className="px-6 py-4"><PriorityBadge priority={c.priority} /></td>
                    <td className="px-6 py-4 text-muted-foreground">{format(new Date(c.created_at), 'MMM dd, yyyy')}</td>
                    <td className="px-6 py-4 text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link to={`/cases/${c.id}`}>View Details</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-16 text-center flex flex-col items-center">
            <Briefcase className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-medium text-card-foreground">No cases found</h3>
            <p className="text-muted-foreground mt-1 mb-4">Try adjusting your search or filters.</p>
            <Button onClick={() => { setSearch(''); setStatusFilter(''); setPriorityFilter(''); }} variant="outline">
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
