import { useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { casesApi } from "@/api/cases";
import { evidenceApi } from "@/api/evidence";
import { Evidence } from "@/types";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, UploadCloud, FileText, Trash2, Loader2, AlertCircle, HardDrive, FolderOpen, CheckCircle, XCircle, AlertTriangle } from "lucide-react";

const formatBytes = (bytes: number, decimals = 2) => {
  if (!+bytes) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["case", id],
    queryFn: () => casesApi.get(id!),
  });

  const { data: evidence, isLoading: evidenceLoading } = useQuery({
    queryKey: ["evidence", id],
    queryFn: () => evidenceApi.list(id!),
  });

  const deleteMutation = useMutation({
    mutationFn: evidenceApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evidence", id] });
    }
  });

  const processQueue = async (queue: UploadQueueItem[]) => {
    if (!id) return;
    setIsUploading(true);
    
    // Process sequentially
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status !== "pending") continue;
      
      if (item.file.size > 100 * 1024 * 1024) {
        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "error", error: "File exceeds 100MB limit" } : q));
        continue;
      }
      
      setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "uploading", progress: 0 } : q));
      
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await evidenceApi.upload(id, item.file, (progressEvent: any) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || item.file.size));
          setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, progress: percentCompleted } : q));
        }, item.metadata);
        
        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "success", progress: 100 } : q));
        queryClient.invalidateQueries({ queryKey: ["evidence", id] });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        if (err.response?.status === 409 && err.response?.data?.detail?.code === "DUPLICATE_EVIDENCE") {
          setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "duplicate", error: "Duplicate evidence already exists" } : q));
        } else {
          const errMsg = err.response?.data?.detail || "Upload failed";
          // Unpack nested detail if it's a dict (fallback)
          const finalMsg = typeof errMsg === 'object' ? (errMsg.message || JSON.stringify(errMsg)) : errMsg;
          setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "error", error: finalMsg } : q));
        }
      }
    }
    
    setIsUploading(false);
  };

  const handleFilesSelected = (files: FileList | File[]) => {
    const batchId = crypto.randomUUID();
    const newQueueItems: UploadQueueItem[] = Array.from(files).map(file => {
      // file.webkitRelativePath is populated if a directory was selected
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

    setUploadQueue(prev => {
      const next = [...prev, ...newQueueItems];
      if (!isUploading) {
        // Start processing if not already
        setTimeout(() => processQueue(next), 0);
      }
      return next;
    });
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
    }
    if (e.target) e.target.value = '';
  };

  // Drag and drop handlers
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

    // Simple recursive traversal for drag-and-drop folders (using webkitGetAsEntry)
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
      setUploadQueue(prev => {
        const next = [...prev, ...extractedFiles];
        if (!isUploading) setTimeout(() => processQueue(next), 0);
        return next;
      });
    }
  };

  const clearQueue = () => {
    setUploadQueue(prev => prev.filter(q => q.status === "pending" || q.status === "uploading"));
  };

  if (caseLoading) {
    return <div className="flex justify-center p-20"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }

  if (!caseData) {
    return <div className="text-center text-destructive p-20"><AlertCircle className="w-12 h-12 mx-auto mb-4" />Case not found</div>;
  }

  // Calculate overall progress
  const totalBytes = uploadQueue.reduce((acc, q) => acc + q.file.size, 0);
  const uploadedBytes = uploadQueue.reduce((acc, q) => {
    if (q.status === "success") return acc + q.file.size;
    if (q.status === "uploading") return acc + (q.file.size * (q.progress / 100));
    return acc;
  }, 0);
  const overallProgress = totalBytes > 0 ? Math.round((uploadedBytes / totalBytes) * 100) : 0;
  
  // Group evidence by original folder
  const groupedEvidence = evidence?.reduce((acc: Record<string, Evidence[]>, item: Evidence) => {
    const key = item.original_folder_path || "Root Files";
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/cases"><ArrowLeft className="w-4 h-4" /></Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{caseData.case_number}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-secondary text-foreground border-border">{caseData.status}</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-primary/20 text-primary border-primary/30">{caseData.priority}</span>
            </div>
            <p className="text-muted-foreground mt-1">{caseData.title}</p>
          </div>
        </div>
        <Button asChild variant="outline">
          <Link to={`/cases/${id}/edit`}><Edit className="w-4 h-4 mr-2" />Edit Case</Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Case Description</h2>
            <p className="text-muted-foreground whitespace-pre-wrap">{caseData.description}</p>
          </div>

          <div 
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-card border-2 rounded-xl shadow-sm overflow-hidden transition-colors ${
              isDragging ? "border-primary bg-primary/5 border-dashed" : "border-border border-solid"
            }`}
          >
            <div className="p-6 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Digital Evidence</h2>
                <p className="text-sm text-muted-foreground">Files associated with this investigation</p>
              </div>
              
              <div className="flex items-center gap-2">
                <input 
                  type="file" 
                  multiple
                  ref={fileInputRef} 
                  onChange={handleFileInputChange}
                  className="hidden" 
                />
                <input 
                  type="file" 
                  // @ts-expect-error React types don't officially support webkitdirectory yet
                  webkitdirectory="true"
                  directory="true"
                  multiple
                  ref={folderInputRef} 
                  onChange={handleFileInputChange}
                  className="hidden" 
                />
                <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading} variant="secondary">
                  <UploadCloud className="w-4 h-4 mr-2" />
                  Files
                </Button>
                <Button onClick={() => folderInputRef.current?.click()} disabled={isUploading}>
                  <FolderOpen className="w-4 h-4 mr-2" />
                  Folder
                </Button>
              </div>
            </div>

            {uploadQueue.length > 0 && (
              <div className="px-6 py-4 bg-secondary/30 border-b border-border space-y-4 max-h-64 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Batch Upload Queue</h3>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground font-medium">{overallProgress}% Overall</span>
                    {!isUploading && (
                      <Button variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={clearQueue}>
                        Clear Completed
                      </Button>
                    )}
                  </div>
                </div>
                
                <div className="w-full bg-secondary rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${overallProgress}%` }}></div>
                </div>
                
                <div className="space-y-2 mt-4">
                  {uploadQueue.map(item => (
                    <div key={item.id} className="text-sm flex items-center justify-between bg-background p-2 rounded border border-border">
                      <div className="flex items-center gap-2 overflow-hidden">
                        {item.status === "success" ? <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" /> : 
                         item.status === "duplicate" ? <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" /> :
                         item.status === "error" ? <XCircle className="w-4 h-4 text-destructive shrink-0" /> :
                         <Loader2 className={`w-4 h-4 text-muted-foreground shrink-0 ${item.status === 'uploading' ? 'animate-spin' : ''}`} />}
                        <span className="truncate text-xs font-mono">{item.metadata.relative_path || item.file.name}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {item.status === "error" && <span className="text-xs text-destructive truncate max-w-[150px]">{item.error}</span>}
                        {item.status === "duplicate" && <span className="text-xs text-amber-500 truncate max-w-[200px]">{item.error}</span>}
                        {item.status === "uploading" && <span className="text-xs text-muted-foreground">{item.progress}%</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-border">
              {evidenceLoading ? (
                <div className="p-8 text-center text-muted-foreground animate-pulse">Loading evidence...</div>
              ) : evidence?.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center">
                  <HardDrive className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
                  <h3 className="text-lg font-medium">No evidence uploaded</h3>
                  <p className="text-sm text-muted-foreground mt-1">Drag and drop files or folders here. SHA256 hashes are generated automatically.</p>
                </div>
              ) : (
                <div className="p-4 space-y-6">
                  {Object.entries(groupedEvidence || {}).map(([folderName, files]) => (
                    <div key={folderName} className="space-y-2">
                      <div className="flex items-center gap-2 px-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                        <FolderOpen className="w-4 h-4" />
                        {folderName}
                      </div>
                      <div className="bg-background rounded-lg border border-border divide-y divide-border overflow-hidden">
                        {files.map((file: Evidence) => (
                          <div key={file.id} className="p-3 hover:bg-secondary/20 transition-colors flex items-start gap-4">
                            <div className="bg-primary/10 p-2 rounded-lg shrink-0">
                              <FileText className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-4">
                                <h4 className="font-semibold text-sm truncate">{file.relative_path || file.original_filename}</h4>
                                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">{formatBytes(file.file_size)}</span>
                              </div>
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 mt-1 text-xs text-muted-foreground">
                                <span><span className="font-medium text-foreground/70">Type:</span> {file.mime_type}</span>
                                <span><span className="font-medium text-foreground/70">Date:</span> {format(new Date(file.uploaded_at), 'MMM dd, yyyy HH:mm')}</span>
                              </div>
                              <div className="mt-2 bg-secondary/50 border border-border/50 rounded p-1.5 text-[10px] font-mono break-all text-muted-foreground">
                                <span className="text-foreground/50 select-none">SHA256: </span>
                                {file.file_hash}
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 -mt-1"
                              onClick={() => {
                                if (confirm('Are you sure you want to delete this evidence? This cannot be undone.')) {
                                  deleteMutation.mutate(file.id);
                                }
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Metadata</h2>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Created</p>
                <p className="text-sm font-medium mt-1">{format(new Date(caseData.created_at), 'MMM dd, yyyy HH:mm')}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Last Updated</p>
                <p className="text-sm font-medium mt-1">{format(new Date(caseData.updated_at), 'MMM dd, yyyy HH:mm')}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Created By</p>
                <p className="text-sm font-medium font-mono mt-1 text-primary">{caseData.created_by}</p>
              </div>
              {caseData.assigned_to && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Assigned Analyst</p>
                  <p className="text-sm font-medium font-mono mt-1 text-emerald-500">{caseData.assigned_to}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
