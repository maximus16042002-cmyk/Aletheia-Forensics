import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { format } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  X, 
  RotateCcw, 
  Download, 
  Maximize, 
  Minimize, 
  Loader2, 
  ImageOff, 
  RefreshCw, 
  FileText, 
  Image as ImageIcon 
} from "lucide-react";
import { storageApi } from "@/api/storage";
import type { Evidence } from "@/types";

const SIGNED_URL_STALE_TIME = 50 * 60 * 1000;

function formatBytes(bytes: number, decimals = 2) {
  if (!bytes) return "0 Bytes";
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  const units = ["Bytes", "KB", "MB", "GB"];
  return `${Number((bytes / 1024 ** index).toFixed(Math.max(0, decimals)))} ${units[index]}`;
}

function isImageEvidence(evidence: Evidence) {
  return evidence.mime_type.startsWith("image/") || /\.(jpe?g|png|webp|bmp)$/i.test(evidence.original_filename);
}

type EvidenceThumbnailProps = {
  evidence: Evidence;
  index: number;
  isActive: boolean;
  onSelect: () => void;
};

function EvidenceThumbnail({ evidence, index, isActive, onSelect }: EvidenceThumbnailProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const { data: url } = useQuery({
    queryKey: ["evidenceUrl", evidence.id, evidence.storage_path],
    queryFn: () => storageApi.getEvidenceUrl(evidence.id),
    enabled: isImageEvidence(evidence),
    staleTime: SIGNED_URL_STALE_TIME,
  });

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all duration-200 cursor-pointer ${
        isActive
          ? "border-[#00dbe9] shadow-[0_0_15px_rgba(0,219,233,0.3)]"
          : "border-transparent opacity-60 hover:border-white/20 hover:opacity-100"
      }`}
      aria-label={`Preview ${evidence.original_filename}`}
    >
      {isImageEvidence(evidence) && url && !imageFailed ? (
        <img
          src={url}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          {isImageEvidence(evidence) ? (
            <ImageIcon className="w-6 h-6 text-white/40" />
          ) : (
            <FileText className="w-6 h-6 text-white/40" />
          )}
        </div>
      )}
      <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 p-1 text-center font-['JetBrains_Mono'] text-[10px] text-white">
        {index + 1}
      </span>
    </button>
  );
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  evidenceItems: Evidence[];
  initialEvidenceId: string;
};

export function EvidencePreviewModal({ isOpen, onClose, evidenceItems, initialEvidenceId }: Props) {
  const [currentId, setCurrentId] = useState(initialEvidenceId);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const currentItem = evidenceItems.find((evidence) => evidence.id === currentId);
  const currentIndex = evidenceItems.findIndex((evidence) => evidence.id === currentId);
  const isImage = currentItem ? isImageEvidence(currentItem) : false;
  const queryKey = currentItem ? ["evidenceUrl", currentItem.id, currentItem.storage_path] : ["evidenceUrl", currentId];

  const { data: url, isLoading, isError, error } = useQuery({
    queryKey,
    queryFn: () => storageApi.getEvidenceUrl(currentId),
    enabled: Boolean(currentId) && isOpen,
    staleTime: SIGNED_URL_STALE_TIME,
  });

  const selectEvidence = (evidenceId: string) => {
    setCurrentId(evidenceId);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setImageDimensions(null);
    setImageFailed(false);
    setDownloadError(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
        else onClose();
      }
      if (event.key === "ArrowRight" && currentIndex < evidenceItems.length - 1) selectEvidence(evidenceItems[currentIndex + 1].id);
      if (event.key === "ArrowLeft" && currentIndex > 0) selectEvidence(evidenceItems[currentIndex - 1].id);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, evidenceItems, isOpen, onClose]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  if (!isOpen || !currentItem) return null;

  const retryPreview = () => {
    setImageFailed(false);
    setDownloadError(null);
    queryClient.invalidateQueries({ queryKey });
  };

  const toggleFullscreen = () => {
    if (!previewRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    else previewRef.current.requestFullscreen().catch(() => undefined);
  };

  const handleDownload = async () => {
    if (!url) return;
    setDownloadError(null);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("The evidence file could not be downloaded.");
      const blobUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = currentItem.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      setDownloadError("Download failed. Refresh the evidence link and try again.");
    }
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (!isImage || imageFailed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    setDragStart({ x: event.clientX - pan.x, y: event.clientY - pan.y });
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!isDragging) return;
    setPan({ x: event.clientX - dragStart.x, y: event.clientY - dragStart.y });
  };

  const imageUnavailable = imageFailed || isError || (!isLoading && !url) || !isImage;
  const unavailableMessage = !isImage
    ? "This evidence format cannot be displayed in the image viewer."
    : isError
      ? "The secure evidence link could not be created."
      : "The image could not be loaded from secure storage.";

  return (
    <div ref={previewRef} className="fixed inset-0 z-[100] flex min-h-0 flex-col bg-black/95 backdrop-blur-xl animate-fade-in lg:flex-row text-white font-sans">
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 bg-[#111317]/80 px-6 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-white/60 transition-colors hover:bg-white/10 hover:text-white" 
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate font-['Space_Grotesk'] text-base font-bold text-white">{currentItem.original_filename}</h2>
              <p className="font-['JetBrains_Mono'] text-[11px] text-white/50">{currentIndex + 1} of {evidenceItems.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} 
              className="hidden rounded-xl px-3 py-1.5 font-['Space_Grotesk'] text-xs font-semibold text-white/70 bg-white/[0.04] border border-white/10 transition-colors hover:bg-white/10 hover:text-white sm:flex sm:items-center sm:gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button 
              type="button" 
              onClick={handleDownload} 
              disabled={!url} 
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40" 
              title="Download original" 
              aria-label="Download original"
            >
              <Download className="w-4 h-4" />
            </button>
            <button 
              type="button" 
              onClick={toggleFullscreen} 
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 text-white/70 transition-colors hover:bg-white/10 hover:text-white" 
              title="Toggle fullscreen" 
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <div
          className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden bg-[#07080a]"
          onWheel={(event) => { if (isImage) { event.preventDefault(); setZoom((value) => Math.min(Math.max(0.25, value - event.deltaY * 0.005), 8)); } }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          style={{ cursor: isImage && !imageUnavailable ? (isDragging ? "grabbing" : "grab") : "default" }}
        >
          {isLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-white/50">
              <Loader2 className="w-8 h-8 animate-spin text-[#00dbe9]" />
              <p className="font-['JetBrains_Mono'] text-xs">Loading secure evidence preview…</p>
            </div>
          )}
          {imageUnavailable ? (
            <div className="z-10 flex max-w-md flex-col items-center gap-3 px-6 text-center">
              <ImageOff className="w-12 h-12 text-white/30" />
              <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">Preview unavailable</h3>
              <p className="font-['Inter'] text-xs text-white/60">{unavailableMessage}</p>
              {error instanceof Error && <p className="font-['JetBrains_Mono'] text-[11px] text-rose-400">{error.message}</p>}
              <div className="mt-2 flex gap-2">
                <button 
                  type="button" 
                  onClick={retryPreview} 
                  className="rounded-xl bg-[#00dbe9]/20 border border-[#00dbe9]/40 px-4 py-2 font-['Space_Grotesk'] text-xs font-bold text-[#00dbe9] transition-colors hover:bg-[#00dbe9]/30 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            </div>
          ) : url ? (
            <img
              src={url}
              alt={currentItem.original_filename}
              className="max-h-[calc(100vh-14rem)] max-w-[calc(100vw-2rem)] select-none object-contain shadow-2xl transition-transform duration-75"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              onLoad={(event) => setImageDimensions({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
              onError={() => setImageFailed(true)}
              draggable={false}
            />
          ) : null}
        </div>

        {downloadError && <p className="border-t border-rose-500/20 bg-rose-500/10 px-4 py-2 font-['JetBrains_Mono'] text-xs text-rose-400">{downloadError}</p>}

        <nav className="flex h-[108px] shrink-0 items-center gap-3 overflow-x-auto border-t border-white/5 bg-[#0e1013] px-6" aria-label="Evidence navigation">
          {evidenceItems.map((item, index) => <EvidenceThumbnail key={item.id} evidence={item} index={index} isActive={item.id === currentId} onSelect={() => selectEvidence(item.id)} />)}
        </nav>
      </section>

      <aside className="max-h-[38vh] w-full shrink-0 overflow-y-auto border-t border-white/5 bg-[#111317] lg:max-h-none lg:w-80 lg:border-l lg:border-t-0 p-6 flex flex-col gap-5">
        <div className="border-b border-white/5 pb-3">
          <h3 className="font-['Space_Grotesk'] text-xs font-bold uppercase tracking-wider text-[#00dbe9]">File Intelligence</h3>
        </div>
        <div className="flex flex-col gap-4 text-xs font-['Inter']">
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">Original Filename</span>
            <p className="break-all font-semibold text-white">{currentItem.original_filename}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">MIME Type</span>
            <span className="inline-flex rounded-md border border-[#00dbe9]/30 bg-[#00dbe9]/10 px-2 py-0.5 font-['JetBrains_Mono'] text-[11px] text-[#00dbe9] font-medium">{currentItem.mime_type}</span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">File Size</span>
            <p className="font-['JetBrains_Mono'] text-white font-medium">{formatBytes(currentItem.file_size)}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">Dimensions</span>
            <p className="font-['JetBrains_Mono'] text-white font-medium">{imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : isImage ? "Loading…" : "Not applicable"}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">SHA-256 Hash</span>
            <p className="break-all rounded-xl border border-white/10 bg-black/40 p-2.5 font-['JetBrains_Mono'] text-[10px] text-[#00dbe9] select-all">{currentItem.file_hash}</p>
          </div>
          <div>
            <span className="text-[10px] uppercase font-['JetBrains_Mono'] text-white/40 block mb-1">Ingestion Timestamp</span>
            <p className="font-['JetBrains_Mono'] text-white/70">{format(new Date(currentItem.uploaded_at), "yyyy-MM-dd HH:mm:ss")}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
