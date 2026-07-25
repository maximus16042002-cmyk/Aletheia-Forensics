import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { Loader2 } from "lucide-react";

const LoadingFallback = () => (
  <div className="flex h-screen w-full flex-col items-center justify-center bg-[#0a0a0a] gap-4">
    <Loader2 className="h-8 w-8 animate-spin text-[#00dbe9]" />
    <p className="text-on-surface-variant font-mono-data text-sm tracking-widest uppercase animate-pulse">Initializing Subsystems</p>
  </div>
);

const withSuspense = (Component: React.ComponentType) => (
  <Suspense fallback={<LoadingFallback />}>
    <Component />
  </Suspense>
);

const AdminPage = lazy(() => import("@/pages/AdminPage").then(m => ({ default: m.AdminPage })));
const DashboardPage = lazy(() => import("@/pages/DashboardPage").then(m => ({ default: m.DashboardPage })));
const LoginPage = lazy(() => import("@/pages/LoginPage").then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("@/pages/RegisterPage").then(m => ({ default: m.RegisterPage })));
const LandingPage = lazy(() => import("@/pages/LandingPage").then(m => ({ default: m.LandingPage })));
const CasesListPage = lazy(() => import("@/pages/CasesListPage").then(m => ({ default: m.CasesListPage })));
const CaseFormPage = lazy(() => import("@/pages/CaseFormPage").then(m => ({ default: m.CaseFormPage })));
const CaseDetailsPage = lazy(() => import("@/pages/CaseDetailsPage").then(m => ({ default: m.CaseDetailsPage })));
const AuditLogsPage = lazy(() => import("@/pages/AuditLogsPage").then(m => ({ default: m.AuditLogsPage })));

export const router = createBrowserRouter([
  {
    path: "/",
    element: withSuspense(LandingPage),
  },
  {
    path: "/login",
    element: withSuspense(LoginPage),
  },
  {
    path: "/register",
    element: withSuspense(RegisterPage),
  },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "/dashboard",
        element: withSuspense(DashboardPage),
      },
      {
        path: "/cases",
        element: withSuspense(CasesListPage),
      },
      {
        path: "/cases/new",
        element: withSuspense(CaseFormPage),
      },
      {
        path: "/cases/:id/edit",
        element: withSuspense(CaseFormPage),
      },
      {
        path: "/admin",
        element: (
          <ProtectedRoute roles={["Admin"]}>
            {withSuspense(AdminPage)}
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/audit-logs",
        element: (
          <ProtectedRoute roles={["Admin"]}>
            {withSuspense(AuditLogsPage)}
          </ProtectedRoute>
        ),
      },
    ]
  },
  {
    path: "/cases/:id",
    element: (
      <ProtectedRoute>
        {withSuspense(CaseDetailsPage)}
      </ProtectedRoute>
    ),
  }
]);
