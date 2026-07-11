import { Activity, LogOut, ShieldCheck, UserCog, Briefcase } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";

export function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const location = useLocation();

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="bg-primary/20 p-2 rounded-lg">
                <ShieldCheck className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-card-foreground">
                  Forensics Platform
                </h1>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                  {user?.role}
                </p>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-2 ml-6">
              <Button asChild variant={isActive("/dashboard") ? "secondary" : "ghost"} size="sm">
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <Button asChild variant={isActive("/cases") ? "secondary" : "ghost"} size="sm">
                <Link to="/cases">
                  <Briefcase className="h-4 w-4 mr-2" />
                  Cases
                </Link>
              </Button>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user?.role === "Admin" ? (
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin">
                  <UserCog className="h-4 w-4 mr-2" />
                  Admin
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="sm">
              <Link to="/health">
                <Activity className="h-4 w-4 mr-2" />
                Health
              </Link>
            </Button>
            <Button onClick={() => void logout()} variant="outline" size="sm" className="ml-2 border-border hover:bg-destructive/10 hover:text-destructive">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
