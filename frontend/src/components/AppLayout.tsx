import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { PageTransition } from "@/components/ui/PageTransition";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  LayoutDashboard, 
  FolderKanban, 
  PlusCircle, 
  History, 
  ShieldCheck, 
  LogOut, 
  Search, 
  Maximize, 
  Minimize, 
  Bell, 
  Activity, 
  Cpu, 
  Terminal,
  ShieldAlert,
  Sparkles
} from "lucide-react";

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timeUtc, setTimeUtc] = useState("");

  // Live UTC Forensic Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeUtc(now.toUTCString().slice(17, 25) + " UTC");
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const isActive = (path: string) => {
    if (path === "/cases") {
      return location.pathname === "/cases" || (location.pathname.startsWith("/cases/") && location.pathname !== "/cases/new");
    }
    return location.pathname === path;
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const isAdmin = user?.role?.toLowerCase() === "admin";

  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "Cases & Vault", path: "/cases", icon: FolderKanban },
    { label: "New Case", path: "/cases/new", icon: PlusCircle },
    { label: "Audit Ledger", path: "/admin/audit-logs", icon: History },
    ...(isAdmin ? [{ label: "Admin Console", path: "/admin", icon: ShieldCheck }] : []),
  ];

  return (
    <div className="bg-[#0b0c0e] text-[#ededef] min-h-screen flex overflow-hidden selection:bg-[#00dbe9]/30 selection:text-[#00dbe9] font-sans relative">
      
      {/* Background Cyber Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-[#00dbe9]/5 rounded-full blur-[140px]" />
        <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] bg-[#7928ca]/5 rounded-full blur-[140px]" />
        <div 
          className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
            backgroundSize: "28px 28px"
          }}
        />
      </div>

      {/* ── Sidebar Navigation Shell ── */}
      <nav 
        id="sidebar" 
        className="hidden md:flex flex-col h-screen py-5 w-64 bg-[#0e1013]/90 backdrop-blur-2xl border-r border-white/5 shadow-2xl z-40 flex-shrink-0 relative"
      >
        {/* Brand Header */}
        <div className="px-5 mb-6 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00dbe9]/20 to-[#7928ca]/20 border border-[#00dbe9]/30 flex items-center justify-center text-[#00dbe9] shadow-[0_0_15px_rgba(0,219,233,0.2)] group-hover:shadow-[0_0_25px_rgba(0,219,233,0.4)] transition-all duration-300">
              <ShieldAlert className="w-5 h-5 text-[#00dbe9] group-hover:scale-110 transition-transform" />
            </div>
            <div className="flex flex-col">
              <span className="font-['Space_Grotesk'] text-[20px] font-bold tracking-tight text-white flex items-center gap-1.5 leading-none">
                Aletheia
                <span className="w-1.5 h-1.5 rounded-full bg-[#00dbe9] animate-pulse"></span>
              </span>
              <span className="font-['JetBrains_Mono'] text-[9px] tracking-widest text-[#00dbe9] font-semibold mt-1 uppercase">
                Forensics v4.2
              </span>
            </div>
          </Link>
        </div>

        {/* Quick Launch Action Button */}
        <div className="px-4 mb-4">
          <button
            onClick={() => navigate("/cases/new")}
            className="w-full relative group overflow-hidden py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#00dbe9]/15 via-[#00f0ff]/20 to-[#7928ca]/20 hover:from-[#00dbe9]/25 hover:to-[#7928ca]/30 border border-[#00dbe9]/30 hover:border-[#00dbe9]/60 text-[#00dbe9] font-['Space_Grotesk'] text-[13px] font-semibold tracking-wide transition-all duration-300 shadow-[0_0_12px_rgba(0,219,233,0.1)] hover:shadow-[0_0_20px_rgba(0,219,233,0.25)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />
            <PlusCircle className="w-4 h-4 text-[#00dbe9] group-hover:rotate-90 transition-transform duration-300" />
            <span>New Investigation</span>
          </button>
        </div>

        {/* Nav Links */}
        <div className="flex-1 flex flex-col gap-1.5 px-3 overflow-y-auto">
          <div className="px-3 py-1 font-['JetBrains_Mono'] text-[9px] font-bold uppercase tracking-widest text-white/30">
            Workstations
          </div>
          {navItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group ${
                  active
                    ? "text-[#00dbe9] font-semibold"
                    : "text-[#a0a3a8] hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-tab"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#00dbe9]/15 to-[#00dbe9]/5 border border-[#00dbe9]/30 shadow-[0_0_12px_rgba(0,219,233,0.15)]"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon
                  className={`w-4 h-4 relative z-10 transition-transform duration-200 group-hover:scale-110 ${
                    active ? "text-[#00dbe9]" : "text-[#7e8288] group-hover:text-white"
                  }`}
                />
                <span className="relative z-10 font-['Inter']">{item.label}</span>
                {active && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-[#00dbe9] shadow-[0_0_6px_#00dbe9] relative z-10" 
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* System Engine Health Card */}
        <div className="px-4 py-3 mx-3 mb-4 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-['JetBrains_Mono'] text-[9px] tracking-wider text-[#a0a3a8] uppercase flex items-center gap-1.5">
              <Cpu className="w-3 h-3 text-[#00dbe9]" />
              Engines Online
            </span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 text-[8px] font-['JetBrains_Mono'] text-center">
            {["EXIF", "ELA", "CLON", "AI", "FUSN"].map((mod) => (
              <span key={mod} className="py-0.5 rounded bg-white/[0.04] text-[#00dbe9]/80 border border-white/5">
                {mod}
              </span>
            ))}
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="px-3 pt-3 border-t border-white/5">
          <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 transition-all">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#00dbe9]/20 to-[#7928ca]/20 border border-[#00dbe9]/30 flex items-center justify-center text-[#00dbe9] font-['JetBrains_Mono'] text-[12px] font-bold shrink-0">
                {user?.email?.slice(0, 2).toUpperCase() ?? "OP"}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[12px] font-semibold text-white truncate font-['Inter']">
                  {user?.email?.split("@")[0] || "Investigator"}
                </span>
                <span className="text-[9px] font-['JetBrains_Mono'] text-[#00dbe9] uppercase tracking-wider truncate">
                  {isAdmin ? "LEAD ADMIN" : "ANALYST"}
                </span>
              </div>
            </div>
            
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* ── Main Content Area ── */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">
        
        {/* Top Header Bar */}
        <header className="flex justify-between items-center w-full px-6 h-16 bg-[#0e1013]/80 backdrop-blur-xl border-b border-white/5 shadow-md shrink-0 z-30">
          
          {/* Global Search Input */}
          <div className="flex-1 max-w-xl">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-[#00dbe9] transition-colors w-4 h-4" />
              <input 
                type="text" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Cases, Evidence SHA-256 Hashes, or Analysts... [⌘K]" 
                className="w-full bg-white/[0.03] border border-white/10 text-white font-['Inter'] text-[13px] rounded-xl py-2 pl-10 pr-12 focus:outline-none focus:border-[#00dbe9]/60 focus:bg-black/50 transition-all placeholder:text-white/30"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-['JetBrains_Mono'] text-white/30 px-1.5 py-0.5 rounded border border-white/10">
                ⌘K
              </span>
            </div>
          </div>
          
          {/* Trailing Clock & Quick Action Controls */}
          <div className="flex items-center gap-3">
            {/* Live UTC Clock */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5 font-['JetBrains_Mono'] text-[11px] text-[#00dbe9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00dbe9] animate-pulse"></span>
              {timeUtc || "00:00:00 UTC"}
            </div>

            <div className="w-px h-5 bg-white/10 mx-1"></div>

            {/* Quick Fullscreen Toggle */}
            <button 
              onClick={toggleFullscreen}
              title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              className="p-2 text-white/50 hover:bg-white/10 hover:text-white rounded-lg transition-colors active:scale-95"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>

            {/* Notifications Bell */}
            <button 
              title="Notifications"
              className="p-2 text-white/50 hover:bg-white/10 hover:text-white rounded-lg transition-colors relative active:scale-95"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#00dbe9] rounded-full shadow-[0_0_6px_#00dbe9]"></span>
            </button>
          </div>
        </header>

        {/* Workspace Outlet */}
        <PageTransition className="flex-1 overflow-hidden relative flex">
          <ErrorBoundary>
            <Outlet context={{ search }} />
          </ErrorBoundary>
        </PageTransition>
        
      </main>
    </div>
  );
}
