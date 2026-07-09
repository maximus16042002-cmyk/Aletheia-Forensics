import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";

async function fetchAdminCheck() {
  const response = await apiClient.get<{ status: string }>("/auth/admin-check");
  return response.data;
}

export function AdminPage() {
  const { data, isError } = useQuery({
    queryKey: ["admin-check"],
    queryFn: fetchAdminCheck,
  });

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-4xl">
        <Button asChild variant="outline">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-950">Admin</h1>
          <p className="mt-4 text-slate-700">
            Authorization status: {isError ? "denied" : data?.status ?? "checking"}
          </p>
        </section>
      </div>
    </main>
  );
}
