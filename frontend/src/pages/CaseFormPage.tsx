import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { casesApi } from "@/api/cases";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, AlertCircle, Save, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex-1 overflow-y-auto py-8 px-4 sm:px-8 max-w-4xl mx-auto w-full scrollbar-hide font-sans"
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-6 mb-12">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(-1)}
          className="w-12 h-12 rounded-xl bg-black/40 border-white/10 hover:bg-white/10 hover:text-on-surface transition-colors text-on-surface-variant hover-lift"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="font-display-lg text-[32px] font-bold text-on-surface tracking-tight">
            {isEditing ? "Edit Case" : "New Investigation"}
          </h1>
          <p className="font-body-md text-[14px] text-on-surface-variant mt-1">
            {isEditing
              ? `Updating case ${existingCase?.case_number}`
              : "Start a new forensic investigation."}
          </p>
        </div>
      </div>

      {/* ── Form card ───────────────────────────────────────────────────── */}
      <Card className="glass-panel shadow-2xl overflow-hidden rounded-2xl border-white/5">
        <CardContent className="p-8">
          <form onSubmit={form.handleSubmit((d) => mutation.mutate(d))} className="space-y-8">

            {/* Case Title */}
            <div className="space-y-2">
              <Label className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Case Title</Label>
              <Input
                {...form.register("title")}
                className="bg-surface-container border-white/5 text-on-surface text-[14px] placeholder:text-on-surface-variant/50 h-12 focus-visible:ring-primary focus-visible:border-primary/50"
                placeholder="e.g. Operation Manticore / Network Breach Q3"
              />
              {form.formState.errors.title && (
                <p className="text-xs text-error mt-1">{form.formState.errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Description</Label>
              <Textarea
                {...form.register("description")}
                className="bg-surface-container border-white/5 text-on-surface text-[14px] placeholder:text-on-surface-variant/50 min-h-[140px] resize-none focus-visible:ring-primary focus-visible:border-primary/50"
                placeholder="Provide background information on this investigation..."
              />
              {form.formState.errors.description && (
                <p className="text-xs text-error mt-1">{form.formState.errors.description.message}</p>
              )}
            </div>

            {/* Priority + Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Priority</Label>
                <Select onValueChange={(val: string) => form.setValue("priority", val as "Low" | "Medium" | "High" | "Critical")} defaultValue={form.getValues("priority")}>
                  <SelectTrigger className="bg-surface-container border-white/5 text-on-surface h-12 focus:ring-primary focus:border-primary/50">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-container-highest border-white/5 text-on-surface">
                    {priorityOptions.map((o) => (
                      <SelectItem key={o} value={o} className="focus:bg-white/10 focus:text-on-surface">{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.priority && (
                   <p className="text-xs text-error mt-1">{form.formState.errors.priority.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Status</Label>
                <Select onValueChange={(val: string) => form.setValue("status", val as "Open" | "In Progress" | "On Hold" | "Completed" | "Archived")} defaultValue={form.getValues("status")}>
                  <SelectTrigger className="bg-surface-container border-white/5 text-on-surface h-12 focus:ring-primary focus:border-primary/50">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-container-highest border-white/5 text-on-surface">
                    {statusOptions.map((o) => (
                      <SelectItem key={o} value={o} className="focus:bg-white/10 focus:text-on-surface">{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.status && (
                   <p className="text-xs text-error mt-1">{form.formState.errors.status.message}</p>
                )}
              </div>
            </div>

            {/* Assigned Analyst */}
            <div className="space-y-2">
              <Label className="font-label-caps text-[11px] text-on-surface-variant uppercase tracking-wider">Assigned Analyst ID (Optional)</Label>
              <Input
                {...form.register("assigned_to")}
                className="bg-surface-container border-white/5 text-on-surface placeholder:text-on-surface-variant/50 h-12 font-mono-data focus-visible:ring-primary focus-visible:border-primary/50"
                placeholder="e.g. 00000000-0000-0000-0000-000000000002"
              />
              {form.formState.errors.assigned_to && (
                 <p className="text-xs text-error mt-1">{form.formState.errors.assigned_to.message}</p>
              )}
            </div>

            {/* Submit error */}
            {mutation.isError && (
              <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <p className="text-sm font-medium text-red-400">
                  Failed to save. Please check your inputs and try again.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-4 pt-8 border-t border-white/5">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={mutation.isPending}
                className="h-11 px-6 bg-transparent border-white/10 text-on-surface hover:bg-white/5 font-semibold hover-lift"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="h-11 px-6 gap-2 bg-primary text-black hover:bg-primary/90 font-bold shadow-[0_0_20px_rgba(var(--primary),0.3)] hover-lift"
              >
                {mutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  isEditing ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />
                )}
                {isEditing ? "Save Changes" : "Create Case"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
