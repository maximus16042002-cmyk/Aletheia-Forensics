import React, { useState } from "react";
import { ExifResultData } from "../../types/analysis";
import { 
  Camera, 
  Clock, 
  Search, 
  FileCode2, 
  ZoomIn, 
  Image as ImageIcon,
  MapPin,
  Cpu,
  ShieldAlert,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  Info
} from "lucide-react";
import { formatBytes } from "../../lib/utils";

interface ExifViewerProps {
  data: ExifResultData;
  originalImageUrl?: string;
}

export function ExifViewer({ data, originalImageUrl }: ExifViewerProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredData = Object.entries(data).filter(([key, value]) => {
    if (value === null || value === undefined) return false;
    const searchLower = searchTerm.toLowerCase();
    return key.toLowerCase().includes(searchLower) || String(value).toLowerCase().includes(searchLower);
  });

  const getExifValue = (key: string, fallback: string = "Not Available") => {
    return data[key] && data[key] !== "Not Available" ? String(data[key]) : fallback;
  };

  const hasExif = data.camera_make !== "Not Available" || data.camera_model !== "Not Available" || data.creation_timestamp !== "Not Available";
  const hasGps = !!data.gps_coordinates && data.gps_coordinates !== "Not Available";
  const observations = data.forensic_observations || [];
  const hasEdits = observations.some(obs => obs.toLowerCase().includes("editing software"));

  const renderBadge = (label: string, active: boolean, type: "success" | "warning" | "neutral" | "danger" = "neutral") => {
    const styles = {
      success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
      danger: "bg-error/10 text-error border-error/20",
      neutral: "bg-white/5 text-on-surface-variant border-white/10"
    };
    
    return (
      <span className={`px-2.5 py-1 rounded-md text-[10px] font-mono-data tracking-widest uppercase border flex items-center gap-1.5 ${styles[type]}`}>
        {active && type === "success" && <CheckCircle2 className="w-3 h-3" />}
        {active && (type === "warning" || type === "danger") && <AlertTriangle className="w-3 h-3" />}
        {label}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans">
      
      {/* Forensic Indicators Banner */}
      <div className="flex flex-wrap items-center gap-3 bg-surface-container/50 p-4 rounded-xl border border-white/5 backdrop-blur-md">
        <div className="text-[13px] font-semibold text-on-surface mr-2 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-primary" />
          Forensic Indicators
        </div>
        {renderBadge("Metadata Present", hasExif, hasExif ? "success" : "neutral")}
        {renderBadge("Metadata Missing", !hasExif, !hasExif ? "warning" : "neutral")}
        {renderBadge("GPS Present", hasGps, hasGps ? "success" : "neutral")}
        {renderBadge("GPS Missing", !hasGps && hasExif, !hasGps && hasExif ? "warning" : "neutral")}
        {renderBadge("Editing Software Detected", hasEdits, hasEdits ? "danger" : "neutral")}
        {renderBadge("Original Capture", !hasEdits && hasExif, !hasEdits && hasExif ? "success" : "neutral")}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Image & Technical */}
        <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
          {/* Image Preview */}
          <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl overflow-hidden relative h-[300px] flex items-center justify-center group shadow-inner">
            {originalImageUrl ? (
              <img 
                className="max-w-full max-h-full object-contain z-10" 
                src={originalImageUrl} 
                alt="Evidence preview" 
              />
            ) : (
              <ImageIcon className="w-16 h-16 text-white/20" strokeWidth={1.5} />
            )}
            <div className="absolute top-4 right-4 z-30 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
               <button className="w-8 h-8 rounded-md bg-black/80 text-white hover:bg-black flex items-center justify-center backdrop-blur border border-white/10">
                  <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
               </button>
            </div>
          </div>

          {/* Technical Info */}
          <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-5 shadow-inner">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 pb-2 border-b border-white/[0.04]">
              <HardDrive className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
              Technical File Information
            </h3>
            <div className="space-y-3">
              <InfoRow label="Filename" value={getExifValue("filename")} />
              <InfoRow label="Extension" value={getExifValue("extension")} />
              <InfoRow label="MIME Type" value={getExifValue("mime_type")} />
              <InfoRow label="File Size" value={data.file_size ? formatBytes(data.file_size) : "Unknown"} />
              <InfoRow label="Dimensions" value={getExifValue("dimensions")} />
              <InfoRow label="MD5 Hash" value={getExifValue("md5_hash")} mono />
              <InfoRow label="SHA-256 Hash" value={getExifValue("sha256_hash")} mono />
              <InfoRow label="Upload Time" value={data.upload_timestamp ? new Date(data.upload_timestamp).toLocaleString() : "Unknown"} />
              <InfoRow label="Storage Path" value={getExifValue("storage_path")} />
            </div>
          </div>
        </div>

        {/* Right Column: Metadata & Observations */}
        <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
          
          {/* Missing EXIF Warning */}
          {!hasExif && (
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-1">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-amber-400 mb-1">Embedded EXIF metadata was not found.</h3>
                <p className="text-[13px] text-amber-500/70 leading-relaxed">
                  This commonly occurs when images are shared through messaging applications, social media platforms, screenshots, or editing software that strips metadata to protect user privacy.
                </p>
              </div>
            </div>
          )}

          {/* Observations */}
          {observations.length > 0 && (
            <div className="bg-error/5 border border-error/20 rounded-xl p-5 shadow-inner">
              <h3 className="text-sm font-semibold text-error flex items-center gap-2 mb-4 pb-2 border-b border-error/10">
                <ShieldAlert className="w-4 h-4 text-error" strokeWidth={1.5} />
                Forensic Observations
              </h3>
              <ul className="space-y-2">
                {observations.map((obs, idx) => (
                  <li key={idx} className="text-[13px] text-error/80 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-error mt-1.5 shrink-0" />
                    {obs}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Camera & Device */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-5 shadow-inner">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 pb-2 border-b border-white/[0.04]">
                <Camera className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
                Camera & Device
              </h3>
              <div className="space-y-3">
                <InfoRow label="Make" value={getExifValue("camera_make")} />
                <InfoRow label="Model" value={getExifValue("camera_model")} />
                <InfoRow label="Lens" value={getExifValue("lens")} />
                <InfoRow label="Software" value={getExifValue("software")} highlight={hasEdits} />
              </div>
            </div>

            {/* Capture & Exposure */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-5 shadow-inner">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 pb-2 border-b border-white/[0.04]">
                <Cpu className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
                Capture Details
              </h3>
              <div className="space-y-3">
                <InfoRow label="Date Taken" value={getExifValue("creation_timestamp")} />
                <InfoRow label="Date Modified" value={getExifValue("modification_timestamp")} />
                <InfoRow label="ISO" value={getExifValue("iso")} />
                <InfoRow label="Exposure Time" value={getExifValue("exposure_time")} />
                <InfoRow label="F-Number" value={getExifValue("f_number")} />
                <InfoRow label="Focal Length" value={getExifValue("focal_length")} />
                <InfoRow label="Flash" value={getExifValue("flash")} />
                <InfoRow label="White Balance" value={getExifValue("white_balance")} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Location */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-5 shadow-inner">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4 pb-2 border-b border-white/[0.04]">
                <MapPin className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
                Location Data
              </h3>
              {hasGps ? (
                <div className="space-y-3">
                  <div className="p-3 bg-white/[0.02] rounded border border-white/[0.05] font-mono text-[11px] text-white/80 break-all">
                    {JSON.stringify(data.gps_coordinates, null, 2)}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-[13px] text-white/30 italic flex flex-col items-center gap-2">
                  <MapPin className="w-8 h-8 opacity-20" />
                  No GPS coordinates found in metadata
                </div>
              )}
            </div>

            {/* Raw Metadata Search */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl flex flex-col h-[280px] shadow-inner">
              <div className="p-4 border-b border-white/[0.04] flex flex-col gap-3 bg-white/[0.02]">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
                    Raw Extractor Dump
                </h3>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" strokeWidth={1.5} />
                  <input 
                    type="text" 
                    placeholder="Search raw tags..." 
                    className="w-full bg-white/[0.02] border border-white/[0.04] rounded-md py-1.5 pl-8 pr-3 text-[13px] text-white focus:border-blue-500/50 focus:outline-none transition-colors placeholder:text-white/20"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {filteredData.length > 0 ? (
                    filteredData.map(([key, value]) => (
                      <div key={key} className="flex flex-col py-1.5 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors rounded px-2">
                        <span className="font-mono text-[9px] uppercase tracking-widest text-blue-400/80 mb-0.5 break-all">{key}</span>
                        <span className="text-[12px] text-white/80 break-all">{String(value)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-white/30 text-[13px] mt-8">No matching tags</div>
                  )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono, highlight }: { label: string; value: string; mono?: boolean; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-end border-b border-white/[0.04] pb-2 group">
      <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest group-hover:text-white/60 transition-colors w-1/3 shrink-0">{label}</p>
      <p className={`text-[12px] font-medium text-right break-all ml-4 ${mono ? 'font-mono text-[11px]' : ''} ${highlight ? 'text-error' : 'text-white/90'}`}>{value}</p>
    </div>
  );
}
