import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { format } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";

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
      className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-200 ${
        isActive
          ? "border-primary shadow-[0_0_15px_rgba(49,146,252,0.3)]"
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
        <div className="absolute inset-0 flex items-center justify-center bg-surface-container">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant">
            {isImageEvidence(evidence) ? "image" : "description"}
          </span>
        </div>
      )}
      <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 p-1 text-center font-technical-sm text-[10px] text-on-surface">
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
    <div ref={previewRef} className="fixed inset-0 z-[100] flex min-h-0 flex-col bg-background/95 backdrop-blur-md animate-fade-in lg:flex-row">
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 bg-surface/50 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-white/10 hover:text-on-surface" aria-label="Close preview">
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="min-w-0">
              <h2 className="truncate font-headline-sm text-headline-sm text-on-surface">{currentItem.original_filename}</h2>
              <p className="font-technical-sm text-technical-sm text-on-surface-variant">{currentIndex + 1} of {evidenceItems.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="hidden rounded px-3 py-1.5 font-technical-sm text-technical-sm text-on-surface-variant transition-colors hover:bg-white/5 hover:text-on-surface sm:flex sm:items-center sm:gap-2">
              <span className="material-symbols-outlined text-[18px]">fit_screen</span>Reset
            </button>
            <button type="button" onClick={handleDownload} disabled={!url} className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-white/10 hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40" title="Download original" aria-label="Download original">
              <span className="material-symbols-outlined">download</span>
            </button>
            <button type="button" onClick={toggleFullscreen} className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-white/10 hover:text-on-surface" title="Toggle fullscreen" aria-label="Toggle fullscreen">
              <span className="material-symbols-outlined">{isFullscreen ? "fullscreen_exit" : "fullscreen"}</span>
            </button>
          </div>
        </header>

        <div
          className="relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden bg-black/20"
          onWheel={(event) => { if (isImage) { event.preventDefault(); setZoom((value) => Math.min(Math.max(0.25, value - event.deltaY * 0.005), 8)); } }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          style={{ cursor: isImage && !imageUnavailable ? (isDragging ? "grabbing" : "grab") : "default" }}
        >
          {isLoading && <LoadingState />}
          {imageUnavailable ? (
            <UnavailableState message={unavailableMessage} detail={error instanceof Error ? error.message : undefined} onRetry={retryPreview} canDownload={Boolean(url)} onDownload={handleDownload} />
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

        {downloadError && <p className="border-t border-error/20 bg-error/10 px-4 py-2 font-technical-sm text-technical-sm text-error">{downloadError}</p>}

        <nav className="flex h-[108px] shrink-0 items-center gap-2 overflow-x-auto border-t border-white/5 bg-surface-lowest px-4" aria-label="Evidence navigation">
          {evidenceItems.map((item, index) => <EvidenceThumbnail key={item.id} evidence={item} index={index} isActive={item.id === currentId} onSelect={() => selectEvidence(item.id)} />)}
        </nav>
      </section>

      <aside className="max-h-[38vh] w-full shrink-0 overflow-y-auto border-t border-white/5 bg-surface lg:max-h-none lg:w-80 lg:border-l lg:border-t-0">
        <div className="border-b border-white/5 p-4"><h3 className="font-technical-sm text-technical-sm uppercase tracking-wider text-on-surface-variant">File Intelligence</h3></div>
        <div className="grid gap-5 p-4 sm:grid-cols-2 lg:block lg:space-y-5">
          <MetadataItem label="Original filename"><p className="break-all font-body-md text-body-md text-on-surface">{currentItem.original_filename}</p></MetadataItem>
          <MetadataItem label="MIME type"><span className="inline-flex rounded border border-secondary-container/30 bg-secondary-container/20 px-2 py-1 font-mono-data text-[12px] text-secondary">{currentItem.mime_type}</span></MetadataItem>
          <MetadataItem label="File size"><p className="font-mono-data text-mono-data text-on-surface">{formatBytes(currentItem.file_size)}</p></MetadataItem>
          <MetadataItem label="Image dimensions"><p className="font-mono-data text-mono-data text-on-surface">{imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : isImage ? "Loading…" : "Not applicable"}</p></MetadataItem>
          <MetadataItem label="SHA-256 hash"><p className="break-all rounded border border-white/5 bg-surface-container-lowest p-2 font-mono-data text-[11px] text-primary">{currentItem.file_hash}</p></MetadataItem>
          <MetadataItem label="Upload timestamp"><p className="font-technical-sm text-technical-sm text-on-surface">{format(new Date(currentItem.uploaded_at), "yyyy-MM-dd HH:mm:ss")}</p></MetadataItem>
        </div>
      </aside>
    </div>
  );
}

function MetadataItem({ label, children }: { label: string; children: ReactNode }) {
  return <div className="space-y-1"><p className="font-label-xs text-label-xs uppercase tracking-wider text-on-surface-variant">{label}</p>{children}</div>;
}

function LoadingState() {
  return <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-on-surface-variant"><span className="material-symbols-outlined animate-spin text-4xl text-primary">progress_activity</span><p className="font-technical-sm text-technical-sm">Loading secure evidence preview…</p></div>;
}

function UnavailableState({ message, detail, onRetry, canDownload, onDownload }: { message: string; detail?: string; onRetry: () => void; canDownload: boolean; onDownload: () => void }) {
  return <div className="z-10 flex max-w-md flex-col items-center gap-3 px-6 text-center"><span className="material-symbols-outlined text-6xl text-on-surface-variant/60">image_not_supported</span><h3 className="font-headline-sm text-headline-sm text-on-surface">Preview unavailable</h3><p className="font-body-md text-body-md text-on-surface-variant">{message}</p>{detail && <p className="font-technical-sm text-technical-sm text-error">{detail}</p>}<div className="mt-2 flex gap-2"><button type="button" onClick={onRetry} className="rounded-lg bg-primary-container px-4 py-2 font-technical-sm text-technical-sm text-on-primary-container transition-colors hover:bg-primary hover:text-on-primary"><span className="material-symbols-outlined mr-2 align-middle text-[18px]">refresh</span>Retry</button>{canDownload && <button type="button" onClick={onDownload} className="rounded-lg border border-white/10 px-4 py-2 font-technical-sm text-technical-sm text-on-surface transition-colors hover:bg-white/5"><span className="material-symbols-outlined mr-2 align-middle text-[18px]">download</span>Download</button>}</div></div>;
}
