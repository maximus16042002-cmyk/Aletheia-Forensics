import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

import { apiClient } from "@/api/client";
import { Button } from "@/components/ui/button";

type ReadinessResponse = {
  status: string;
  database: string;
};

async function fetchReadiness() {
  const response = await apiClient.get<ReadinessResponse>("/health/ready");
  return response.data;
}

export function HealthPage() {
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["readiness"],
    queryFn: fetchReadiness,
  });

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
          <Button onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-950">
            Service Health
          </h1>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {["status", "database"].map((key) => (
              <div className="rounded-md border border-slate-200 p-4" key={key}>
                <p className="text-sm uppercase tracking-wide text-slate-500">
                  {key}
                </p>
                <p className="mt-2 text-lg font-medium text-slate-950">
                  {isError
                    ? "unavailable"
                    : data?.[key as keyof ReadinessResponse] ?? "checking"}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
