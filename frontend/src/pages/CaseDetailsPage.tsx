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
  ImageOff
} from "lucide-react";
import { BorderBeam } from "@/components/magicui/BorderBeam";

const formatBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

function EvidencePreviewImage({ evidenceId }: { evidenceId: string }) {
  const [hasError, setHasError] = useState(false);
  const queryClient = useQueryClient();
  const { data: url, isLoading, isError } = useQuery({
    queryKey: ["evidenceUrl", evidenceId],
    queryFn: () => storageApi.getEvidenceUrl(evidenceId),
    staleTime: 50 * 60 * 1000,
  });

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

  return <img src={url} alt="Evidence preview" className="w-full h-full object-contain" onError={() => setHasError(true)} />;
}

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
    mutationFn: (evidenceId: string) => analysisApi.triggerEla(evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const triggerAiDetectionMutation = useMutation({
    mutationFn: (evidenceId: string) => analysisApi.triggerAiDetection(evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
    }
  });

  const handleRunAnalysis = async (evidenceId: string, type: AnalysisType) => {
    try {
      let result;
      if (type === "EXIF") {
        result = await triggerExifMutation.mutateAsync(evidenceId);
      } else if (type === "ELA") {
        result = await triggerElaMutation.mutateAsync(evidenceId);
      } else if (type === "AI_DETECTION") {
        result = await triggerAiDetectionMutation.mutateAsync(evidenceId);
      }
      
      if (result) {
        setSelectedAnalysisType(type);
        setSelectedAnalysisId(result.id);
        setIsAnalysisModalOpen(true);
      }
    } catch (err) {
      console.error(`Failed to trigger ${type} analysis:`, err);
      alert(`Failed to trigger ${type} analysis.`);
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
      <div className="flex-1 mt-16 p-4 md:p-6 lg:p-8 flex flex-col gap-4 overflow-hidden h-[calc(100vh-64px)] relative z-10">
        
        {/* Top Row: Explorer, Viewer, Inspector */}
        <div className="flex-1 flex gap-4 min-h-0">
          
          {/* 1. Left Sidebar: Evidence Explorer */}
          <aside className="glass-panel w-72 rounded-xl flex flex-col hidden lg:flex overflow-hidden">
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/10">
              <h2 className="font-label-caps text-on-surface-variant tracking-wider">Evidence Tree</h2>
              <FolderOpen className="w-4 h-4 text-outline" />
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 scrollbar-hide">
              <div className="flex items-center gap-2 p-1.5 rounded hover:bg-white/5 text-on-surface mb-1">
                <FolderOpen className="w-4 h-4 text-primary" />
                <span className="font-body-sm text-[13px] truncate font-medium">Root</span>
                <span className="ml-auto text-[10px] font-mono-data text-outline">{evidence?.length ?? 0} items</span>
              </div>
              <div className="pl-6 flex flex-col gap-0.5">
                {evidence?.map((file: Evidence) => (
                  <button 
                    key={file.id}
                    onClick={() => setSelectedEvidenceItem(file)}
                    className={`flex items-center gap-2 p-1.5 rounded cursor-pointer transition-colors w-full text-left ${selectedEvidenceItem?.id === file.id ? 'bg-primary/10 border-l border-primary/30 text-primary' : 'hover:bg-white/5 text-on-surface-variant'}`}
                  >
                    {file.mime_type.startsWith('image/') ? (
                      <ImageIcon className={`w-4 h-4 ${selectedEvidenceItem?.id === file.id ? 'text-secondary' : 'text-outline'}`} />
                    ) : (
                      <FileIcon className={`w-4 h-4 ${selectedEvidenceItem?.id === file.id ? 'text-secondary' : 'text-outline'}`} />
                    )}
                    <span className="font-body-sm text-[12px] truncate">{file.relative_path || file.original_filename}</span>
                  </button>
                ))}
                {evidence?.length === 0 && (
                   <div className="p-2 text-outline italic text-[11px]">No evidence found</div>
                )}
              </div>
            </div>
          </aside>

          {/* 2. Center: Main Previewer */}
          <section 
            className={`glass-panel flex-1 rounded-xl flex flex-col relative overflow-hidden ${isDragging ? 'border-primary/50 bg-primary/5 scale-[1.01] transition-all' : 'transition-all'}`}
            onDragOver={handleDragOver} 
            onDragLeave={handleDragLeave} 
            onDrop={handleDrop}
          >
            {isDragging && <BorderBeam size={250} duration={12} delay={0} />}
            <input type="file" multiple ref={fileInputRef} onChange={handleFileInputChange} className="hidden" />

            {/* Preview Toolbar */}
            <div className="h-12 border-b border-white/5 flex items-center justify-between px-4 bg-black/10 shrink-0">
              <div className="flex items-center gap-3">
                {selectedEvidenceItem ? (
                  <>
                    <span className="font-mono-data text-primary text-[13px]">{selectedEvidenceItem.original_filename}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 tracking-wider">SELECTED</span>
                  </>
                ) : (
                  <span className="font-mono-data text-outline text-[13px]">No file selected</span>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                 <button onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 rounded text-[11px] font-semibold bg-white/5 hover:bg-white/10 text-on-surface border border-white/5 flex items-center gap-1.5 transition-colors">
                   <UploadCloud className="w-3.5 h-3.5" /> Upload Evidence
                 </button>
              </div>
            </div>

            {/* Upload Queue Overlay */}
            {uploadQueue.length > 0 && (
              <div className="absolute top-12 left-0 right-0 p-4 bg-surface-container-highest/90 backdrop-blur-xl border-b border-white/10 z-20 flex flex-col gap-2 max-h-48 overflow-y-auto">
                {uploadQueue.map(item => (
                  <div key={item.id} className="p-2 bg-black/20 border border-white/5 rounded-lg flex items-center gap-3">
                    {item.status === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-400" /> :
                     item.status === 'error' ? <XCircle className="w-4 h-4 text-error" /> :
                     item.status === 'duplicate' ? <AlertTriangle className="w-4 h-4 text-amber-400" /> :
                     <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-medium text-on-surface truncate">{item.file.name}</p>
                      {item.status === 'uploading' && <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-1"><div className="h-full bg-primary transition-all duration-300" style={{width: `${item.progress}%`}}></div></div>}
                      {item.error && <p className="text-[10px] text-error mt-0.5">{item.error}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Canvas Area */}
            <div className="flex-1 bg-surface-container-lowest relative flex items-center justify-center p-8 overflow-hidden">
              {selectedEvidenceItem ? (
                 selectedEvidenceItem.mime_type.startsWith("image/") ? (
                   <div 
                     className="relative max-w-full max-h-full flex items-center justify-center border border-white/10 shadow-2xl rounded-sm overflow-hidden group cursor-zoom-in"
                     onClick={() => setIsPreviewOpen(true)}
                   >
                     <EvidencePreviewImage evidenceId={selectedEvidenceItem.id} />
                     <div className="absolute inset-0 pointer-events-none opacity-20 border border-primary/50">
                        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-primary/30"></div>
                        <div className="absolute left-1/2 top-0 h-full w-[1px] bg-primary/30"></div>
                     </div>
                   </div>
                 ) : (
                   <div className="flex flex-col items-center justify-center text-outline">
                     <FileIcon className="w-16 h-16 opacity-50 mb-4" />
                     <p className="font-body-sm text-[13px]">Preview not available for this file type.</p>
                   </div>
                 )
              ) : (
                <div className="flex flex-col items-center justify-center text-on-surface-variant w-full max-w-md mx-auto relative group">
                  <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-500"></div>
                  <div className="relative mb-6 p-6 rounded-full bg-surface-container-highest border border-white/5 shadow-inner flex items-center justify-center">
                    <ScanLine className="w-12 h-12 text-primary opacity-80" />
                    <div className="absolute inset-0 rounded-full border border-primary/20 animate-ping opacity-20"></div>
                  </div>
                  <h3 className="font-title-lg font-bold text-on-surface mb-2 tracking-wide">Awaiting Data</h3>
                  <p className="font-body-sm text-center text-on-surface-variant/80 mb-6 leading-relaxed">
                    Select an evidence file from the explorer or drag and drop new files to begin forensic analysis.
                  </p>
                  <Button onClick={() => fileInputRef.current?.click()} className="bg-primary/10 text-primary hover:bg-primary/20 border border-primary/30">
                    <UploadCloud className="w-4 h-4 mr-2" />
                    Upload Evidence
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* 3. Right Sidebar: Metadata Inspector */}
          <aside className="glass-panel w-80 rounded-xl flex flex-col hidden xl:flex overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-black/10">
              <h2 className="font-label-caps text-on-surface-variant flex items-center gap-2">
                Inspector
              </h2>
            </div>
            
            <div className="flex-1 overflow-y-auto scrollbar-hide">
              {selectedEvidenceItem ? (
                <>
                  {/* File Info */}
                  <div className="p-4 border-b border-white/5">
                    <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-3">File Signatures</div>
                    <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 mb-2">
                      <div className="col-span-1 font-mono-data text-[11px] text-on-surface-variant">Size</div>
                      <div className="col-span-2 font-mono-data text-[11px] text-on-surface text-right">{formatBytes(selectedEvidenceItem.file_size)}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 mb-2">
                      <div className="col-span-1 font-mono-data text-[11px] text-on-surface-variant">MIME</div>
                      <div className="col-span-2 font-mono-data text-[11px] text-on-surface text-right">{selectedEvidenceItem.mime_type}</div>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 mb-2">
                      <div className="col-span-1 font-mono-data text-[11px] text-on-surface-variant">Acquired</div>
                      <div className="col-span-2 font-mono-data text-[11px] text-on-surface text-right">{format(new Date(selectedEvidenceItem.uploaded_at), "MMM d, HH:mm")}</div>
                    </div>
                    <div className="mt-3 p-2 bg-black/30 rounded border border-white/5">
                      <div className="font-mono-data text-[10px] text-primary mb-1">SHA-256 Hash</div>
                      <div className="font-mono-data text-[10px] text-on-surface break-all select-all leading-tight">{selectedEvidenceItem.file_hash}</div>
                    </div>
                  </div>

                  {/* Analysis Tools */}
                  <div className="p-4 border-b border-white/5 bg-surface-container/20">
                    <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-3">Analysis Tools</div>
                    <div className="flex flex-col gap-2">
                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "EXIF")}
                        disabled={triggerExifMutation.isPending}
                        className="group w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 transition-all hover-lift active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100"
                      >
                        <div className="flex items-center gap-2">
                          <Search className="w-4 h-4 text-primary" />
                          <span className="font-body-sm text-[12px] font-medium text-on-surface group-hover:text-primary transition-colors">Extract Metadata</span>
                        </div>
                        {triggerExifMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "ELA")}
                        disabled={triggerElaMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="group w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 transition-all hover-lift active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100"
                      >
                        <div className="flex items-center gap-2">
                          <ScanLine className="w-4 h-4 text-secondary" />
                          <span className="font-body-sm text-[12px] font-medium text-on-surface group-hover:text-secondary transition-colors">Error Level Analysis</span>
                        </div>
                        {triggerElaMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin text-secondary" />}
                      </button>

                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "AI_DETECTION")}
                        disabled={triggerAiDetectionMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="group w-full flex items-center justify-between p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 transition-all hover-lift active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100"
                      >
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-tertiary" />
                          <span className="font-body-sm text-[12px] font-medium text-on-surface group-hover:text-tertiary transition-colors">AI Authenticity</span>
                        </div>
                        {triggerAiDetectionMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin text-tertiary" />}
                      </button>
                    </div>
                  </div>

                  {/* History */}
                  <div className="p-4 flex-1">
                    <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-3">Analysis History</div>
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
                </>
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
    </motion.div>
  );
}
