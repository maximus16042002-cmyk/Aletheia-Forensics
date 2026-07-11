import { createBrowserRouter, Navigate } from "react-router-dom";

import { AdminPage } from "@/pages/AdminPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { HealthPage } from "@/pages/HealthPage";
import { LoginPage } from "@/pages/LoginPage";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { CasesListPage } from "@/pages/CasesListPage";
import { CaseFormPage } from "@/pages/CaseFormPage";
import { CaseDetailsPage } from "@/pages/CaseDetailsPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <DashboardPage />,
      },
      {
        path: "health",
        element: <HealthPage />,
      },
      {
        path: "cases",
        element: <CasesListPage />,
      },
      {
        path: "cases/new",
        element: <CaseFormPage />,
      },
      {
        path: "cases/:id",
        element: <CaseDetailsPage />,
      },
      {
        path: "cases/:id/edit",
        element: <CaseFormPage />,
      },
      {
        path: "admin",
        element: (
          <ProtectedRoute roles={["Admin"]}>
            <AdminPage />
          </ProtectedRoute>
        ),
      },
    ]
  }
]);
