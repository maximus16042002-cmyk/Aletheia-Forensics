import React from "react";
import { ElaResultData } from "../../types/analysis";

interface ElaViewerProps {
  data: ElaResultData;
  originalImageUrl: string;
  elaImageUrl: string;
}

export function ElaViewer({ data, originalImageUrl, elaImageUrl }: ElaViewerProps) {
  const score = data.ela_anomaly_score || 0;
  
  // Calculate confidence UI colors
  const isHighRisk = score > 60;
  const isMediumRisk = score > 35 && score <= 60;
  
  const ringColor = isHighRisk ? "text-error" : isMediumRisk ? "text-[#f59e0b]" : "text-[#10b981]";
  const strokeColor = isHighRisk ? "#ffb4ab" : isMediumRisk ? "#f59e0b" : "#10b981";
  const dashArray = `${score}, 100`;

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-body-md">
      
      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Original */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          <div className="flex justify-between items-center px-1">
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">Source Evidence</span>
          </div>
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-2 h-[400px] flex flex-col relative overflow-hidden group">
            <div className="absolute inset-0 z-10 pointer-events-none border border-white/5 rounded-xl mix-blend-overlay"></div>
            {originalImageUrl ? (
               <img src={originalImageUrl} alt="Original Evidence" className="w-full h-full object-contain rounded bg-black" />
            ) : (
               <div className="w-full h-full flex items-center justify-center bg-black rounded"><span className="material-symbols-outlined text-4xl text-on-surface-variant">image</span></div>
            )}
            <div className="absolute bottom-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
              <button className="w-8 h-8 rounded bg-background/80 backdrop-blur border border-white/10 flex items-center justify-center hover:bg-white/10">
                <span className="material-symbols-outlined text-sm text-on-surface">zoom_in</span>
              </button>
            </div>
          </div>
        </div>
        
        {/* Center: Heatmap */}
        <div className="lg:col-span-5 flex flex-col gap-2">
          <div className="flex justify-between items-center px-1">
            <span className="font-label-caps text-label-caps text-[#F97316] uppercase tracking-widest flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">local_fire_department</span> ELA Heatmap
            </span>
          </div>
          <div className="bg-surface-container-low border border-[#F97316]/30 rounded-xl p-2 h-[400px] flex flex-col relative overflow-hidden group shadow-[0_0_15px_rgba(249,115,22,0.05)]">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgoJPHJlY3Qgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iIzAwMCIvPgoJPHBhdGggZD0iTTAgMEw0IDRaTTQgMEwwIDRaIiBzdHJva2U9IiMzMzMiIHN0cm9rZS13aWR0aD0iMSIvPgo8L3N2Zz4=')] opacity-20 mix-blend-overlay z-10 pointer-events-none"></div>
            {elaImageUrl ? (
               <img src={elaImageUrl} alt="ELA Heatmap" className="w-full h-full object-contain rounded bg-black relative z-0" />
            ) : (
               <div className="w-full h-full flex items-center justify-center bg-black rounded relative z-0"><span className="material-symbols-outlined text-4xl text-on-surface-variant">filter_center_focus</span></div>
            )}
            
            <div className="absolute top-1/3 left-1/2 w-24 h-24 border border-[#F97316]/50 rounded-sm z-20 pointer-events-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-1 h-1 bg-[#F97316]"></div>
              <div className="absolute top-0 left-1/2 w-px h-2 bg-[#F97316]/50"></div>
              <div className="absolute bottom-0 left-1/2 w-px h-2 bg-[#F97316]/50"></div>
              <div className="absolute left-0 top-1/2 h-px w-2 bg-[#F97316]/50"></div>
              <div className="absolute right-0 top-1/2 h-px w-2 bg-[#F97316]/50"></div>
              <span className="absolute -top-5 right-0 font-technical-sm text-[10px] text-[#F97316]">Δ: {data.max_difference || 0}</span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 z-20 h-2 rounded-full bg-gradient-to-r from-background via-surface-variant to-[#F97316] border border-white/10 flex justify-between items-end px-1 pb-3">
              <span className="font-technical-sm text-[10px] text-on-surface-variant">Low Error</span>
              <span className="font-technical-sm text-[10px] text-[#F97316]">High Error</span>
            </div>
          </div>
        </div>
        
        {/* Right: Stats Panel */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-5 flex flex-col gap-6 h-[400px]">
            {/* Score */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">Authenticity Score</span>
              </div>
              <div className="flex items-end gap-2">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path className="text-surface-container-highest" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                    <path className={ringColor} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={strokeColor} strokeDasharray={dashArray} strokeLinecap="round" strokeWidth="3"></path>
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className={`font-headline-md text-2xl font-bold ${ringColor}`}>{score.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk */}
            <div className="pt-4 border-t border-white/5">
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest block mb-2">Risk Level</span>
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isHighRisk ? 'bg-error shadow-[0_0_8px_rgba(255,180,171,0.6)]' : isMediumRisk ? 'bg-[#f59e0b]' : 'bg-[#10b981]'}`}></div>
                <span className="font-headline-sm text-headline-sm text-on-surface">
                  {isHighRisk ? 'High' : isMediumRisk ? 'Medium' : 'Low'}
                </span>
              </div>
            </div>

            {/* Metrics List */}
            <div className="pt-4 border-t border-white/5 flex flex-col gap-3">
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">Key Metrics</span>
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="font-technical-sm text-on-surface-variant">Max Diff Variance</span>
                <span className="font-technical-sm text-on-surface">{data.max_difference || 0}</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="font-technical-sm text-on-surface-variant">Regions Detected</span>
                <span className={`font-technical-sm ${isHighRisk ? 'text-error' : 'text-on-surface'}`}>{data.number_of_connected_high_difference_regions || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Verdict Card */}
      <div className={`bg-surface-container border-l-4 rounded-xl p-6 relative overflow-hidden shrink-0 ${isHighRisk ? 'border-l-error bg-error/5' : isMediumRisk ? 'border-l-[#f59e0b] bg-[#f59e0b]/5' : 'border-l-[#10b981] bg-[#10b981]/5'}`}>
        <div className={`absolute right-0 top-0 w-64 h-full bg-gradient-to-l pointer-events-none ${isHighRisk ? 'from-error/10' : isMediumRisk ? 'from-[#f59e0b]/10' : 'from-[#10b981]/10'} to-transparent`}></div>
        <div className="flex items-start gap-4 relative z-10">
          <div className={`w-10 h-10 rounded flex items-center justify-center shrink-0 mt-1 ${isHighRisk ? 'bg-error/20 border border-error/30 text-error' : isMediumRisk ? 'bg-[#f59e0b]/20 border border-[#f59e0b]/30 text-[#f59e0b]' : 'bg-[#10b981]/20 border border-[#10b981]/30 text-[#10b981]'}`}>
            <span className="material-symbols-outlined">gavel</span>
          </div>
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">Forensic Verdict: {isHighRisk ? 'Likely Manipulated' : isMediumRisk ? 'Suspicious' : 'Authentic'}</h3>
            <p className="font-technical-sm text-technical-sm text-on-surface-variant leading-relaxed max-w-4xl">
              {data.interpretation || (isHighRisk ? "Analysis reveals significant disparities in error levels. The distinct sharp edges in the ELA heatmap compared to the surrounding homogeneous noise pattern strongly suggest these elements were composited or re-saved at a different compression ratio than the base image." : "Analysis reveals consistent error levels across the image, typical of authentic, unedited files. No suspicious regions detected.")}
            </p>
          </div>
        </div>
      </div>
      
    </div>
  );
}
