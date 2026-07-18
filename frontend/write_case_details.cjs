const fs = require('fs');

const code = `import { useState, useRef, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { evidenceApi } from "@/api/evidence";
import { analysisApi } from "@/api/analysis";
import { Evidence } from "@/types";
import { AnalysisType } from "@/types/analysis";
import { EvidenceAnalysisModal } from "@/components/evidence/EvidenceAnalysisModal";
import { Loader2, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { AnalysisHistory } from "@/components/evidence/AnalysisHistory";

const formatBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return \`\${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} \${sizes[i]}\`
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
  const folderInputRef = useRef<HTMLInputElement>(null);
  
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedEvidenceItem, setSelectedEvidenceItem] = useState<Evidence | null>(null);

  // Modal State
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
  const [selectedAnalysisType, setSelectedAnalysisType] = useState<AnalysisType>("EXIF");
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | undefined>(undefined);

  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["case", id],
    queryFn: () => casesApi.get(id!),
  });

  const { data: evidence, isLoading: evidenceLoading } = useQuery({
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

  const handleRunAnalysis = async (evidenceId: string, type: AnalysisType) => {
    try {
      let result;
      if (type === "EXIF") {
        result = await triggerExifMutation.mutateAsync(evidenceId);
      } else {
        result = await triggerElaMutation.mutateAsync(evidenceId);
      }
      
      setSelectedEvidenceId(evidenceId);
      setSelectedAnalysisType(type);
      setSelectedAnalysisId(result.id);
      setIsAnalysisModalOpen(true);
    } catch (err) {
      console.error(\`Failed to trigger \${type} analysis:\`, err);
      alert(\`Failed to trigger \${type} analysis. Please check console for details.\`);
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
        await evidenceApi.upload(id, item.file, (progressEvent: any) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || item.file.size));
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, progress: percentCompleted } : q));
        }, item.metadata);
        
        setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "success", progress: 100 } : q));
        queryClient.invalidateQueries({ queryKey: ["evidence", id] });
      } catch (err: any) {
        if (err.response?.status === 409 && err.response?.data?.detail?.code === "DUPLICATE_EVIDENCE") {
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "duplicate", error: "This exact file already exists in this case." } : q));
          setTimeout(() => {
            setUploadQueue(prev => prev.filter(q => q.id !== item.id));
          }, 4000);
        } else {
          const errMsg = JSON.stringify(err.response?.data) || err.message || "Upload failed";
          const finalMsg = typeof errMsg === 'object' ? (errMsg.message || JSON.stringify(errMsg)) : errMsg;
          setUploadQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: "error", error: finalMsg } : q));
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
        processQueue(uploadQueue);
      }
    }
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
    return <div className="flex justify-center p-20"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }

  if (!caseData) {
    return <div className="text-center text-destructive p-20">Case not found</div>;
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative animate-in fade-in duration-500">
      <style>{\`
        @keyframes scan {
            0% { top: 0; }
            50% { top: 100%; }
            100% { top: 0; }
        }
        .glow-active:hover {
            box-shadow: 0 0 12px 0 rgba(0, 229, 255, 0.15);
        }
        .no-scrollbar::-webkit-scrollbar {
            display: none;
        }
        .no-scrollbar {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
      \`}</style>

      {/* TopAppBar */}
      <header className="bg-surface/85 backdrop-blur-xl text-primary font-headline-md text-headline-md font-body-md text-body-md shadow-sm border-b border-outline-variant/10 fixed top-0 right-0 left-0 md:left-60 z-50 flex justify-between items-center px-margin-md h-16">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="font-label-caps text-label-caps text-on-surface-variant border border-outline-variant/30 px-2 py-0.5 rounded">
              {caseData.case_number}
            </span>
            <h2 className="font-headline-md text-headline-md text-on-surface text-lg truncate max-w-[200px] md:max-w-md">{caseData.title}</h2>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded border border-secondary text-secondary hover:bg-secondary/10 transition-colors font-label-caps text-label-caps">
            <span className="material-symbols-outlined text-[16px]">description</span>
            Export Report
          </button>
          
          <div className="h-6 w-px bg-outline-variant/30 mx-2 hidden md:block"></div>
          
          <div className="flex items-center gap-2 text-on-surface-variant">
            <button className="hover:text-primary transition-all p-1">
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <button className="hover:text-primary transition-all p-1 hidden sm:block">
              <span className="material-symbols-outlined">shield</span>
            </button>
            <button className="hover:text-primary transition-all p-1 hidden sm:block">
              <span className="material-symbols-outlined">help</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 mt-16 p-margin-sm md:p-margin-md overflow-hidden flex flex-col gap-4">
        {/* Dashboard Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
          
          {/* Left Column: Evidence Queue */}
          <div className="lg:col-span-3 flex flex-col gap-4 min-h-0">
            <div 
              className={\`bg-surface-container flex-1 rounded-lg border-t border-primary/50 flex flex-col overflow-hidden transition-colors \${isDragging ? "border border-primary border-dashed bg-primary/5" : "border border-outline-variant/20"}\`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="p-3 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-high/50">
                <h3 className="font-label-caps text-label-caps text-on-surface">EVIDENCE QUEUE</h3>
                <span className="bg-surface-container-highest px-2 py-0.5 rounded text-xs font-code-sm text-primary">
                  {evidence?.length || 0} ITEMS
                </span>
              </div>
              
              <div className="p-3 flex-1 overflow-y-auto no-scrollbar space-y-2">
                {uploadQueue.map(item => (
                  <div key={item.id} className="p-3 rounded bg-surface border border-outline-variant/10 flex items-start gap-3">
                    <div className="w-10 h-10 bg-surface-container-highest rounded border border-outline-variant/30 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {item.status === "success" ? <CheckCircle className="w-5 h-5 text-emerald-500" /> : 
                       item.status === "duplicate" ? <AlertTriangle className="w-5 h-5 text-amber-500" /> :
                       item.status === "error" ? <XCircle className="w-5 h-5 text-destructive" /> :
                       <Loader2 className={\`w-5 h-5 text-muted-foreground \${item.status === 'uploading' ? 'animate-spin' : ''}\`} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-code-sm text-code-sm text-on-surface truncate">{item.metadata.relative_path || item.file.name}</p>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {item.status === "uploading" ? \`\${item.progress}% uploading\` : item.status === "error" ? <span className="text-destructive truncate inline-block max-w-[150px]">{item.error}</span> : item.status === "duplicate" ? <span className="text-amber-500">Duplicate</span> : item.status === "success" ? "Complete" : "Pending"}
                      </p>
                    </div>
                  </div>
                ))}
                
                {evidenceLoading ? (
                  <div className="p-4 text-center text-muted-foreground animate-pulse text-sm">Loading evidence...</div>
                ) : evidence?.length === 0 && uploadQueue.length === 0 ? (
                  <div className="p-8 text-center text-on-surface-variant text-sm">
                    Drag and drop files here to upload evidence.
                  </div>
                ) : (
                  evidence?.map((file: Evidence) => (
                    <div 
                      key={file.id} 
                      onClick={() => setSelectedEvidenceItem(file)}
                      className={\`p-3 rounded bg-surface border hover:border-outline-variant/30 flex items-start gap-3 cursor-pointer transition-colors \${selectedEvidenceItem?.id === file.id ? 'border-primary/50' : 'border-outline-variant/10'}\`}
                    >
                      <div className="w-10 h-10 bg-surface-container-highest rounded border border-outline-variant/30 overflow-hidden flex-shrink-0 flex items-center justify-center text-on-surface-variant">
                        <span className="material-symbols-outlined text-[20px]">
                          {file.mime_type.startsWith('image/') ? 'image' : 
                           file.mime_type.startsWith('video/') ? 'videocam' : 'description'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className={\`font-code-sm text-code-sm truncate \${selectedEvidenceItem?.id === file.id ? 'text-primary' : 'text-on-surface'}\`}>
                            {file.relative_path || file.original_filename}
                          </p>
                          {selectedEvidenceItem?.id === file.id && (
                            <span className="w-2 h-2 rounded-full bg-primary mt-1 shadow-[0_0_8px_rgba(0,229,255,0.8)] shrink-0"></span>
                          )}
                        </div>
                        <p className="text-[10px] text-on-surface-variant mt-1 truncate">
                          {formatBytes(file.file_size)} • {file.mime_type}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="p-3 border-t border-outline-variant/10 bg-surface-container-high/30">
                <input 
                  type="file" 
                  multiple
                  ref={fileInputRef} 
                  onChange={handleFileInputChange}
                  className="hidden" 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full py-2 border border-dashed border-outline-variant/50 text-on-surface-variant rounded hover:text-primary hover:border-primary/50 transition-colors font-label-caps text-label-caps flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[16px]">upload</span>
                  UPLOAD EVIDENCE
                </button>
              </div>
            </div>
          </div>
          
          {/* Center Column: Visualizer */}
          <div className="lg:col-span-6 flex flex-col gap-4 min-h-0">
            <div className="bg-surface-container flex-1 rounded-lg border border-outline-variant/20 flex flex-col overflow-hidden relative">
              {/* Toolbar */}
              <div className="absolute top-0 left-0 right-0 p-3 flex justify-between items-center z-10 bg-gradient-to-b from-surface-container/90 to-transparent">
                <div className="flex items-center gap-2 bg-surface-container-high/80 backdrop-blur rounded p-1 border border-outline-variant/20">
                  <button className="px-3 py-1 rounded bg-surface-variant text-on-surface font-label-caps text-label-caps text-xs">VIEW</button>
                  {selectedEvidenceItem && ["image/jpeg", "image/jpg"].includes(selectedEvidenceItem.mime_type.toLowerCase()) && (
                    <button 
                      className="px-3 py-1 rounded text-primary hover:text-primary-container font-label-caps text-label-caps text-xs flex items-center gap-1"
                      onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "ELA")}
                    >
                      <span className="material-symbols-outlined text-[14px]">play_arrow</span> RUN ELA
                    </button>
                  )}
                  {selectedEvidenceItem && (
                    <button 
                      className="px-3 py-1 rounded text-primary hover:text-primary-container font-label-caps text-label-caps text-xs flex items-center gap-1"
                      onClick={() => handleRunAnalysis(selectedEvidenceItem.id, "EXIF")}
                    >
                      <span className="material-symbols-outlined text-[14px]">play_arrow</span> RUN EXIF
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 bg-surface-container-high/80 backdrop-blur rounded p-1 border border-outline-variant/20">
                  <button className="p-1 text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[20px]">zoom_in</span></button>
                  <button className="p-1 text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[20px]">zoom_out</span></button>
                </div>
              </div>
              
              {/* Image Viewer Area */}
              <div className="flex-1 bg-surface-container-lowest relative overflow-hidden flex items-center justify-center group">
                {selectedEvidenceItem ? (
                  <>
                    <img 
                      className="max-w-full max-h-full object-contain z-0" 
                      src={\`/api/v1/evidence/\${selectedEvidenceItem.id}/download?case_id=\${id}\`} 
                      alt={selectedEvidenceItem.original_filename}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                        (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                    <div className="hidden flex flex-col items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[48px] mb-2">description</span>
                      <p className="font-code-sm">{selectedEvidenceItem.original_filename}</p>
                      <p className="text-xs mt-1">Preview not available for this file type</p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-outline-variant/50">
                    <span className="material-symbols-outlined text-[64px] mb-4">image</span>
                    <p className="font-label-caps text-label-caps">SELECT EVIDENCE TO VIEW</p>
                  </div>
                )}
                {/* Scanner line animation */}
                {selectedEvidenceItem && (
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/80 shadow-[0_0_10px_rgba(0,229,255,1)] z-10 opacity-50 hidden group-hover:block" style={{animation: "scan 3s linear infinite"}}></div>
                )}
              </div>
              
              {/* Timeline / Findings */}
              <div className="h-32 border-t border-outline-variant/20 bg-surface-container p-3 flex flex-col">
                <h3 className="font-label-caps text-label-caps text-on-surface mb-2">ANALYSIS HISTORY</h3>
                <div className="flex-1 overflow-y-auto no-scrollbar pt-2">
                  {selectedEvidenceItem ? (
                    <AnalysisHistory 
                      caseId={id!} 
                      evidenceId={selectedEvidenceItem.id} 
                      onViewAnalysis={(analysisId: string, type: AnalysisType) => {
                        setSelectedEvidenceId(selectedEvidenceItem.id);
                        setSelectedAnalysisType(type);
                        setSelectedAnalysisId(analysisId);
                        setIsAnalysisModalOpen(true);
                      }} 
                    />
                  ) : (
                    <p className="text-xs text-on-surface-variant">Select an evidence item to view its analysis history.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Right Column: Inspector */}
          <div className="lg:col-span-3 flex flex-col gap-4 min-h-0">
            {/* Authenticity Score (Placeholder matching design) */}
            <div className="bg-surface-container rounded-lg border-t border-secondary border-x border-b border-outline-variant/20 p-4">
              <h3 className="font-label-caps text-label-caps text-on-surface mb-4">AUTHENTICITY INDEX</h3>
              <div className="flex items-center justify-between">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path className="text-surface-container-highest" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="100, 100" strokeWidth="3"></path>
                    <path className="text-secondary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="0, 100" strokeWidth="3"></path>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-xl font-bold font-code-sm text-secondary">N/A</span>
                  </div>
                </div>
                <div className="space-y-2 text-right">
                  <div className="flex items-center justify-end gap-2 text-sm">
                    <span className="text-on-surface-variant">Status:</span>
                    <span className="font-code-sm text-on-surface">Unanalyzed</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 text-sm">
                    <span className="text-on-surface-variant">Metadata:</span>
                    <span className="font-code-sm text-on-surface">-</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Metadata Panel */}
            <div className="bg-surface-container flex-1 rounded-lg border border-outline-variant/20 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-outline-variant/10 bg-surface-container-high/50 flex justify-between items-center">
                <h3 className="font-label-caps text-label-caps text-on-surface">FILE METADATA</h3>
                <button className="text-on-surface-variant hover:text-primary"><span className="material-symbols-outlined text-[16px]">content_copy</span></button>
              </div>
              <div className="p-4 flex-1 overflow-y-auto no-scrollbar font-code-sm text-sm space-y-3">
                {selectedEvidenceItem ? (
                  <>
                    <div className="grid grid-cols-3 gap-2 border-b border-outline-variant/10 pb-2">
                      <span className="col-span-1 text-on-surface-variant">Name:</span>
                      <span className="col-span-2 text-on-surface truncate" title={selectedEvidenceItem.original_filename}>{selectedEvidenceItem.original_filename}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 border-b border-outline-variant/10 pb-2">
                      <span className="col-span-1 text-on-surface-variant">Size:</span>
                      <span className="col-span-2 text-on-surface truncate">{formatBytes(selectedEvidenceItem.file_size)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 border-b border-outline-variant/10 pb-2">
                      <span className="col-span-1 text-on-surface-variant">Type:</span>
                      <span className="col-span-2 text-on-surface truncate">{selectedEvidenceItem.mime_type}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 border-b border-outline-variant/10 pb-2">
                      <span className="col-span-1 text-on-surface-variant">Date:</span>
                      <span className="col-span-2 text-on-surface truncate">{format(new Date(selectedEvidenceItem.uploaded_at), 'yyyy-MM-dd HH:mm:ss')}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 border-b border-outline-variant/10 pb-2">
                      <span className="col-span-1 text-on-surface-variant">SHA-256:</span>
                      <span className="col-span-2 text-primary truncate cursor-pointer hover:underline" title={selectedEvidenceItem.file_hash}>
                        {selectedEvidenceItem.file_hash.substring(0, 16)}...
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-on-surface-variant text-center mt-10">Select evidence to view metadata</p>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Bottom Log Console */}
        <div className="h-40 bg-surface-container rounded-lg border border-outline-variant/20 flex flex-col overflow-hidden shrink-0">
          <div className="p-2 border-b border-outline-variant/10 bg-surface-container-lowest flex gap-4 font-label-caps text-label-caps text-on-surface-variant">
            <button className="text-primary border-b-2 border-primary pb-1">PROCESS LOG</button>
            <button className="hover:text-on-surface pb-1">CASE DETAILS</button>
          </div>
          <div className="p-3 font-code-sm text-xs space-y-1 overflow-y-auto no-scrollbar flex-1 bg-[#0c0e11]">
            <div className="flex gap-3 text-on-surface-variant">
              <span className="text-outline">{format(new Date(caseData.created_at), 'HH:mm:ss')}</span>
              <span>[SYSTEM] Case Created: {caseData.case_number} - {caseData.title}</span>
            </div>
            <div className="flex gap-3 text-on-surface-variant">
              <span className="text-outline">{format(new Date(caseData.updated_at), 'HH:mm:ss')}</span>
              <span>[SYSTEM] Description: {caseData.description}</span>
            </div>
            {evidence?.map((file: Evidence) => (
              <div key={file.id} className="flex gap-3 text-secondary">
                <span className="text-outline">{format(new Date(file.uploaded_at), 'HH:mm:ss')}</span>
                <span>[I/O] Loaded evidence: {file.relative_path || file.original_filename} ({formatBytes(file.file_size)})</span>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Preserve Modal functionality */}
      <EvidenceAnalysisModal 
        key={isAnalysisModalOpen ? \`\${selectedEvidenceId}-\${selectedAnalysisId || 'new'}\` : 'closed'}
        isOpen={isAnalysisModalOpen}
        onClose={() => {
          setIsAnalysisModalOpen(false);
          setSelectedAnalysisId(undefined);
        }}
        caseId={id!}
        evidenceId={selectedEvidenceId!}
        analysisType={selectedAnalysisType}
        initialAnalysisId={selectedAnalysisId}
      />
    </div>
  );
}
`;

fs.writeFileSync('d:/CDX/frontend/src/pages/CaseDetailsPage.tsx', code);
