import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { casesApi } from "@/api/cases";

const caseSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(255),
  description: z.string().min(10, "Description must be at least 10 characters"),
  status: z.enum(["Open", "In Progress", "On Hold", "Completed", "Archived"]),
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  assigned_to: z.string().optional().nullable(),
});

type CaseFormValues = z.infer<typeof caseSchema>;

const statusOptions = ["Open", "In Progress", "On Hold", "Completed", "Archived"];
const priorityOptions = ["Low", "Medium", "High", "Critical"];

export function CaseFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: existingCase, isLoading: isFetching } = useQuery({
    queryKey: ["case", id],
    queryFn: () => casesApi.get(id!),
    enabled: isEditing,
  });

  const form = useForm<CaseFormValues>({
    resolver: zodResolver(caseSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "Open",
      priority: "Medium",
      assigned_to: "",
    },
  });

  useEffect(() => {
    if (existingCase) {
      form.reset({
        title:       existingCase.title,
        description: existingCase.description,
        status:      existingCase.status,
        priority:    existingCase.priority,
        assigned_to: existingCase.assigned_to || "",
      });
    }
  }, [existingCase, form]);

  const mutation = useMutation({
    mutationFn: (data: CaseFormValues) => {
      const payload = { ...data, assigned_to: data.assigned_to || null };
      return isEditing ? casesApi.update(id!, payload) : casesApi.create(payload);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      queryClient.invalidateQueries({ queryKey: ["case", data.id] });
      queryClient.invalidateQueries({ queryKey: ["case-stats"] });
      navigate(`/cases/${data.id}`);
    },
  });

  if (isEditing && isFetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-md mb-xl">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-lg bg-surface-container border border-white/5 flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:border-white/10 transition-colors"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <div>
          <h1 className="font-display-lg text-display-lg text-on-surface tracking-tight">
            {isEditing ? "Edit Case" : "New Investigation"}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {isEditing
              ? `Updating case ${existingCase?.case_number}`
              : "Start a new forensic investigation."}
          </p>
        </div>
      </div>

      {/* ── Form card ───────────────────────────────────────────────────── */}
      <div className="bg-[#121214] border border-white/5 rounded-xl p-lg md:p-xl">
        <form onSubmit={form.handleSubmit((d) => mutation.mutate(d))} className="space-y-6">

          {/* Case Title */}
          <Field label="Case Title" error={form.formState.errors.title?.message}>
            <input
              {...form.register("title")}
              className="form-input"
              placeholder="e.g. Operation Manticore / Network Breach Q3"
            />
          </Field>

          {/* Description */}
          <Field label="Description" error={form.formState.errors.description?.message}>
            <textarea
              {...form.register("description")}
              className="form-input min-h-[120px] resize-none"
              placeholder="Provide background information on this investigation..."
            />
          </Field>

          {/* Priority + Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Field label="Priority">
              <select {...form.register("priority")} className="form-input">
                {priorityOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select {...form.register("status")} className="form-input">
                {statusOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </Field>
          </div>

          {/* Assigned Analyst */}
          <Field label="Assigned Analyst ID (Optional)">
            <input
              {...form.register("assigned_to")}
              className="form-input font-mono"
              placeholder="e.g. 00000000-0000-0000-0000-000000000002"
            />
          </Field>

          {/* Submit error */}
          {mutation.isError && (
            <div className="flex items-center gap-2 p-3 bg-error/10 border border-error/20 rounded-lg">
              <span className="material-symbols-outlined text-error text-[18px]">error</span>
              <p className="font-technical-sm text-technical-sm text-error">
                Failed to save. Please check your inputs and try again.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={mutation.isPending}
              className="px-md py-sm rounded-lg border border-white/10 font-technical-sm text-technical-sm text-on-surface hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex items-center gap-2 bg-primary text-on-primary px-md py-sm rounded-lg font-technical-sm text-technical-sm hover:bg-primary-fixed transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed glow-primary"
            >
              {mutation.isPending ? (
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
              ) : (
                <span className="material-symbols-outlined text-[18px]">{isEditing ? "save" : "add"}</span>
              )}
              {isEditing ? "Save Changes" : "Create Case"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Field wrapper ─────────────────────────────────────────────────────────
function Field({ label, children, error }: { label: string; children: React.ReactNode; error?: string }) {
  return (
    <div className="space-y-2">
      <label className="font-technical-sm text-technical-sm text-on-surface-variant">{label}</label>
      {children}
      {error && <p className="font-label-xs text-label-xs text-error">{error}</p>}
    </div>
  );
}
