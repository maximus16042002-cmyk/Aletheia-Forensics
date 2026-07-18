import { createBrowserRouter } from "react-router-dom";

import { AdminPage } from "@/pages/AdminPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { HealthPage } from "@/pages/HealthPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { LandingPage } from "@/pages/LandingPage";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { CasesListPage } from "@/pages/CasesListPage";
import { CaseFormPage } from "@/pages/CaseFormPage";
import { CaseDetailsPage } from "@/pages/CaseDetailsPage";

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
        path: "/health",
        element: <HealthPage />,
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
