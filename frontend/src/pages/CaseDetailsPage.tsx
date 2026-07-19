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
import { formatAnalystName } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronRight,
  MoreVertical,
  Archive,
  ArchiveRestore,
  Copy,
  User,
  Download,
  Trash2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  File as FileIcon,
  UploadCloud,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  ZoomIn,
  Search,
  ScanLine,
  Cpu,
  ImageOff
} from "lucide-react";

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

  
  const archiveCaseMutation = useMutation({
    mutationFn: () => casesApi.archive(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["case", id] }),
  });

  const restoreCaseMutation = useMutation({
    mutationFn: () => casesApi.restore(id!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["case", id] }),
  });

  const duplicateCaseMutation = useMutation({
    mutationFn: () => casesApi.duplicate(id!),
    onSuccess: (newCase) => navigate(`/cases/${newCase.id}`),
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

  const [isActionsOpen, setIsActionsOpen] = useState(false);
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

  const deleteCaseMutation = useMutation({
    mutationFn: () => casesApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      navigate("/cases");
    },
    onError: (err) => {
      console.error("Failed to delete case:", err);
      alert("Failed to delete case.");
    }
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
      <div className="flex justify-center items-center h-screen bg-black">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }
  if (!caseData) return <div className="p-20 text-red-500 text-center font-bold text-xl">Case not found</div>;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="bg-black text-white h-screen w-screen overflow-hidden flex flex-col font-sans"
    >
      {/* ── Workspace Context Header ── */}
      <header className="h-16 shrink-0 w-full flex items-center justify-between px-6 bg-black/60 backdrop-blur-xl border-b border-white/10 z-50">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/cases')}
            className="text-white/60 hover:text-white hover:bg-white/10 h-9 w-9"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <div className="h-6 w-[1px] bg-white/10 mx-1"></div>
          
          <div className="flex items-center gap-2 text-sm font-medium">
            <span onClick={() => navigate('/cases')} className="text-white/60 hover:text-primary cursor-pointer transition-colors">Cases</span>
            <ChevronRight className="w-4 h-4 text-white/40" />
            <span className="text-white font-bold tracking-tight">{caseData.title}</span>
          </div>
          
          <div className="ml-2 px-2 py-1 rounded bg-blue-500/10 border border-blue-500/20 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"></div>
            <span className="text-[10px] font-mono text-blue-400 tracking-widest">{caseData.case_number}</span>
          </div>
          
          <div className="ml-4 pl-4 border-l border-white/10 hidden md:flex items-center gap-2 text-white/60">
            <User className="w-4 h-4" />
            <span className="text-sm font-medium">{formatAnalystName(caseData.assigned_to)}</span>
          </div>
          
          <div className="ml-auto flex items-center gap-3 relative">
            <Button
              onClick={() => reportMutation.mutate()}
              disabled={reportMutation.isPending}
              className="hidden md:flex items-center gap-2 h-9 bg-primary text-black hover:bg-primary/90 font-bold"
            >
              {reportMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {reportMutation.isPending ? "Generating…" : "Generate Report"}
            </Button>
            
            {caseData.status === 'Archived' && (
              <Badge variant="outline" className="border-white/20 text-white/50 text-[10px] uppercase font-mono tracking-widest">
                Archived
              </Badge>
            )}
            
            <Button
              variant="outline"
              onClick={() => setIsActionsOpen(!isActionsOpen)}
              className="h-9 border-white/10 bg-black/40 text-white hover:bg-white/10 gap-2"
            >
              <MoreVertical className="w-4 h-4" />
              Actions
            </Button>

            {isActionsOpen && (
              <div className="absolute top-full right-0 mt-2 w-56 bg-zinc-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden z-[100] py-1">
                {caseData.status !== 'Archived' ? (
                  <button onClick={() => { setIsActionsOpen(false); archiveCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 text-white/80 hover:text-white flex items-center gap-3 text-sm transition-colors">
                    <Archive className="w-4 h-4" /> Archive Case
                  </button>
                ) : (
                  <button onClick={() => { setIsActionsOpen(false); restoreCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 text-white/80 hover:text-white flex items-center gap-3 text-sm transition-colors">
                    <ArchiveRestore className="w-4 h-4" /> Restore Case
                  </button>
                )}

                <button onClick={() => { setIsActionsOpen(false); duplicateCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 text-white/80 hover:text-white flex items-center gap-3 text-sm transition-colors">
                  <Copy className="w-4 h-4" /> Duplicate Case
                </button>
                
                <button onClick={() => { setIsActionsOpen(false); exportCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/10 text-white/80 hover:text-white flex items-center gap-3 text-sm transition-colors">
                  <Download className="w-4 h-4" /> Export as JSON
                </button>
                
                <div className="h-px bg-white/10 my-1"></div>
                
                <button 
                  onClick={() => {
                    setIsActionsOpen(false);
                    if (window.confirm("Are you sure you want to permanently delete this case? This will delete all evidence, analysis history, and files.")) {
                      deleteCaseMutation.mutate();
                    }
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-red-500/10 text-red-400 hover:text-red-300 flex items-center gap-3 text-sm transition-colors font-semibold"
                >
                  <Trash2 className="w-4 h-4" /> Delete Case
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── 3-Pane Layout ── */}
      <main className="flex-1 flex overflow-hidden w-full relative">
        
        {/* Left Sidebar: Evidence Repository */}
        <aside className="w-72 shrink-0 bg-black/40 border-r border-white/10 flex flex-col z-30">
          <div className="p-4 flex items-center justify-between border-b border-white/10 shrink-0">
            <h2 className="text-xs font-semibold text-white/50 tracking-widest uppercase">Repository</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <ul className="space-y-1 text-sm">
              <li>
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-white/5 text-white border border-white/10 shadow-sm">
                  <FolderOpen className="w-4 h-4 text-primary" />
                  <span className="truncate flex-1 font-medium">Root Evidence</span>
                  <span className="text-xs font-mono text-white/50 bg-white/5 px-1.5 rounded">{evidence?.length ?? 0}</span>
                </div>
                <ul className="pl-6 mt-1 border-l border-white/10 ml-3.5 space-y-1">
                  {evidence?.map((file: Evidence) => (
                    <li key={file.id}>
                      <button 
                        onClick={() => setSelectedEvidenceItem(file)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-all duration-200 group ${selectedEvidenceItem?.id === file.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-white/5 text-white/70 hover:text-white'}`}
                      >
                        {file.mime_type.startsWith('image/') ? (
                          <ImageIcon className="w-4 h-4 shrink-0" />
                        ) : (
                          <FileIcon className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate flex-1 text-xs">{file.relative_path || file.original_filename}</span>
                      </button>
                    </li>
                  ))}
                  {evidence?.length === 0 && (
                     <li className="px-2 py-2 text-white/40 italic text-xs">No evidence found</li>
                  )}
                </ul>
              </li>
            </ul>
          </div>
        </aside>

        {/* Main Canvas: Evidence Browser */}
        <section className="flex-1 bg-[#0a0a0c] flex flex-col min-w-0 relative">
          <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-6" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            
            {/* Upload Queue View */}
            {uploadQueue.length > 0 && (
              <div className="mb-2">
                <h3 className="text-sm font-semibold text-white mb-3">Upload Queue</h3>
                <div className="space-y-2">
                  {uploadQueue.map(item => (
                    <div key={item.id} className="p-3 bg-black/40 border border-white/10 rounded-lg flex items-center gap-3 shadow-sm">
                      {item.status === 'success' ? <CheckCircle className="w-5 h-5 text-emerald-500" /> :
                       item.status === 'error' ? <XCircle className="w-5 h-5 text-red-500" /> :
                       item.status === 'duplicate' ? <AlertTriangle className="w-5 h-5 text-amber-500" /> :
                       <Loader2 className="w-5 h-5 text-white/50 animate-spin" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{item.file.name}</p>
                        {item.status === 'uploading' && <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mt-2"><div className="h-full bg-primary transition-all duration-300" style={{width: `${item.progress}%`}}></div></div>}
                        {item.error && <p className="text-xs text-red-400 mt-1">{item.error}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drag & Drop Zone */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`w-full h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 transition-all duration-300 cursor-pointer group ${isDragging ? 'border-primary bg-primary/10 scale-[1.02] shadow-[0_0_30px_rgba(166,200,255,0.2)]' : 'border-white/20 bg-white/5 hover:border-primary/50 hover:bg-white/10'}`}
            >
              <input type="file" multiple ref={fileInputRef} onChange={handleFileInputChange} className="hidden" />
              <div className="w-12 h-12 rounded-full bg-black/40 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-300 shadow-md">
                <UploadCloud className="w-6 h-6 text-white/60 group-hover:text-primary transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-white"><span className="text-primary font-bold">Click to upload files</span> or drag and drop</p>
                <p className="text-xs text-white/50 mt-1">Images, Documents, PCAP, Hex Dumps (Max 100MB/file)</p>
              </div>
            </div>

            {/* Evidence Detail / Analysis Action Area */}
            {selectedEvidenceItem ? (
              <Card className="bg-black/40 border-white/10 shadow-xl">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-6 border-b border-white/10 pb-4">
                    <div>
                      <h3 className="text-2xl font-bold text-white tracking-tight">{selectedEvidenceItem.original_filename}</h3>
                      <p className="text-sm text-white/50 mt-1 font-mono">
                        {formatBytes(selectedEvidenceItem.file_size)} • {selectedEvidenceItem.mime_type} • {format(new Date(selectedEvidenceItem.uploaded_at), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col xl:flex-row gap-6">
                    <div 
                      className={`w-full xl:w-64 h-64 bg-black/60 rounded-xl border border-white/10 overflow-hidden flex items-center justify-center relative shadow-inner ${selectedEvidenceItem.mime_type.startsWith("image/") ? 'cursor-pointer group' : ''}`}
                      onClick={() => { if (selectedEvidenceItem.mime_type.startsWith("image/")) setIsPreviewOpen(true); }}
                    >
                       {selectedEvidenceItem.mime_type.startsWith("image/") ? (
                          <>
                            <EvidencePreviewImage evidenceId={selectedEvidenceItem.id} />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 backdrop-blur-sm">
                               <ZoomIn className="w-10 h-10 text-white" />
                            </div>
                          </>
                       ) : (
                          <FileIcon className="w-16 h-16 text-white/30" />
                       )}
                    </div>
                    
                    <div className="flex-1 flex flex-col gap-4">
                      <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Available Forensics</h4>
                      
                      {/* EXIF Action */}
                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "EXIF")}
                        disabled={triggerExifMutation.isPending}
                        className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-black/40 hover:bg-white/5 hover:border-blue-500/50 transition-all text-left group disabled:opacity-50"
                      >
                        <div className="w-12 h-12 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20 shrink-0 group-hover:scale-105 transition-transform">
                          {triggerExifMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Search className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">EXIF / Metadata Extraction</p>
                          <p className="text-xs text-white/50 mt-1">Extract embedded metadata from file.</p>
                        </div>
                      </button>

                      {/* ELA Action */}
                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "ELA")}
                        disabled={triggerElaMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-black/40 hover:bg-white/5 hover:border-purple-500/50 transition-all text-left group disabled:opacity-50 relative"
                        title={!selectedEvidenceItem.mime_type.startsWith("image/") ? "ELA is only supported for image formats" : ""}
                      >
                        <div className="w-12 h-12 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20 shrink-0 group-hover:scale-105 transition-transform">
                          {triggerElaMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <ScanLine className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">Error Level Analysis (ELA)</p>
                          <p className="text-xs text-white/50 mt-1">Detect digital manipulation via compression artifacts.</p>
                        </div>
                      </button>

                      {/* AI Origin Analysis Action */}
                      <button 
                        onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "AI_DETECTION")}
                        disabled={triggerAiDetectionMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                        className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-black/40 hover:bg-white/5 hover:border-emerald-500/50 transition-all text-left group disabled:opacity-50 relative"
                        title={!selectedEvidenceItem.mime_type.startsWith("image/") ? "AI detection is only supported for image formats" : ""}
                      >
                        <div className="w-12 h-12 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shrink-0 group-hover:scale-105 transition-transform">
                          {triggerAiDetectionMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : <Cpu className="w-6 h-6" />}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">AI Origin Analysis</p>
                          <p className="text-xs text-white/50 mt-1">Check for C2PA signatures and generative AI metadata.</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center mt-8">
                 <ImageOff className="w-12 h-12 text-white/20 mb-4" />
                 <p className="text-sm font-medium text-white/50">Select an evidence file from the repository to view details and run analysis.</p>
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: Analysis History & Audit Trail */}
        <aside className="w-80 shrink-0 bg-black/40 border-l border-white/10 flex flex-col z-30 shadow-2xl">
          <div className="p-4 border-b border-white/10 bg-white/5">
            <h3 className="text-xs font-bold text-white/70 uppercase tracking-widest">
              {selectedEvidenceItem ? "Analysis History" : "Case Audit Log"}
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 bg-black/20">
            {selectedEvidenceItem ? (
              <AnalysisHistory
                caseId={id!}
                evidenceId={selectedEvidenceItem.id}
                onViewAnalysis={(analysisId, type) => {
                  setSelectedAnalysisId(analysisId);
                  setSelectedAnalysisType(type);
                  setIsAnalysisModalOpen(true);
                }}
              />
            ) : (
              <ChainOfCustodyTimeline caseId={id!} />
            )}
          </div>
        </aside>

      </main>

      {/* Analysis Modal */}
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
