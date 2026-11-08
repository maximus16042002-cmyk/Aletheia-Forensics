import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "@/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, CheckCircle2, XCircle, Loader2, FileSignature } from "lucide-react";
import { Button } from "@/components/ui/button";

async function fetchAdminCheck() {
  const response = await apiClient.get<{ status: string }>("/auth/admin-check");
  return response.data;
}

export function AdminPage() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ["admin-check"],
    queryFn: fetchAdminCheck,
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col font-sans scrollbar-hide"
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">System Administration</h1>
          <p className="text-white/60">
            Platform control and authorization status.
          </p>
        </div>
        
        <Link to="/dashboard">
          <Button variant="outline" className="gap-2 bg-black/40 border-white/10 hover:bg-white/10 text-white">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
        </Link>
      </div>

      {/* Main Content */}
      <Card className="glass-panel border-white/5 flex-1 shadow-2xl overflow-hidden rounded-2xl">
        <CardContent className="p-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-6 mb-10 pb-6 border-b border-white/10">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shadow-[0_0_30px_rgba(var(--primary),0.2)]">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white">Authorization Check</h2>
                <p className="text-sm font-semibold text-white/50 uppercase tracking-widest mt-2">Status Verification</p>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col gap-6 backdrop-blur-sm">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-white/60">Server Response</span>
                {isLoading ? (
                  <Badge variant="outline" className="gap-2 bg-white/5 border-white/20 text-white/70 py-1.5">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking...
                  </Badge>
                ) : isError ? (
                  <Badge variant="outline" className="gap-2 bg-red-500/10 border-red-500/20 text-red-400 py-1.5">
                    <XCircle className="w-4 h-4" />
                    Denied
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-2 bg-emerald-500/10 border-emerald-500/20 text-emerald-400 py-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {data?.status ?? "Verified"}
                  </Badge>
                )}
              </div>
              
              <div className="flex justify-between items-center border-t border-white/10 pt-6">
                <span className="text-sm font-medium text-white/60">Access Level</span>
                <span className="text-sm font-bold text-white bg-white/10 px-3 py-1 rounded-md">Level 4 (Admin)</span>
              </div>
            </div>

            <div className="mt-12">
              <h2 className="text-xl font-bold text-on-surface mb-6">System Tools</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link to="/admin/audit-logs" className="block">
                  <div className="bg-surface-container border border-white/5 hover:border-primary/50 rounded-xl p-6 transition-all duration-300 group flex flex-col gap-3 h-full hover-lift">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-2 shadow-inner">
                      <FileSignature className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">System Audit Logs</h3>
                      <p className="text-[13px] font-body-sm text-on-surface-variant mt-2 leading-relaxed">View global immutable audit trail of all platform actions.</p>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
