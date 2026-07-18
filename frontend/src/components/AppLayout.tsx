import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

const NAV_ITEMS = [
  { to: "/dashboard", icon: "dashboard", label: "Dashboard" },
  { to: "/cases",     icon: "work",      label: "Cases" },
  { to: "/reports",   icon: "assessment", label: "Reports", disabled: true },
  { to: "/tools",     icon: "build",      label: "Tools",   disabled: true },
];

const ANALYSIS_ITEMS = [
  { icon: "monochrome_photos", label: "EXIF",    disabled: true },
  { icon: "layers",            label: "ELA",     disabled: true },
  { icon: "ios_share",         label: "Exports", disabled: true },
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
    <div className="flex h-screen overflow-hidden font-body-md text-body-md bg-background text-on-background selection:bg-primary-container/30 selection:text-primary">

      {/* ── Side Navigation (Desktop) ── */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full flex-col z-40 bg-surface-dim/80 backdrop-blur-lg w-64 border-r border-white/5 transition-all duration-200 ease-out">

        {/* Brand */}
        <div className="px-lg pt-lg pb-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center border border-primary/20">
              <span className="material-symbols-outlined text-primary">analytics</span>
            </div>
            <div>
              <h1 className="font-headline-md text-headline-md text-primary tracking-tight">Aletheia</h1>
              <p className="font-technical-sm text-technical-sm text-on-surface-variant">Forensic Suite</p>
            </div>
          </div>
        </div>

        {/* Nav links */}
        <div className="px-md flex flex-col gap-1 flex-1 overflow-y-auto scrollbar-hide">
          {NAV_ITEMS.map(({ to, icon, label, disabled }) =>
            disabled ? (
              <span
                key={label}
                className="flex items-center gap-3 rounded-lg px-md py-sm text-on-surface-variant/40 cursor-not-allowed select-none font-technical-sm text-technical-sm"
              >
                <span className="material-symbols-outlined text-[20px]">{icon}</span>
                {label}
              </span>
            ) : (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-lg px-md py-sm font-technical-sm text-technical-sm transition-all duration-200 ${
                  isActive(to)
                    ? "bg-primary-container/20 text-primary border-r-4 border-primary"
                    : "text-on-surface-variant hover:bg-white/5 hover:text-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={isActive(to) ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {icon}
                </span>
                {label}
              </Link>
            )
          )}

          {/* Analysis section */}
          <div className="mt-4 mb-2 px-md">
            <p className="font-label-xs text-label-xs text-outline uppercase tracking-wider">Analysis</p>
          </div>
          {ANALYSIS_ITEMS.map(({ icon, label }) => (
            <span
              key={label}
              className="flex items-center gap-3 rounded-lg px-md py-sm text-on-surface-variant/40 cursor-not-allowed select-none font-technical-sm text-technical-sm"
            >
              <span className="material-symbols-outlined text-[20px]">{icon}</span>
              {label}
            </span>
          ))}
        </div>

        {/* Bottom: upload button + user */}
        <div className="px-md mt-auto pt-lg pb-lg">
          <button
            onClick={() => navigate("/cases")}
            className="w-full flex items-center justify-center gap-2 bg-primary-container text-on-primary-container px-md py-3 rounded-lg font-technical-sm text-technical-sm hover:bg-primary hover:text-on-primary transition-all duration-200 active:scale-95 glow-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Upload Evidence
          </button>

          {/* User chip */}
          <div className="mt-4 flex items-center gap-3 px-2 py-3 rounded-lg hover:bg-white/5 transition-colors cursor-pointer border border-transparent hover:border-white/5">
            <div className="w-8 h-8 rounded-full bg-primary-container/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
              <span className="font-label-xs text-label-xs text-primary">{initials}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-technical-sm text-technical-sm text-on-surface truncate">{user?.email ?? "analyst"}</p>
              <p className="font-label-xs text-label-xs text-on-surface-variant truncate capitalize">{role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-on-surface-variant hover:text-error transition-colors"
              title="Logout"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col h-screen md:ml-64">
        {/* Mobile top bar */}
        <nav className="md:hidden fixed top-0 left-0 w-full z-50 flex justify-between items-center px-lg h-16 bg-surface/70 backdrop-blur-xl border-b border-white/10">
          <span className="font-headline-md text-headline-md font-black text-primary tracking-tight">Aletheia</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="p-2 text-on-surface-variant hover:text-error transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
            </button>
          </div>
        </nav>

        <main className="flex-1 overflow-y-auto pt-6 pb-16 md:pt-10 md:pb-16 px-md md:px-lg max-w-[1600px] mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
