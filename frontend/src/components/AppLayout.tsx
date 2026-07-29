import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { PageTransition } from "@/components/ui/PageTransition";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useState } from "react";

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const isActive = (path: string) =>
    path === "/cases"
      ? location.pathname === "/cases" || location.pathname.startsWith("/cases/")
      : location.pathname.startsWith(path);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const role = user?.role ?? "Forensic Analyst";

  return (
    <div className="bg-[#131313] text-[#e5e2e1] min-h-screen flex overflow-hidden selection:bg-[#00dbe9]/30 selection:text-[#00dbe9] font-sans">
      
      {/* ── Sidebar Navigation Shell ── */}
      <nav id="sidebar" className="hidden md:flex flex-col h-full py-6 left-0 w-64 bg-[#0e0e0e]/90 backdrop-blur-2xl border-r border-[#3b494b]/20 shadow-2xl z-40 transition-all duration-300 flex-shrink-0">
        
        {/* Brand */}
        <div className="px-4 mb-8 flex items-center justify-between">
          <span className="font-['Geist'] text-[32px] tracking-tighter text-[#00dbe9] leading-none font-bold">Aletheia</span>
          <button className="text-[#b9cacb] hover:text-[#7df4ff] transition-colors">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>menu_open</span>
          </button>
        </div>
        
        {/* Nav Links */}
        <div className="flex-1 flex flex-col gap-1 px-4">
          <Link 
            to="/cases" 
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ease-in-out ${
              isActive("/cases") 
                ? "text-[#00dbe9] border-r-2 border-[#00dbe9] bg-[#dbfcff]/5" 
                : "text-[#b9cacb] hover:text-[#e5e2e1] hover:bg-[#353534]/30"
            }`}
          >
            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: isActive("/cases") ? "'FILL' 1" : "'FILL' 0" }}>folder_open</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold tracking-[0.1em] uppercase">Evidence</span>
          </Link>
          
          <button disabled className="flex items-center gap-3 px-3 py-2 rounded-lg text-[#b9cacb] opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined text-lg">biotech</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold tracking-[0.1em] uppercase">Analysis</span>
          </button>
          
          <Link 
            to="/admin/audit-logs" 
            className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 ease-in-out ${
              isActive("/admin/audit-logs") 
                ? "text-[#00dbe9] border-r-2 border-[#00dbe9] bg-[#dbfcff]/5" 
                : "text-[#b9cacb] hover:text-[#e5e2e1] hover:bg-[#353534]/30"
            }`}
          >
            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: isActive("/admin/audit-logs") ? "'FILL' 1" : "'FILL' 0" }}>history</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold tracking-[0.1em] uppercase">Timeline</span>
          </Link>
          
          <button disabled className="flex items-center gap-3 px-3 py-2 rounded-lg text-[#b9cacb] opacity-50 cursor-not-allowed">
            <span className="material-symbols-outlined text-lg">description</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold tracking-[0.1em] uppercase">Report</span>
          </button>
        </div>
        
        {/* User Profile Footer */}
        <div className="px-4 mt-auto pt-6 border-t border-[#3b494b]/20">
          <div className="flex items-center gap-3 mb-4 cursor-pointer" onClick={handleLogout} title="Click to Logout">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00dbe9]/20 to-[#00dbe9]/5 border border-[#00dbe9]/20 flex items-center justify-center text-[#00dbe9] font-['Space_Mono'] text-[12px]">
              {user?.email?.slice(0, 2).toUpperCase() ?? "??"}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-['Geist'] text-[14px] font-semibold text-[#e5e2e1] truncate">{user?.email || "Investigator"}</span>
              <span className="font-['Space_Mono'] text-[12px] text-[#b9cacb] truncate">{role}</span>
            </div>
          </div>
          
          <button 
            onClick={() => navigate("/cases/new")}
            className="w-full py-2 bg-gradient-to-r from-[#00dbe9] to-[#00f0ff] text-[#002022] font-['Geist'] text-[18px] font-semibold rounded-lg hover:opacity-90 transition-opacity flex justify-center items-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">add</span> New Analysis
          </button>
        </div>
      </nav>

      {/* ── Main Content Area ── */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* TopAppBar */}
        <header className="flex justify-between items-center w-full px-6 h-16 bg-[#131313]/80 backdrop-blur-xl border-b border-[#3b494b]/30 shadow-md shrink-0 z-30">
          
          {/* Global Spotlight Search */}
          <div className="flex-1 max-w-2xl mx-4">
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#b9cacb] group-focus-within:text-[#00dbe9] transition-colors text-lg">search</span>
              <input 
                type="text" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Cases, Evidence Hashes, or Analysts... [⌘K]" 
                className="w-full bg-[#201f1f]/50 border border-[#3b494b]/30 text-[#e5e2e1] font-['Geist'] text-[14px] rounded-lg py-1.5 pl-10 pr-4 focus:outline-none focus:border-[#00dbe9] focus:bg-[#201f1f] transition-all placeholder:text-[#b9cacb]/50"
              />
              <div className="absolute inset-0 rounded-lg pointer-events-none border border-transparent group-focus-within:border-[#00dbe9]/50 group-focus-within:shadow-[0_0_8px_rgba(0,219,233,0.2)] transition-all"></div>
            </div>
          </div>
          
          {/* Trailing Actions */}
          <div className="flex items-center gap-2">
            <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#e5e2e1] rounded-md transition-colors active:scale-95 duration-100 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">zoom_in</span>
            </button>
            <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#e5e2e1] rounded-md transition-colors active:scale-95 duration-100 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">pan_tool</span>
            </button>
            <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#e5e2e1] rounded-md transition-colors active:scale-95 duration-100 flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">zoom_out_map</span>
            </button>
            <div className="w-px h-5 bg-[#3b494b]/30 mx-1"></div>
            <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#e5e2e1] rounded-md transition-colors active:scale-95 duration-100 flex items-center justify-center relative">
              <span className="material-symbols-outlined text-lg">notifications</span>
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-[#00f0ff] rounded-full shadow-[0_0_4px_#00f0ff]"></span>
            </button>
          </div>
        </header>

        {/* Workspace Grid */}
        <PageTransition className="flex-1 overflow-hidden relative z-10 flex">
          <ErrorBoundary>
            <Outlet context={{ search }} />
          </ErrorBoundary>
        </PageTransition>
        
      </main>
    </div>
  );
}
