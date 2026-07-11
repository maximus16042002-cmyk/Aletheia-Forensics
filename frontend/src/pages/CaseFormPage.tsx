import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save } from "lucide-react";

import { casesApi } from "@/api/cases";
import { Button } from "@/components/ui/button";

const caseSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(255),
  description: z.string().min(10, "Description must be at least 10 characters"),
  status: z.enum(["Open", "In Progress", "On Hold", "Completed", "Archived"]),
  priority: z.enum(["Low", "Medium", "High", "Critical"]),
  assigned_to: z.string().optional().nullable(),
});

type CaseFormValues = z.infer<typeof caseSchema>;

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
        title: existingCase.title,
        description: existingCase.description,
        status: existingCase.status,
        priority: existingCase.priority,
        assigned_to: existingCase.assigned_to || "",
      });
    }
  }, [existingCase, form]);

  const mutation = useMutation({
    mutationFn: (data: CaseFormValues) => {
      // nullify empty strings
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

  const onSubmit = (data: CaseFormValues) => {
    mutation.mutate(data);
  };

  if (isEditing && isFetching) {
    return <div className="flex justify-center p-20"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500 w-full">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEditing ? "Edit Case" : "Create New Case"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEditing ? `Updating case ${existingCase?.case_number}` : "Start a new forensic investigation."}
          </p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 md:p-8 shadow-sm">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Case Title</label>
            <input
              {...form.register("title")}
              className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="e.g. Operation Alpha"
            />
            {form.formState.errors.title && (
              <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <textarea
              {...form.register("description")}
              className="w-full px-3 py-2 bg-background border border-border rounded-md min-h-[120px] focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="Provide background information on this investigation..."
            />
            {form.formState.errors.description && (
              <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <select
                {...form.register("priority")}
                className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <select
                {...form.register("status")}
                className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Assigned Analyst ID (Optional)</label>
            <input
              {...form.register("assigned_to")}
              className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary font-mono text-sm"
              placeholder="e.g. 00000000-0000-0000-0000-000000000002"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-border">
            <Button type="button" variant="ghost" onClick={() => navigate(-1)} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isEditing ? "Save Changes" : "Create Case"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
