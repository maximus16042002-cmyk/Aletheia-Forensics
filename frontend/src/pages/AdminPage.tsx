import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "@/api/client";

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
    <div className="flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface mb-1">System Administration</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Platform control and authorization status.
          </p>
        </div>
        
        <Link 
          to="/dashboard"
          className="px-4 py-2 bg-surface-container-high hover:bg-white/5 text-on-surface font-technical-sm text-technical-sm rounded-lg transition-colors border border-white/10 flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Dashboard
        </Link>
      </div>

      {/* Main Content */}
      <div className="bg-surface-container border border-white/10 rounded-xl p-6 flex-1">
        <div className="max-w-2xl">
          <div className="flex items-center gap-4 mb-8 pb-4 border-b border-white/10">
            <div className="w-12 h-12 rounded-lg bg-primary-container/20 text-primary border border-primary/30 flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]">admin_panel_settings</span>
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Authorization Check</h2>
              <p className="font-technical-sm text-technical-sm text-on-surface-variant uppercase tracking-wider mt-1">Status Verification</p>
            </div>
          </div>

          <div className="bg-surface-container-low border border-white/5 rounded-lg p-6 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <span className="font-technical-sm text-technical-sm text-on-surface-variant">Server Response</span>
              {isLoading ? (
                <span className="flex items-center gap-2 font-technical-sm text-technical-sm text-on-surface-variant">
                  <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
                  Checking...
                </span>
              ) : isError ? (
                <span className="flex items-center gap-2 font-technical-sm text-technical-sm text-error bg-error/10 px-3 py-1 rounded-full border border-error/20">
                  <span className="material-symbols-outlined text-[16px]">cancel</span>
                  Denied
                </span>
              ) : (
                <span className="flex items-center gap-2 font-technical-sm text-technical-sm text-[#10b981] bg-[#10b981]/10 px-3 py-1 rounded-full border border-[#10b981]/20">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  {data?.status ?? "Verified"}
                </span>
              )}
            </div>
            
            <div className="flex justify-between items-center border-t border-white/5 pt-4">
              <span className="font-technical-sm text-technical-sm text-on-surface-variant">Access Level</span>
              <span className="font-technical-sm text-technical-sm text-on-surface">Level 4 (Admin)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
