import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { Activity, Server, Shield, Globe, Clock, User, ArrowLeft, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { auditLogsApi, AuditLog } from "../api/audit_logs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export function AuditLogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const size = 50;

  useEffect(() => {
    async function loadLogs() {
      try {
        setLoading(true);
        const data = await auditLogsApi.list({ page, size });
        setLogs(data.items);
        setTotalItems(data.total);
        setTotalPages(Math.ceil(data.total / data.size));
        setError(null);
      } catch (err) {
        console.error("Failed to load audit logs:", err);
        setError("Failed to load audit logs. Make sure you have admin privileges.");
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, [page]);

  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET": return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      case "POST": return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
      case "PUT": return "text-amber-400 bg-amber-400/10 border-amber-400/20";
      case "DELETE": return "text-red-400 bg-red-400/10 border-red-400/20";
      default: return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return "text-emerald-400 border-emerald-400/20";
    if (status >= 400 && status < 500) return "text-amber-400 border-amber-400/20";
    if (status >= 500) return "text-red-400 border-red-400/20";
    return "text-gray-400 border-gray-400/20";
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6 font-sans scrollbar-hide"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/[0.02] border border-white/5 rounded-2xl p-5 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#00dbe9]/10 border border-[#00dbe9]/30 flex items-center justify-center text-[#00dbe9] shadow-[0_0_15px_rgba(0,219,233,0.2)]">
            <Activity className="w-5 h-5 text-[#00dbe9]" />
          </div>
          <div>
            <h1 className="font-['Space_Grotesk'] text-xl font-bold tracking-tight text-white flex items-center gap-2">
              System Audit Ledger
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            </h1>
            <p className="font-['Inter'] text-xs text-white/50 mt-0.5">Immutable forensic record of all API transactions and operator requests.</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[11px] font-['JetBrains_Mono'] text-[#00dbe9] bg-[#00dbe9]/10 border border-[#00dbe9]/20 px-2.5 py-1 rounded-lg">
            {totalItems} Logged Records
          </span>
        </div>
      </div>

      <div className="w-full flex-1 flex flex-col">
        {error ? (
          <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-center font-semibold">
            {error}
          </div>
        ) : (
          <Card className="glass-panel overflow-hidden shadow-2xl rounded-xl border-white/5">
            <div className="p-4 border-b border-white/5 bg-black/20 flex items-center justify-between">
              <div className="text-[13px] text-on-surface-variant font-medium">
                Showing {logs.length} of {totalItems} events
              </div>
              <div className="flex items-center gap-3">
                <Button 
                  variant="outline"
                  size="icon"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                  className="h-8 w-8 bg-surface-container border-white/5 hover:bg-white/5 text-on-surface"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-[13px] font-medium text-on-surface">Page {page} of {totalPages || 1}</span>
                <Button 
                  variant="outline"
                  size="icon"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                  className="h-8 w-8 bg-surface-container border-white/5 hover:bg-white/5 text-on-surface"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-black/20 border-b border-white/5 font-label-caps text-[10px] text-on-surface-variant uppercase tracking-wider">
                    <th className="px-6 py-4">Timestamp</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Method & Endpoint</th>
                    <th className="px-6 py-4">Action Context</th>
                    <th className="px-6 py-4">User ID</th>
                    <th className="px-6 py-4">IP Address</th>
                  </tr>
                </thead>
                <tbody className="text-[13px] divide-y divide-white/5">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center">
                        <div className="flex justify-center">
                           <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center justify-center text-on-surface-variant w-full max-w-sm mx-auto opacity-70">
                          <div className="p-4 rounded-full bg-surface-container mb-4">
                            <Activity className="w-8 h-8 text-outline" />
                          </div>
                          <h4 className="font-title-md font-medium text-on-surface mb-1">No Activity Found</h4>
                          <p className="font-body-sm text-[13px] text-on-surface-variant text-balance">
                            System audit logs are currently empty. Routine monitoring will automatically capture events as they occur.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-white/70">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-primary/70" />
                            {format(new Date(log.timestamp), "yyyy-MM-dd HH:mm:ss")}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`font-mono text-[10px] font-bold px-2 py-1 rounded border bg-transparent ${getStatusColor(log.status)}`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <span className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold tracking-wider border ${getMethodColor(log.http_method)}`}>
                              {log.http_method}
                            </span>
                            <span className="text-white/80 font-mono text-[11px] truncate max-w-[200px]" title={log.endpoint}>
                              {log.endpoint}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-white/80 text-sm font-medium">
                            <Server className="w-4 h-4 text-white/40" />
                            {log.action}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-white/60">
                            {log.user_id ? (
                              <>
                                <User className="w-4 h-4 text-blue-400" />
                                <span className="font-mono text-[11px]">{log.user_id}</span>
                              </>
                            ) : (
                              <>
                                <Shield className="w-4 h-4 text-white/40" />
                                <span className="text-xs italic">System / Anonymous</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-white/60">
                          <div className="flex items-center gap-2">
                            <Globe className="w-3.5 h-3.5 opacity-50" />
                            <span className="font-mono text-[11px]">{log.ip_address || "N/A"}</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </motion.div>
  );
}
