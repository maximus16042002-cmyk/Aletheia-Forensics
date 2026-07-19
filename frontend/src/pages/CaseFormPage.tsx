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
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-3xl mx-auto py-12 px-6"
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-6 mb-12">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(-1)}
          className="w-12 h-12 rounded-xl bg-black/40 border-white/10 hover:bg-white/10 hover:text-white transition-colors text-white/60"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            {isEditing ? "Edit Case" : "New Investigation"}
          </h1>
          <p className="text-white/50 mt-1">
            {isEditing
              ? `Updating case ${existingCase?.case_number}`
              : "Start a new forensic investigation."}
          </p>
        </div>
      </div>

      {/* ── Form card ───────────────────────────────────────────────────── */}
      <Card className="bg-black/40 border-white/10 shadow-2xl overflow-hidden rounded-2xl">
        <CardContent className="p-8">
          <form onSubmit={form.handleSubmit((d) => mutation.mutate(d))} className="space-y-8">

            {/* Case Title */}
            <div className="space-y-2">
              <Label className="text-white/70">Case Title</Label>
              <Input
                {...form.register("title")}
                className="bg-black/60 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary"
                placeholder="e.g. Operation Manticore / Network Breach Q3"
              />
              {form.formState.errors.title && (
                <p className="text-xs text-red-400 mt-1">{form.formState.errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-white/70">Description</Label>
              <Textarea
                {...form.register("description")}
                className="bg-black/60 border-white/10 text-white placeholder:text-white/30 min-h-[140px] resize-none focus-visible:ring-primary"
                placeholder="Provide background information on this investigation..."
              />
              {form.formState.errors.description && (
                <p className="text-xs text-red-400 mt-1">{form.formState.errors.description.message}</p>
              )}
            </div>

            {/* Priority + Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-white/70">Priority</Label>
                <Select onValueChange={(val: string) => form.setValue("priority", val as "Low" | "Medium" | "High" | "Critical")} defaultValue={form.getValues("priority")}>
                  <SelectTrigger className="bg-black/60 border-white/10 text-white h-12 focus:ring-primary">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    {priorityOptions.map((o) => (
                      <SelectItem key={o} value={o} className="focus:bg-white/10 focus:text-white">{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.priority && (
                   <p className="text-xs text-red-400 mt-1">{form.formState.errors.priority.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="text-white/70">Status</Label>
                <Select onValueChange={(val: string) => form.setValue("status", val as "Open" | "In Progress" | "On Hold" | "Completed" | "Archived")} defaultValue={form.getValues("status")}>
                  <SelectTrigger className="bg-black/60 border-white/10 text-white h-12 focus:ring-primary">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10 text-white">
                    {statusOptions.map((o) => (
                      <SelectItem key={o} value={o} className="focus:bg-white/10 focus:text-white">{o}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.status && (
                   <p className="text-xs text-red-400 mt-1">{form.formState.errors.status.message}</p>
                )}
              </div>
            </div>

            {/* Assigned Analyst */}
            <div className="space-y-2">
              <Label className="text-white/70">Assigned Analyst ID (Optional)</Label>
              <Input
                {...form.register("assigned_to")}
                className="bg-black/60 border-white/10 text-white placeholder:text-white/30 h-12 font-mono focus-visible:ring-primary"
                placeholder="e.g. 00000000-0000-0000-0000-000000000002"
              />
              {form.formState.errors.assigned_to && (
                 <p className="text-xs text-red-400 mt-1">{form.formState.errors.assigned_to.message}</p>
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
            <div className="flex justify-end gap-4 pt-8 border-t border-white/10">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                disabled={mutation.isPending}
                className="h-11 px-6 bg-transparent border-white/10 text-white hover:bg-white/10 font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}
                className="h-11 px-6 gap-2 bg-primary text-black hover:bg-primary/90 font-bold shadow-[0_0_20px_rgba(var(--primary),0.3)]"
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
