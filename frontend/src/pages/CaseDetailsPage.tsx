import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { evidenceApi } from "@/api/evidence";
import { analysisApi } from "@/api/analysis";
import { storageApi } from "@/api/storage";
import { reportsApi } from "@/api/reports";
import { Evidence } from "@/types";
import { AnalysisType } from "@/types/analysis";
import { EvidenceAnalysisModal } from "@/components/evidence/EvidenceAnalysisModal";
import { AnalysisHistory } from "@/components/evidence/AnalysisHistory";
import { EvidencePreviewModal } from "@/components/evidence/EvidencePreviewModal";
import { ForensicAgentDrawer } from "@/components/evidence/ForensicAgentDrawer";
import { ChainOfCustodyTimeline } from "@/components/cases/ChainOfCustodyTimeline";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  File as FileIcon,
  UploadCloud,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Search,
  ScanLine,
  Cpu,
  ImageOff,
  History,
  Copy,
  ShieldCheck,
  Bot,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { BorderBeam } from "@/components/magicui/BorderBeam";

const formatBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

import { memo } from "react";

const EvidencePreviewImage = memo(function EvidencePreviewImage({ evidenceId }: { evidenceId: string }) {
  const [hasError, setHasError] = useState(false);
  const queryClient = useQueryClient();
  const { data: url, isLoading, isError } = useQuery({
    queryKey: ["evidenceUrl", evidenceId],
    queryFn: () => storageApi.getEvidenceUrl(evidenceId),
    staleTime: 50 * 60 * 1000,
  });

  useEffect(() => {
    setHasError(false);
  }, [evidenceId, url]);

  if (isLoading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
        <Loader2 className="w-8 h-8 animate-spin text-white/50" />
      </div>
    );
  }
  
  if (!url || isError || hasError) {
    return (
      <button 
        type="button" 
        onClick={() => { setHasError(false); queryClient.invalidateQueries({ queryKey: ["evidenceUrl", evidenceId] }); }} 
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/20 text-white/50 hover:bg-black/40 hover:text-white transition-colors"
      >
        <ImageOff className="w-8 h-8" />
        <span className="text-xs font-semibold">Retry preview</span>
      </button>
    );
  }

  // Adding width=400 transform if Supabase supports it, or at least a responsive img
  return <img src={url} alt="Evidence preview" className="w-full h-full object-contain" loading="lazy" onError={() => setHasError(true)} />;
});

// Memoized Evidence List Item to prevent 100+ re-renders when selection changes
const EvidenceTreeItem = memo(({ 
  file, 
  isSelected, 
  onSelect 
}: { 
  file: Evidence; 
  isSelected: boolean; 
  onSelect: (file: Evidence) => void 
}) => {
  return (
    <button 
      onClick={() => onSelect(file)}
      className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all w-full text-left relative overflow-hidden group ${isSelected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-white/5 text-on-surface-variant'}`}
    >
      {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full shadow-[0_0_8px_var(--color-primary)]"></div>}
      {file.mime_type.startsWith('image/') ? (
        <ImageIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-primary' : 'text-outline group-hover:text-on-surface'}`} />
      ) : (
        <FileIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-primary' : 'text-outline group-hover:text-on-surface'}`} />
      )}
      <span className="font-body-sm text-[12px] truncate flex-1">{file.relative_path || file.original_filename}</span>
    </button>
  );
});

type UploadQueueItem = {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "success" | "error" | "duplicate";
  error?: string;
  metadata: {
    original_folder_path?: string;
    relative_path?: string;
    batch_upload_id?: string;
  };
};

export function CaseDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedEvidenceItem, setSelectedEvidenceItem] = useState<Evidence | null>(null);

  // Modal State
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [isAgentDrawerOpen, setIsAgentDrawerOpen] = useState(false);
  const [selectedAnalysisType, setSelectedAnalysisType] = useState<AnalysisType>("EXIF");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | undefined>(undefined);

  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["case", id],
    queryFn: () => casesApi.get(id!),
  });

  const exportCaseMutation = useMutation({
    mutationFn: () => casesApi.export(id!),
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `case_${data.case.case_number}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  });

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const reportMutation = useMutation({
    mutationFn: () => reportsApi.downloadInvestigationReport(id!),
    onSuccess: (pdf) => {
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `aletheia-investigation-${caseData?.case_number ?? "report"}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
  });

  const { data: evidence } = useQuery({
    queryKey: ["evidence", id],
    queryFn: () => evidenceApi.list(id!),
  });

  const triggerExifMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerExif(id!, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const triggerElaMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerEla(id!, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const triggerAiDetectionMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerAiDetection(id!, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const triggerCopyMoveMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerCopyMove(id!, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const triggerFusionMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerFusion(id!, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const handleRunAnalysis = async (evidenceId: string, type: AnalysisType) => {
    // Optimistic UI: Open modal immediately
    setSelectedAnalysisType(type);
    setSelectedAnalysisId(undefined); // Modal will show "Connecting..." until ID is returned
    setIsAnalysisModalOpen(true);
    
    try {
      let result;
      if (type === "EXIF") {
        result = await triggerExifMutation.mutateAsync(evidenceId);
      } else if (type === "ELA") {
        result = await triggerElaMutation.mutateAsync(evidenceId);
      } else if (type === "COPY_MOVE") {
        result = await triggerCopyMoveMutation.mutateAsync(evidenceId);
      } else if (type === "AI_DETECTION") {
        result = await triggerAiDetectionMutation.mutateAsync(evidenceId);
      } else if (type === "FUSION") {
        result = await triggerFusionMutation.mutateAsync(evidenceId);
      }
      
      if (result) {
        setSelectedAnalysisId(result.id);
      }
    } catch (err: any) {
      console.error(`Failed to trigger ${type} analysis:`, err);
      // Close on failure so they aren't stuck
      setIsAnalysisModalOpen(false);
      
      const backendMessage = err.response?.data?.message || err.response?.data?.detail?.message || err.response?.data?.detail;
      const finalMessage = typeof backendMessage === 'string' ? backendMessage : 
                         (backendMessage ? JSON.stringify(backendMessage) : `Failed to trigger ${type} analysis.`);
      toast.error("Analysis Error", { description: finalMessage });
    }
  };

  const processQueue = async (queue: UploadQueueItem[]) => {
    if (!id) return;
    setIsUploading(true);
    
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status !== "pending") continue;
      
      if (item.file.size > 100 * 1024 * 1024) {
        setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "error", error: "File exceeds 100MB limit" } : q));
        continue;
      }
      
      setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "uploading", progress: 0 } : q));
      
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await evidenceApi.upload(id, item.file, (progressEvent: any) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || item.file.size));
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, progress: percentCompleted } : q));
        }, item.metadata);
        
        setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "success", progress: 100 } : q));
        queryClient.invalidateQueries({ queryKey: ["evidence", id] });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        if (err.response?.status === 409 && err.response?.data?.detail?.code === "DUPLICATE_EVIDENCE") {
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "duplicate", error: "Duplicate file" } : q));
          setTimeout(() => {
            setUploadQueue(prev => prev.filter(q => q.id !== item.id));
          }, 4000);
        } else {
          // Extract the real error message from the API response
          const apiMessage = err.response?.data?.detail;
          const friendlyMessage = typeof apiMessage === 'string' 
            ? apiMessage 
            : typeof apiMessage === 'object' && apiMessage?.message
            ? apiMessage.message
            : "Upload failed";
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "error", error: friendlyMessage } : q));
        }
      }
    }
    
    setIsUploading(false);
  };

  const handleFilesSelected = (files: FileList | File[]) => {
    const batchId = crypto.randomUUID();
    const newQueueItems: UploadQueueItem[] = Array.from(files).map(file => {
      const relativePath = file.webkitRelativePath || file.name;
      const parts = relativePath.split("/");
      const originalFolderPath = parts.length > 1 ? parts[0] : undefined;
      
      return {
        id: crypto.randomUUID(),
        file,
        progress: 0,
        status: "pending",
        metadata: {
          original_folder_path: originalFolderPath,
          relative_path: relativePath,
          batch_upload_id: batchId,
        }
      };
    });

    setUploadQueue(prev => [...prev, ...newQueueItems]);
  };

  useEffect(() => {
    if (!isUploading) {
      const hasPending = uploadQueue.some(q => q.status === "pending");
      if (hasPending) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        processQueue(uploadQueue);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadQueue, isUploading]);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
    if (e.target) e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const items = e.dataTransfer.items;
    if (!items) return;
    
    const batchId = crypto.randomUUID();
    const extractedFiles: UploadQueueItem[] = [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const traverseFileTree = async (item: any, path: string = "") => {
      if (item.isFile) {
        const file = await new Promise<File>((resolve) => item.file(resolve));
        const relativePath = path + file.name;
        const parts = relativePath.split("/");
        const originalFolderPath = parts.length > 1 ? parts[0] : undefined;
        
        extractedFiles.push({
          id: crypto.randomUUID(),
          file,
          progress: 0,
          status: "pending",
          metadata: {
            original_folder_path: originalFolderPath,
            relative_path: relativePath,
            batch_upload_id: batchId,
          }
        });
      } else if (item.isDirectory) {
        const dirReader = item.createReader();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const entries = await new Promise<any[]>((resolve) => {
          dirReader.readEntries(resolve);
        });
        for (const entry of entries) {
          await traverseFileTree(entry, path + item.name + "/");
        }
      }
    };

    for (let i = 0; i < items.length; i++) {
      const item = items[i].webkitGetAsEntry();
      if (item) {
        await traverseFileTree(item);
      }
    }
    
    if (extractedFiles.length > 0) {
      setUploadQueue(prev => [...prev, ...extractedFiles]);
    }
  };

  if (caseLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }
  if (!caseData) return <div className="p-20 text-error text-center font-bold text-xl">Case not found</div>;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="bg-background text-on-surface h-screen w-screen overflow-hidden flex flex-col font-body-md"
    >
      {/* ── Global Ambient Backgrounds ── */}
      <div className="ambient-glow" style={{ top: '-10%', left: '15%', opacity: 0.05, background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 50%)' }}></div>
      <div className="ambient-glow" style={{ top: '40%', right: '-10%', opacity: 0.05, background: 'radial-gradient(circle, var(--color-secondary) 0%, transparent 50%)' }}></div>

      {/* ── TopNavBar ── */}
      <header className="fixed top-0 left-0 right-0 z-30 flex justify-between items-center px-4 lg:px-8 bg-surface-dim/40 backdrop-blur-xl w-full h-16 shadow-sm border-b border-white/5">
        <div className="flex items-center gap-4 lg:gap-8">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/cases')}
            className="text-on-surface-variant hover:text-primary hover:bg-white/5 h-8 w-8"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <span className="font-title-md font-bold text-on-surface flex items-center gap-2">
            Aletheia Forensics <ChevronRight className="w-4 h-4 text-outline" /> {caseData.title}
          </span>
          <div className="hidden md:flex items-center gap-2 border-l border-white/10 pl-4">
             <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 font-mono-data text-[10px] text-primary">{caseData.case_number}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button onClick={() => exportCaseMutation.mutate()} className="p-2 text-on-surface-variant hover:text-primary transition-all rounded-full hover:bg-white/5 flex items-center justify-center relative group">
              <Download className="w-5 h-5" />
              <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-surface-container-highest text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">Export Case</span>
            </button>
            <button onClick={() => reportMutation.mutate()} disabled={reportMutation.isPending} className="p-2 text-on-surface-variant hover:text-primary transition-all rounded-full hover:bg-white/5 flex items-center justify-center relative group">
              {reportMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : <FileText className="w-5 h-5" />}
              <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-surface-container-highest text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">Generate Report</span>
            </button>
          </div>
        </div>
      </header>

        {/* ── Workspace Layout ── */}
      <div className="flex-1 mt-16 p-2 md:p-4 lg:p-6 flex flex-col gap-4 overflow-x-hidden overflow-y-auto lg:overflow-hidden lg:h-[calc(100vh-64px)] relative z-10">
        
        {/* Top Row: Explorer, Viewer, Inspector */}
        <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-0">
          
          {/* 1. Left Sidebar: Evidence Explorer */}
          <aside className="glass-panel w-full lg:w-64 xl:w-72 rounded-xl flex flex-col overflow-hidden border border-white/5 bg-surface-dim/30 shadow-xl shrink-0 lg:h-full max-h-[400px] lg:max-h-none order-2 lg:order-1">
            <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between bg-black/20">
              <h2 className="font-label-caps text-on-surface tracking-widest text-[11px] font-bold">Evidence</h2>
              <span className="text-[10px] font-mono-data text-primary px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20">{evidence?.length ?? 0}</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 scrollbar-hide">
              <div className="flex items-center gap-2 p-2 rounded hover:bg-white/5 text-on-surface mb-1 transition-colors group cursor-default">
                <FolderOpen className="w-4 h-4 text-primary group-hover:text-primary-light transition-colors" />
                <span className="font-body-sm text-[13px] truncate font-semibold tracking-wide">Root Directory</span>
              </div>
              <div className="flex flex-col gap-0.5 pl-3 border-l border-white/10 ml-4 mt-1">
                {evidence?.map((file: Evidence) => (
                  <EvidenceTreeItem
                    key={file.id}
                    file={file}
                    isSelected={selectedEvidenceItem?.id === file.id}
                    onSelect={setSelectedEvidenceItem}
                  />
                ))}
                {evidence?.length === 0 && (
                   <div className="p-3 text-outline italic text-[11px] text-center border border-dashed border-white/10 rounded-lg mt-2 mx-1">No evidence found</div>
                )}
              </div>
            </div>
            <div className="p-3 border-t border-white/5 bg-black/20">
               <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="w-full h-8 text-[11px] border-white/10 hover:bg-white/10 text-on-surface-variant hover:text-on-surface">
                 <UploadCloud className="w-3.5 h-3.5 mr-2" /> Import Evidence
               </Button>
            </div>
          </aside>

          {/* 2. Center: Main Previewer */}
          <section 
            className={`glass-panel flex-1 rounded-xl flex flex-col relative overflow-hidden border border-white/5 bg-black/40 shadow-2xl min-h-[400px] lg:min-h-0 order-1 lg:order-2 ${isDragging ? 'border-primary/50 bg-primary/5 scale-[1.01] transition-all' : 'transition-all duration-300'}`}
            onDragOver={handleDragOver} 
            onDragLeave={handleDragLeave} 
            onDrop={handleDrop}
          >
            {isDragging && <BorderBeam size={250} duration={12} delay={0} />}
            <input type="file" multiple ref={fileInputRef} onChange={handleFileInputChange} className="hidden" />

            {/* Preview Toolbar */}
            <div className="h-12 border-b border-white/5 flex items-center justify-between px-4 bg-surface-dim/50 shrink-0 backdrop-blur-md">
              <div className="flex items-center gap-3">
                {selectedEvidenceItem ? (
                  <>
                    <FileIcon className="w-4 h-4 text-primary" />
                    <span className="font-body-sm font-medium text-on-surface text-[13px]">{selectedEvidenceItem.original_filename}</span>
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-primary/20 text-primary tracking-wider uppercase border border-primary/20">Active</span>
                  </>
                ) : (
                  <span className="font-body-sm text-outline text-[13px] flex items-center gap-2"><ScanLine className="w-4 h-4" /> Ready for inspection</span>
                )}
              </div>
            </div>

            {/* Upload Queue Overlay */}
            {uploadQueue.length > 0 && (
              <div className="absolute top-12 left-0 right-0 p-4 bg-surface-container-highest/95 backdrop-blur-xl border-b border-white/10 z-20 flex flex-col gap-2 max-h-48 overflow-y-auto shadow-xl">
                {uploadQueue.map(item => (
                  <div key={item.id} className="p-3 bg-black/40 border border-white/5 rounded-lg flex items-center gap-3">
                    {item.status === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-400" /> :
                     item.status === 'error' ? <XCircle className="w-5 h-5 text-error" /> :
                     item.status === 'duplicate' ? <AlertTriangle className="w-5 h-5 text-amber-400" /> :
                     <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-on-surface truncate">{item.file.name}</p>
                      {item.status === 'uploading' && <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-2"><div className="h-full bg-primary transition-all duration-300" style={{width: `${item.progress}%`}}></div></div>}
                      {item.error && <p className="text-[11px] text-error mt-1">{item.error}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Canvas Area */}
            <div className="flex-1 relative flex items-center justify-center p-4 lg:p-8 overflow-hidden bg-[#050505]" style={{ backgroundImage: 'radial-gradient(circle at center, #1a1a1a 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
              {selectedEvidenceItem ? (
                 selectedEvidenceItem.mime_type.startsWith("image/") ? (
                   <div 
                     className="relative max-w-full max-h-full flex items-center justify-center border border-white/10 shadow-2xl rounded-lg overflow-hidden group cursor-zoom-in bg-black"
                     onClick={() => setIsPreviewOpen(true)}
                   >
                     <EvidencePreviewImage evidenceId={selectedEvidenceItem.id} />
                     <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-black/10"></div>
                   </div>
                 ) : (
                   <div className="flex flex-col items-center justify-center text-outline bg-surface-dim/30 p-12 rounded-2xl border border-white/5 shadow-inner">
                     <FileIcon className="w-16 h-16 opacity-30 mb-4" />
                     <p className="font-body-sm text-[13px] text-on-surface-variant">Preview not available for this file type.</p>
                     <p className="font-mono-data text-[10px] mt-2 opacity-50">{selectedEvidenceItem.mime_type}</p>
                   </div>
                 )
              ) : (
                <div className="flex flex-col items-center justify-center text-on-surface-variant w-full max-w-md mx-auto relative group z-10">
                  <div className="absolute inset-0 bg-primary/5 rounded-full blur-[100px] group-hover:bg-primary/10 transition-colors duration-1000"></div>
                  <div className="relative mb-8 p-8 rounded-full bg-surface-dim/50 border border-white/5 shadow-2xl flex items-center justify-center backdrop-blur-sm">
                    <ImageIcon className="w-16 h-16 text-primary opacity-60" />
                    <div className="absolute inset-0 rounded-full border border-primary/10 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] opacity-20"></div>
                  </div>
                  <h3 className="font-title-lg font-bold text-on-surface mb-3 tracking-wide">Investigation Workspace</h3>
                  <p className="font-body-sm text-center text-on-surface-variant/80 mb-8 leading-relaxed max-w-sm">
                    Select an evidence artifact from the explorer or drag & drop files here to begin forensic analysis.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* 3. Right Sidebar: Metadata Inspector */}
          <aside className="glass-panel w-full lg:w-80 xl:w-96 rounded-xl flex flex-col overflow-hidden border border-white/5 bg-surface-dim/30 shadow-xl shrink-0 lg:h-full max-h-[600px] lg:max-h-none order-3">
            <div className="px-4 py-3 border-b border-white/5 bg-black/20 flex items-center justify-between">
              <h2 className="font-label-caps text-on-surface tracking-widest text-[11px] font-bold">Inspector</h2>
            </div>
            
            <div className="flex-1 overflow-y-auto scrollbar-hide">
              {selectedEvidenceItem ? (
                <div className="flex flex-col gap-1 p-2">
                  {/* File Info */}
                  <div className="bg-black/20 p-4 rounded-lg border border-white/5">
                    <div className="text-[10px] font-bold text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
                      <FileText className="w-3 h-3" /> Properties
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="font-mono-data text-[11px] text-outline">Size</span>
                        <span className="font-mono-data text-[11px] text-on-surface font-medium">{formatBytes(selectedEvidenceItem.file_size)}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="font-mono-data text-[11px] text-outline">Type</span>
                        <span className="font-mono-data text-[11px] text-on-surface font-medium">{selectedEvidenceItem.mime_type}</span>
                      </div>
                      <div className="flex justify-between items-center pb-1">
                        <span className="font-mono-data text-[11px] text-outline">Added</span>
                        <span className="font-mono-data text-[11px] text-on-surface font-medium">{format(new Date(selectedEvidenceItem.uploaded_at), "MMM d, yyyy HH:mm")}</span>
                      </div>
                    </div>
                    <div 
                      onClick={() => {
                        navigator.clipboard.writeText(selectedEvidenceItem.file_hash);
                        toast.success("SHA-256 Checksum copied to clipboard!");
                      }}
                      className="mt-4 p-3 bg-black/60 rounded-xl border border-white/10 hover:border-[#00dbe9]/50 relative group cursor-pointer transition-all"
                      title="Click to copy SHA-256 Checksum"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-['JetBrains_Mono'] text-[9px] text-white/50 uppercase font-semibold">SHA-256 Checksum</span>
                        <span className="text-[9px] text-[#00dbe9] opacity-0 group-hover:opacity-100 transition-opacity font-['JetBrains_Mono']">Click to Copy</span>
                      </div>
                      <div className="font-['JetBrains_Mono'] text-[10px] text-[#00dbe9] break-all select-all leading-relaxed font-medium">
                        {selectedEvidenceItem.file_hash}
                      </div>
                    </div>
                  </div>

                  {/* Analysis Tools */}
                  <div className="bg-black/30 p-4 rounded-xl border border-white/5 mt-2">
                    <div className="text-[10px] font-bold font-['Space_Grotesk'] text-[#00dbe9] uppercase tracking-widest mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-[#00dbe9]" /> Inspection Modules
                      </span>
                      <span className="text-[9px] font-['JetBrains_Mono'] text-white/40">5 Engines Armed</span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "EXIF")}
                        disabled={triggerExifMutation.isPending}
                        className="group w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-emerald-500/30 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:scale-110 transition-transform">
                            <Search className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <span className="font-['Space_Grotesk'] text-[12px] font-bold text-white group-hover:text-emerald-400 transition-colors">EXIF Metadata</span>
                            <span className="text-[10px] text-white/40 font-['Inter']">IFD0 tags & software footprint</span>
                          </div>
                        </div>
                        {triggerExifMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "ELA")}
                        disabled={triggerElaMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="group w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-purple-500/30 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 group-hover:scale-110 transition-transform">
                            <ScanLine className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <span className="font-['Space_Grotesk'] text-[12px] font-bold text-white group-hover:text-purple-400 transition-colors">Error Level Analysis</span>
                            <span className="text-[10px] text-white/40 font-['Inter']">Compression matrix variance</span>
                          </div>
                        </div>
                        {triggerElaMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin text-purple-400" /> : <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "COPY_MOVE")}
                        disabled={triggerCopyMoveMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="group w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-pink-500/30 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-pink-500/10 text-pink-400 group-hover:scale-110 transition-transform">
                            <Copy className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <span className="font-['Space_Grotesk'] text-[12px] font-bold text-white group-hover:text-pink-400 transition-colors">Copy-Move Cloning</span>
                            <span className="text-[10px] text-white/40 font-['Inter']">ORB keypoint shift vectors</span>
                          </div>
                        </div>
                        {triggerCopyMoveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin text-pink-400" /> : <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "AI_DETECTION")}
                        disabled={triggerAiDetectionMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="group w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-blue-500/30 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform">
                            <Cpu className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <span className="font-['Space_Grotesk'] text-[12px] font-bold text-white group-hover:text-blue-400 transition-colors">GenAI Authenticity</span>
                            <span className="text-[10px] text-white/40 font-['Inter']">Diffusion smoothing & spectrum</span>
                          </div>
                        </div>
                        {triggerAiDetectionMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin text-blue-400" /> : <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/60 group-hover:translate-x-0.5 transition-all" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "FUSION")}
                        disabled={triggerFusionMutation.isPending}
                        className="group w-full flex items-center justify-between p-3.5 rounded-xl bg-[#00dbe9]/10 hover:bg-[#00dbe9]/20 border border-[#00dbe9]/30 hover:border-[#00dbe9]/60 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_0_15px_rgba(0,219,233,0.15)] cursor-pointer mt-1"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-[#00dbe9]/20 text-[#00dbe9] group-hover:scale-110 transition-transform">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <span className="font-['Space_Grotesk'] text-[13px] font-bold text-[#00dbe9]">Forensic Fusion</span>
                            <span className="text-[10px] text-white/60 font-['Inter']">Multi-signal court verdict</span>
                          </div>
                        </div>
                        {triggerFusionMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin text-[#00dbe9]" /> : <ChevronRight className="w-4 h-4 text-[#00dbe9] group-hover:translate-x-0.5 transition-all" />}
                      </button>

                      {/* Forensic AI Co-Pilot Button */}
                      <button 
                        onClick={() => setIsAgentDrawerOpen(true)}
                        className="group w-full flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-[#9d4edd]/20 via-[#00dbe9]/15 to-[#9d4edd]/20 hover:from-[#9d4edd]/30 hover:to-[#00dbe9]/25 border border-[#9d4edd]/40 hover:border-[#00dbe9]/60 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(157,78,221,0.2)] cursor-pointer mt-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-[#9d4edd]/30 text-[#d0bcff] group-hover:scale-110 transition-transform">
                            <Sparkles className="w-4 h-4 animate-pulse text-[#00dbe9]" />
                          </div>
                          <div className="flex flex-col items-start text-left">
                            <div className="flex items-center gap-1.5">
                              <span className="font-['Space_Grotesk'] text-[13px] font-bold text-white group-hover:text-[#00dbe9] transition-colors">Forensic AI Co-Pilot</span>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono-data bg-[#9d4edd]/30 text-[#d0bcff] border border-[#9d4edd]/40 font-bold">AGENT</span>
                            </div>
                            <span className="text-[10px] text-white/60 font-['Inter']">Interactive chat & judicial affidavits</span>
                          </div>
                        </div>
                        <Bot className="w-4 h-4 text-[#00dbe9] group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>

                  {/* History */}
                  <div className="bg-black/20 p-4 rounded-lg border border-white/5 flex-1 mt-1">
                    <div className="text-[10px] font-bold text-outline uppercase tracking-widest mb-3 flex items-center gap-2">
                      <History className="w-3 h-3" /> History
                    </div>
                    <AnalysisHistory
                      caseId={id!}
                      evidenceId={selectedEvidenceItem.id}
                      onViewAnalysis={(analysisId, type) => {
                        setSelectedAnalysisId(analysisId);
                        setSelectedAnalysisType(type);
                        setIsAnalysisModalOpen(true);
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="p-4">
                  <ChainOfCustodyTimeline caseId={id!} />
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Analysis Modals */}
      {isPreviewOpen && (
        <EvidencePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          evidenceItems={evidence || []}
          initialEvidenceId={selectedEvidenceItem?.id || ''}
        />
      )}

      {isAnalysisModalOpen && selectedEvidenceItem && (
        <EvidenceAnalysisModal
          isOpen={isAnalysisModalOpen}
          onClose={() => setIsAnalysisModalOpen(false)}
          evidenceId={selectedEvidenceItem.id}
          caseId={id!}
          initialAnalysisId={selectedAnalysisId}
          analysisType={selectedAnalysisType}
        />
      )}

      {isAgentDrawerOpen && selectedEvidenceItem && (
        <ForensicAgentDrawer
          isOpen={isAgentDrawerOpen}
          onClose={() => setIsAgentDrawerOpen(false)}
          caseId={id!}
          evidenceId={selectedEvidenceItem.id}
          evidenceFilename={selectedEvidenceItem.filename}
        />
      )}
    </motion.div>
  );
}
