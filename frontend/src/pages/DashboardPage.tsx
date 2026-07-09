import { Activity, LogOut, ShieldCheck, UserCog } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-emerald-700" />
            <div>
              <h1 className="text-xl font-semibold text-slate-950">
                Forensics Platform
              </h1>
              <p className="text-sm text-slate-600">Role: {user?.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user?.role === "Admin" ? (
              <Button asChild variant="outline">
                <Link to="/admin">
                  <UserCog className="h-4 w-4" />
                  Admin
                </Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link to="/health">
                <Activity className="h-4 w-4" />
                Health
              </Link>
            </Button>
            <Button onClick={() => void logout()} variant="outline">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            "Error Level Analysis",
            "Metadata Analysis",
            "Copy-Move Detection",
            "Fusion Scoring",
            "PDF Report Generation",
          ].map((moduleName) => (
            <article
              className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              key={moduleName}
            >
              <h2 className="font-medium text-slate-950">{moduleName}</h2>
              <p className="mt-2 text-sm text-slate-600">
                Module reserved for future implementation.
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
