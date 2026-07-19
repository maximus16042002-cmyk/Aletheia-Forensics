import { createBrowserRouter } from "react-router-dom";

import { AdminPage } from "@/pages/AdminPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { LandingPage } from "@/pages/LandingPage";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { CasesListPage } from "@/pages/CasesListPage";
import { CaseFormPage } from "@/pages/CaseFormPage";
import { CaseDetailsPage } from "@/pages/CaseDetailsPage";
import { AuditLogsPage } from "@/pages/AuditLogsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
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
        element: <DashboardPage />,
      },
      {
        path: "/cases",
        element: <CasesListPage />,
      },
      {
        path: "/cases/new",
        element: <CaseFormPage />,
      },
      {
        path: "/cases/:id/edit",
        element: <CaseFormPage />,
      },
      {
        path: "/admin",
        element: (
          <ProtectedRoute roles={["Admin"]}>
            <AdminPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/audit-logs",
        element: (
          <ProtectedRoute roles={["Admin"]}>
            <AuditLogsPage />
          </ProtectedRoute>
        ),
      },
    ]
  },
  {
    path: "/cases/:id",
    element: (
      <ProtectedRoute>
        <CaseDetailsPage />
      </ProtectedRoute>
    ),
  }
]);
