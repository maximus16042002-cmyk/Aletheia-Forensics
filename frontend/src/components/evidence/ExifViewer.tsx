import React, { useState } from "react";
import { ExifResultData } from "../../types/analysis";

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
    <div className="flex flex-col gap-6 w-full animate-fade-in font-body-md">
      {/* Top Section: Image Preview & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Main Image Preview */}
        <div className="col-span-1 md:col-span-8 flex flex-col gap-4">
          <div className="bg-surface-container-low border border-white/10 rounded-xl overflow-hidden relative h-[400px] flex items-center justify-center group">
            {originalImageUrl ? (
              <img 
                className="max-w-full max-h-full object-contain z-10" 
                src={originalImageUrl} 
                alt="Evidence preview" 
              />
            ) : (
              <span className="material-symbols-outlined text-[64px] text-white/20">image</span>
            )}
            {/* Grid Overlay */}
            <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center opacity-30">
              <div className="w-full h-full border border-primary/20 grid grid-cols-4 grid-rows-4">
                {[...Array(16)].map((_, i) => (
                  <div key={i} className="border-r border-b border-primary/10"></div>
                ))}
              </div>
            </div>
            {/* Actions */}
            <div className="absolute top-4 right-4 z-30 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
               <button className="w-8 h-8 rounded bg-surface/80 text-on-surface hover:text-primary flex items-center justify-center backdrop-blur">
                  <span className="material-symbols-outlined text-[18px]">zoom_in</span>
               </button>
            </div>
          </div>
        </div>

        {/* Core Device Info */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-4">
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-6 relative overflow-hidden flex-1">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary shadow-[0_0_15px_rgba(173,198,255,0.5)]"></div>
            <div className="flex justify-between items-start mb-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-on-surface-variant">camera</span>
                Device Profile
              </h3>
            </div>
            <div className="flex flex-col gap-4">
              <div className="border-b border-white/5 pb-2">
                <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">Make</p>
                <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("Make")}</p>
              </div>
              <div className="border-b border-white/5 pb-2">
                <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">Model</p>
                <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("Model")}</p>
              </div>
              <div className="border-b border-white/5 pb-2">
                <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">Software</p>
                <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("Software")}</p>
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
            <div className="bg-surface-container-low border border-white/10 rounded-xl p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4 flex items-center gap-2 border-b border-white/10 pb-2">
                <span className="material-symbols-outlined text-on-surface-variant">schedule</span>
                Chronology
              </h3>
              <div className="space-y-4 mt-4">
                <div>
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">DateTimeOriginal</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("DateTimeOriginal")}</p>
                </div>
                <div>
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">DateTimeDigitized</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("DateTimeDigitized")}</p>
                </div>
                <div>
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant mb-1">DateTime (File Modify)</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("DateTime")}</p>
                </div>
              </div>
            </div>

            {/* Exposure Parameters */}
            <div className="bg-surface-container-low border border-white/10 rounded-xl p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4 flex items-center gap-2 border-b border-white/10 pb-2">
                <span className="material-symbols-outlined text-on-surface-variant">shutter_speed</span>
                Exposure Parameters
              </h3>
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-end border-b border-white/5 pb-2">
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant">Exposure Time</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("ExposureTime")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/5 pb-2">
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant">ISO</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("ISOSpeedRatings")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/5 pb-2">
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant">F-Number</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("FNumber")}</p>
                </div>
                <div className="flex justify-between items-end border-b border-white/5 pb-2">
                  <p className="font-technical-sm text-technical-sm text-on-surface-variant">Focal Length</p>
                  <p className="font-technical-sm text-technical-sm text-on-surface">{getExifValue("FocalLength")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Full Metadata Search */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-4 h-[400px]">
          <div className="bg-surface-container-low border border-white/10 rounded-xl flex flex-col h-full overflow-hidden">
             <div className="p-4 border-b border-white/10 flex flex-col gap-3 bg-surface-container">
               <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">data_object</span>
                  All Metadata
               </h3>
               <div className="relative">
                 <span className="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>
                 <input 
                   type="text" 
                   placeholder="Search tags..." 
                   className="w-full bg-surface border border-white/10 rounded py-1.5 pl-8 pr-3 text-sm text-on-surface focus:border-primary focus:outline-none"
                   value={searchTerm}
                   onChange={e => setSearchTerm(e.target.value)}
                 />
               </div>
             </div>
             <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {filteredData.length > 0 ? (
                  filteredData.map(([key, value]) => (
                    <div key={key} className="flex flex-col py-2 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors rounded px-2">
                      <span className="font-technical-sm text-[11px] text-primary/80 mb-0.5 break-all">{key}</span>
                      <span className="font-technical-sm text-[13px] text-on-surface break-all">{String(value)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-on-surface-variant/50 text-sm mt-8">No matching tags</div>
                )}
             </div>
          </div>
        </div>

      </div>
    </div>
  );
}
