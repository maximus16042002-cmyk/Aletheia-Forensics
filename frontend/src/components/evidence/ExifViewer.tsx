import React, { useState } from "react";
import { ExifResultData } from "../../types/analysis";
import { Camera, Clock, Search, FileCode2, ZoomIn, Image as ImageIcon } from "lucide-react";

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

  const getExifValue = (key: string, fallback: string = "Unknown") => {
    return data[key] ? String(data[key]) : fallback;
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans">
      {/* Top Section: Image Preview & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Main Image Preview */}
        <div className="col-span-1 md:col-span-8 flex flex-col gap-4">
          <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl overflow-hidden relative h-[400px] flex items-center justify-center group shadow-inner">
            {originalImageUrl ? (
              <img 
                className="max-w-full max-h-full object-contain z-10" 
                src={originalImageUrl} 
                alt="Evidence preview" 
              />
            ) : (
              <ImageIcon className="w-16 h-16 text-white/20" strokeWidth={1.5} />
            )}
            {/* Grid Overlay */}
            <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center opacity-30">
              <div className="w-full h-full border border-blue-500/20 grid grid-cols-4 grid-rows-4">
                {[...Array(16)].map((_, i) => (
                  <div key={i} className="border-r border-b border-blue-500/10"></div>
                ))}
              </div>
            </div>
            {/* Actions */}
            <div className="absolute top-4 right-4 z-30 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
               <button className="w-8 h-8 rounded-md bg-black/80 text-white hover:bg-black flex items-center justify-center backdrop-blur border border-white/10">
                  <ZoomIn className="w-4 h-4" strokeWidth={1.5} />
               </button>
            </div>
          </div>
        </div>

        {/* Core Device Info */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-4">
          <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-6 relative overflow-hidden flex-1 shadow-inner">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-white/50" strokeWidth={1.5} />
                Device Profile
              </h3>
            </div>
            <div className="flex flex-col gap-4">
              <div className="border-b border-white/[0.04] pb-2">
                <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">Make</p>
                <p className="text-[13px] font-medium text-white">{getExifValue("Make")}</p>
              </div>
              <div className="border-b border-white/[0.04] pb-2">
                <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">Model</p>
                <p className="text-[13px] font-medium text-white">{getExifValue("Model")}</p>
              </div>
              <div className="border-b border-white/[0.04] pb-2">
                <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">Software</p>
                <p className="text-[13px] font-medium text-white">{getExifValue("Software")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid Layout for Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left Column */}
        <div className="col-span-1 md:col-span-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Chronology */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-6 shadow-inner">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2 border-b border-white/[0.04] pb-2">
                <Clock className="w-4 h-4 text-white/50" strokeWidth={1.5} />
                Chronology
              </h3>
              <div className="space-y-4 mt-4">
                <div>
                  <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">DateTimeOriginal</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("DateTimeOriginal")}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">DateTimeDigitized</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("DateTimeDigitized")}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-white/40 mb-1 uppercase tracking-widest">DateTime (File Modify)</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("DateTime")}</p>
                </div>
              </div>
            </div>

            {/* Exposure Parameters */}
            <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl p-6 shadow-inner">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2 border-b border-white/[0.04] pb-2">
                <Camera className="w-4 h-4 text-white/50" strokeWidth={1.5} />
                Exposure Parameters
              </h3>
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-end border-b border-white/[0.04] pb-2">
                  <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest">Exposure Time</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("ExposureTime")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/[0.04] pb-2">
                  <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest">ISO</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("ISOSpeedRatings")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/[0.04] pb-2">
                  <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest">F-Number</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("FNumber")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/[0.04] pb-2">
                  <p className="font-mono text-[10px] text-white/40 uppercase tracking-widest">Focal Length</p>
                  <p className="text-[13px] font-medium text-white">{getExifValue("FocalLength")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Full Metadata Search */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-4 h-[400px]">
          <div className="bg-[#0a0a0c] border border-white/[0.04] rounded-xl flex flex-col h-full overflow-hidden shadow-inner">
             <div className="p-4 border-b border-white/[0.04] flex flex-col gap-3 bg-white/[0.02]">
               <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
                  All Metadata
               </h3>
               <div className="relative">
                 <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30" strokeWidth={1.5} />
                 <input 
                   type="text" 
                   placeholder="Search tags..." 
                   className="w-full bg-white/[0.02] border border-white/[0.04] rounded-md py-1.5 pl-8 pr-3 text-[13px] text-white focus:border-blue-500/50 focus:outline-none transition-colors placeholder:text-white/20"
                   value={searchTerm}
                   onChange={e => setSearchTerm(e.target.value)}
                 />
               </div>
             </div>
             <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {filteredData.length > 0 ? (
                  filteredData.map(([key, value]) => (
                    <div key={key} className="flex flex-col py-2 border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors rounded px-2">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-blue-400/80 mb-1 break-all">{key}</span>
                      <span className="text-[13px] text-white/90 break-all">{String(value)}</span>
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
  );
}
