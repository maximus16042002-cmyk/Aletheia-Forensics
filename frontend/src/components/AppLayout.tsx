import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  Briefcase, 
  FileBarChart, 
  Wrench, 
  Camera, 
  Layers, 
  Upload, 
  UploadCloud, 
  LogOut, 
  Fingerprint 
} from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/cases",     icon: Briefcase,       label: "Cases" },
  { to: "/reports",   icon: FileBarChart,    label: "Reports", disabled: true },
  { to: "/tools",     icon: Wrench,          label: "Tools",   disabled: true },
];

const ANALYSIS_ITEMS = [
  { icon: Camera, label: "EXIF",    disabled: true },
  { icon: Layers, label: "ELA",     disabled: true },
  { icon: Upload, label: "Exports", disabled: true },
];

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === "/cases"
      ? location.pathname === "/cases" || location.pathname.startsWith("/cases/")
      : location.pathname.startsWith(path);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const initials = user?.email?.slice(0, 2).toUpperCase() ?? "??";
  const role = user?.role ?? "Analyst";

  return (
    <div className="flex h-screen overflow-hidden bg-black text-white selection:bg-primary/30 selection:text-primary">
      {/* ── Side Navigation (Desktop) ── */}
      <motion.aside 
        initial={{ x: -300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="hidden md:flex fixed left-0 top-0 h-full flex-col z-40 bg-black/60 backdrop-blur-2xl w-64 border-r border-white/10 transition-all"
      >
        {/* Brand */}
        <div className="p-6 pb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20 shadow-[0_0_15px_rgba(166,200,255,0.1)]">
              <Fingerprint className="text-primary w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-primary tracking-tight">Aletheia</h1>
              <p className="text-xs text-white/50 font-medium tracking-wide">Forensic Suite</p>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <div className="px-4 flex flex-col gap-1 flex-1 overflow-y-auto scrollbar-hide">
          {NAV_ITEMS.map(({ to, icon: Icon, label, disabled }) =>
            disabled ? (
              <span
                key={label}
                className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-white/30 cursor-not-allowed select-none text-sm font-medium"
              >
                <Icon className="w-5 h-5" />
                {label}
              </span>
            ) : (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive(to)
                    ? "bg-primary/10 text-primary"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            )
          )}

          {/* Analysis section */}
          <div className="mt-6 mb-2 px-4">
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Analysis</p>
          </div>
          {ANALYSIS_ITEMS.map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-white/30 cursor-not-allowed select-none text-sm font-medium"
            >
              <Icon className="w-5 h-5" />
              {label}
            </span>
          ))}
        </div>

        {/* Bottom: upload button + user */}
        <div className="px-4 mt-auto pt-6 pb-6">
          <Button
            onClick={() => navigate("/cases")}
            className="w-full bg-primary text-black hover:bg-primary/90 gap-2 font-semibold shadow-[0_0_15px_rgba(166,200,255,0.2)]"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Evidence
          </Button>

          {/* User chip */}
          <div className="mt-4 flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-white/10 group">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/30 transition-colors">
              <span className="text-xs font-bold text-primary">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.email ?? "analyst"}</p>
              <p className="text-xs text-white/50 truncate capitalize">{role}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="text-white/40 hover:text-red-400 hover:bg-red-400/10 h-8 w-8"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </motion.aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col h-screen md:ml-64 relative bg-black/50">
        {/* Mobile top bar */}
        <nav className="md:hidden fixed top-0 left-0 w-full z-50 flex justify-between items-center px-6 h-16 bg-black/80 backdrop-blur-xl border-b border-white/10">
          <span className="text-lg font-black text-primary tracking-tight">Aletheia</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-white/60 hover:text-red-400"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </nav>

        <main className="flex-1 overflow-y-auto pt-6 pb-16 md:pt-10 md:pb-16 px-6 max-w-[1600px] mx-auto w-full relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
