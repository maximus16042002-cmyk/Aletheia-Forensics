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
import { formatAnalystName } from "@/lib/utils";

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
    return <div className="absolute inset-0 flex items-center justify-center bg-surface-container-lowest"><span className="material-symbols-outlined animate-spin text-on-surface-variant">progress_activity</span></div>;
  }
  
  if (!url || isError || hasError) {
    return <button type="button" onClick={() => { setHasError(false); queryClient.invalidateQueries({ queryKey: ["evidenceUrl", evidenceId] }); }} className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"><span className="material-symbols-outlined">image_not_supported</span><span className="font-label-xs text-label-xs">Retry preview</span></button>;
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
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "error", error: "Upload failed" } : q));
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
    return <div className="flex justify-center items-center h-screen"><span className="material-symbols-outlined text-4xl text-primary animate-spin">progress_activity</span></div>;
  }
  if (!caseData) return <div className="p-20 text-error text-center">Case not found</div>;

  return (
    <div className="bg-background text-on-surface h-screen w-screen overflow-hidden flex flex-col font-body-md text-body-md selection:bg-primary-container/30 animate-fade-in">
      
      {/* ── Workspace Context Header ── */}
      <header className="h-[64px] shrink-0 w-full flex items-center justify-between px-lg bg-surface-dim/90 backdrop-blur-xl border-b border-white/5 z-50">
        <div className="flex items-center gap-md">
          <button onClick={() => navigate('/cases')} className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-white/5 transition-colors duration-200 text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="h-6 w-[1px] bg-white/10 mx-sm"></div>
          <div className="flex items-center gap-sm font-technical-sm text-technical-sm text-on-surface-variant">
            <span onClick={() => navigate('/cases')} className="hover:text-primary cursor-pointer transition-colors duration-200">Cases</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            <span className="text-on-surface font-headline-md text-headline-md tracking-tight">{caseData.title}</span>
          </div>
          <div className="ml-sm px-2 py-1 rounded bg-secondary-container/20 border border-secondary-container/30 flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-secondary shadow-[0_0_8px_rgba(201,191,255,0.5)]"></div>
            <span className="font-label-xs text-label-xs text-secondary uppercase tracking-widest">{caseData.case_number}</span>
          </div>
          <div className="ml-md pl-md border-l border-white/10 hidden md:flex items-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px]">person</span>
            <span className="font-technical-sm text-technical-sm">{formatAnalystName(caseData.assigned_to)}</span>
          </div>
          
          <div className="ml-auto flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => reportMutation.mutate()}
              disabled={reportMutation.isPending}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-fixed transition-colors disabled:opacity-50 font-technical-sm text-technical-sm"
            >
              <span className={`material-symbols-outlined text-[18px] ${reportMutation.isPending ? "animate-spin" : ""}`}>{reportMutation.isPending ? "progress_activity" : "picture_as_pdf"}</span>
              {reportMutation.isPending ? "Generating…" : "Generate Report"}
            </button>
            {caseData.status === 'Archived' && (
              <span className="px-2 py-1 mr-2 rounded bg-surface-container border border-white/10 text-on-surface-variant font-technical-sm text-[12px] uppercase">
                Archived
              </span>
            )}
            <button 
              onClick={() => setIsActionsOpen(!isActionsOpen)}
              className="px-3 py-1.5 rounded bg-surface-container border border-white/10 text-on-surface-variant hover:text-on-surface hover:bg-white/5 transition-colors flex items-center gap-2 font-technical-sm text-technical-sm"
            >
              <span className="material-symbols-outlined text-[18px]">settings</span>
              Case Actions
              <span className="material-symbols-outlined text-[18px]">expand_more</span>
            </button>

            {isActionsOpen && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-surface-container-high border border-white/10 rounded-lg shadow-xl overflow-hidden z-[100] py-1 font-technical-sm text-technical-sm">
                
                {caseData.status !== 'Archived' ? (
                  <button onClick={() => { setIsActionsOpen(false); archiveCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/5 text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px]">archive</span> Archive Case
                  </button>
                ) : (
                  <button onClick={() => { setIsActionsOpen(false); restoreCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/5 text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px]">unarchive</span> Restore Case
                  </button>
                )}

                <button onClick={() => { setIsActionsOpen(false); duplicateCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/5 text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">content_copy</span> Duplicate Case
                </button>
                
                <button onClick={() => { setIsActionsOpen(false); exportCaseMutation.mutate(); }} className="w-full text-left px-4 py-2 hover:bg-white/5 text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]">download</span> Export as JSON
                </button>
                
                <div className="h-px bg-white/10 my-1"></div>
                
                <button 
                  onClick={() => {
                    setIsActionsOpen(false);
                    if (window.confirm("Are you sure you want to permanently delete this case? This will delete all evidence, analysis history, and files.")) {
                      deleteCaseMutation.mutate();
                    }
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-error/10 text-error flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[16px]">delete_forever</span> Delete Case
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── 3-Pane Layout ── */}
      <main className="flex-1 flex overflow-hidden w-full relative">
        
        {/* Left Sidebar: Evidence Repository */}
        <aside className="w-[280px] shrink-0 bg-surface border-r border-white/5 flex flex-col z-30">
          <div className="p-md flex items-center justify-between border-b border-white/5 shrink-0">
            <h2 className="font-technical-sm text-technical-sm text-on-surface-variant tracking-wider uppercase">Repository</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-sm">
            <ul className="space-y-[2px] font-technical-sm text-technical-sm">
              <li>
                <div className="flex items-center gap-2 px-2 py-[6px] rounded bg-white/5 text-on-surface border border-white/5">
                  <span className="material-symbols-outlined text-[18px] text-primary" style={{fontVariationSettings: "'FILL' 1"}}>folder_open</span>
                  <span className="truncate flex-1">Root Evidence</span>
                  <span className="font-mono-data text-mono-data text-on-surface-variant">{evidence?.length ?? 0}</span>
                </div>
                <ul className="pl-4 mt-[2px] border-l border-white/5 ml-[11px] space-y-[2px]">
                  {evidence?.map((file: Evidence) => (
                    <li key={file.id}>
                      <div 
                        onClick={() => setSelectedEvidenceItem(file)}
                        className={`flex items-center gap-2 px-2 py-[6px] rounded cursor-pointer transition-colors group ${selectedEvidenceItem?.id === file.id ? 'bg-primary-container/10 text-primary border-l-2 border-primary' : 'hover:bg-white/5 text-on-surface-variant hover:text-on-surface'}`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {file.mime_type.startsWith('image/') ? 'image' : 'description'}
                        </span>
                        <span className="truncate flex-1">{file.relative_path || file.original_filename}</span>
                      </div>
                    </li>
                  ))}
                  {evidence?.length === 0 && (
                     <li className="px-2 py-[6px] text-on-surface-variant/50 italic text-[12px]">No evidence found</li>
                  )}
                </ul>
              </li>
            </ul>
          </div>
        </aside>

        {/* Main Canvas: Evidence Browser */}
        <section className="flex-1 bg-background flex flex-col min-w-0 relative">
          <div className="flex-1 overflow-y-auto p-lg flex flex-col gap-xl" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            
            {/* Upload Queue View */}
            {uploadQueue.length > 0 && (
              <div className="mb-4">
                <h3 className="font-technical-sm text-technical-sm text-on-surface mb-2">Upload Queue</h3>
                <div className="space-y-2">
                  {uploadQueue.map(item => (
                    <div key={item.id} className="p-3 bg-surface border border-white/5 rounded-lg flex items-center gap-3">
                      {item.status === 'success' ? <span className="material-symbols-outlined text-[#10b981]">check_circle</span> :
                       item.status === 'error' ? <span className="material-symbols-outlined text-error">cancel</span> :
                       item.status === 'duplicate' ? <span className="material-symbols-outlined text-tertiary">warning</span> :
                       <span className="material-symbols-outlined text-on-surface-variant animate-spin">progress_activity</span>}
                      <div className="flex-1 min-w-0">
                        <p className="font-technical-sm text-technical-sm text-on-surface truncate">{item.file.name}</p>
                        {item.status === 'uploading' && <div className="h-1 bg-surface-container-high rounded-full overflow-hidden mt-1"><div className="h-full bg-primary" style={{width: `${item.progress}%`}}></div></div>}
                        {item.error && <p className="font-label-xs text-label-xs text-error mt-1">{item.error}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Drag & Drop Zone */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`w-full h-[120px] rounded-xl border-2 border-dashed bg-surface-container-lowest/50 flex flex-col items-center justify-center gap-2 transition-all duration-300 cursor-pointer group ${isDragging ? 'border-primary bg-primary/10 scale-[1.02]' : 'border-white/10 hover:border-primary/40 hover:bg-primary/5'}`}
            >
              <input type="file" multiple ref={fileInputRef} onChange={handleFileInputChange} className="hidden" />
              <div className="w-10 h-10 rounded-full bg-surface-container border border-white/5 flex items-center justify-center group-hover:scale-110 group-hover:bg-primary/10 transition-all duration-300">
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">cloud_upload</span>
              </div>
              <div className="text-center">
                <p className="font-body-md text-body-md text-on-surface"><span className="text-primary font-bold">Click to upload files</span> or drag and drop</p>
                <p className="font-technical-sm text-technical-sm text-on-surface-variant mt-1">Images, Documents, PCAP, Hex Dumps (Max 100MB/file)</p>
              </div>
            </div>

            {/* Evidence Detail / Analysis Action Area */}
            {selectedEvidenceItem ? (
              <div className="bg-surface border border-white/5 rounded-xl p-md">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="font-headline-md text-headline-md text-on-surface">{selectedEvidenceItem.original_filename}</h3>
                    <p className="font-technical-sm text-technical-sm text-on-surface-variant mt-1">
                      {formatBytes(selectedEvidenceItem.file_size)} • {selectedEvidenceItem.mime_type} • {format(new Date(selectedEvidenceItem.uploaded_at), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 mb-8">
                  <div 
                    className={`w-48 h-48 bg-surface-container-lowest rounded-lg border border-white/5 overflow-hidden flex items-center justify-center relative ${selectedEvidenceItem.mime_type.startsWith("image/") ? 'cursor-pointer group' : ''}`}
                    onClick={() => { if (selectedEvidenceItem.mime_type.startsWith("image/")) setIsPreviewOpen(true); }}
                  >
                     {selectedEvidenceItem.mime_type.startsWith("image/") ? (
                        <>
                          <EvidencePreviewImage evidenceId={selectedEvidenceItem.id} />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                             <span className="material-symbols-outlined text-white text-3xl">zoom_in</span>
                          </div>
                        </>
                     ) : (
                        <span className="material-symbols-outlined text-6xl text-on-surface-variant">description</span>
                     )}
                  </div>
                  
                  <div className="flex-1 flex flex-col gap-3 justify-center">
                    <h4 className="font-technical-sm text-technical-sm text-outline uppercase tracking-wider mb-2">Available Forensics</h4>
                    
                    {/* EXIF Action */}
                    <button 
                      onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "EXIF")}
                      disabled={triggerExifMutation.isPending}
                      className="flex items-center gap-3 p-3 rounded-lg border border-white/5 bg-surface-container hover:bg-white/5 hover:border-primary/50 transition-all text-left group disabled:opacity-50"
                    >
                      <div className="w-10 h-10 rounded bg-primary-container/20 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                        {triggerExifMutation.isPending ? <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> : <span className="material-symbols-outlined text-[20px]">image_search</span>}
                      </div>
                      <div>
                        <p className="font-technical-sm text-technical-sm text-on-surface group-hover:text-primary transition-colors">EXIF / Metadata Extraction</p>
                        <p className="font-label-xs text-label-xs text-on-surface-variant">Extract embedded metadata from file.</p>
                      </div>
                    </button>

                    {/* ELA Action */}
                    <button 
                      onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "ELA")}
                      disabled={triggerElaMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                      className="flex items-center gap-3 p-3 rounded-lg border border-white/5 bg-surface-container hover:bg-white/5 hover:border-secondary/50 transition-all text-left group disabled:opacity-50 relative"
                      title={!selectedEvidenceItem.mime_type.startsWith("image/") ? "ELA is only supported for image formats" : ""}
                    >
                      <div className="w-10 h-10 rounded bg-secondary-container/20 text-secondary flex items-center justify-center border border-secondary/20 shrink-0">
                        {triggerElaMutation.isPending ? <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> : <span className="material-symbols-outlined text-[20px]">filter_center_focus</span>}
                      </div>
                      <div>
                        <p className="font-technical-sm text-technical-sm text-on-surface group-hover:text-secondary transition-colors">Error Level Analysis (ELA)</p>
                        <p className="font-label-xs text-label-xs text-on-surface-variant">Detect digital manipulation via compression artifacts.</p>
                      </div>
                    </button>

                    {/* AI Origin Analysis Action */}
                    <button 
                      onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "AI_DETECTION")}
                      disabled={triggerAiDetectionMutation.isPending || !selectedEvidenceItem.mime_type.startsWith("image/")}
                      className="flex items-center gap-3 p-3 rounded-lg border border-white/5 bg-surface-container hover:bg-white/5 hover:border-tertiary/50 transition-all text-left group disabled:opacity-50 relative"
                      title={!selectedEvidenceItem.mime_type.startsWith("image/") ? "AI detection is only supported for image formats" : ""}
                    >
                      <div className="w-10 h-10 rounded bg-tertiary-container/20 text-tertiary flex items-center justify-center border border-tertiary/20 shrink-0">
                        {triggerAiDetectionMutation.isPending ? <span className="material-symbols-outlined animate-spin text-[20px]">progress_activity</span> : <span className="material-symbols-outlined text-[20px]">psychology</span>}
                      </div>
                      <div>
                        <p className="font-technical-sm text-technical-sm text-on-surface group-hover:text-tertiary transition-colors">AI Origin Analysis</p>
                        <p className="font-label-xs text-label-xs text-on-surface-variant">Check for C2PA signatures and generative AI metadata.</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center border-t border-white/5 mt-8 pt-8">
                 <span className="material-symbols-outlined text-4xl text-on-surface-variant/30 mb-4">image_not_supported</span>
                 <p className="font-technical-sm text-technical-sm text-on-surface-variant">Select an evidence file from the repository to view details and run analysis.</p>
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar: Analysis History */}
        {selectedEvidenceItem && (
          <aside className="w-[320px] shrink-0 bg-surface border-l border-white/5 flex flex-col z-30">
            <div className="p-md border-b border-white/5">
              <h3 className="font-technical-sm text-technical-sm text-on-surface-variant uppercase tracking-wider">Analysis History</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-md">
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
          </aside>
        )}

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
    </div>
  );
}
