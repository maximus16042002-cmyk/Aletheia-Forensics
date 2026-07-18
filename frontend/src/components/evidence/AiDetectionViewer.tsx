import React from "react";
import { AiDetectionResultData } from "../../types/analysis";

interface AiDetectionViewerProps {
  data: AiDetectionResultData;
  originalImageUrl: string;
}

export function AiDetectionViewer({ data, originalImageUrl }: AiDetectionViewerProps) {
  const { verdict, evidence, generator } = data;
  
  const isGenerated = verdict === "Generated";
  const statusColor = isGenerated ? "text-error border-error bg-error/10" : "text-tertiary border-tertiary bg-tertiary/10";
  const iconName = isGenerated ? "warning" : "psychology_alt";
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      {/* Visual Canvas (Left) */}
      <div className="flex flex-col bg-surface-container-lowest rounded-xl border border-outline-variant/20 overflow-hidden relative min-h-[400px]">
        {/* Toolbar */}
        <div className="absolute top-0 inset-x-0 h-12 bg-surface-container/80 backdrop-blur border-b border-outline-variant/20 z-10 flex items-center px-4 justify-between">
          <span className="font-label-caps text-label-caps text-on-surface-variant">SOURCE EVIDENCE</span>
        </div>
        
        {/* Image Display */}
        <div className="flex-1 relative bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIi8+PHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] bg-repeat overflow-hidden flex items-center justify-center p-12">
           <img 
              src={originalImageUrl} 
              alt="Source evidence" 
              className="max-w-full max-h-full object-contain filter drop-shadow-2xl"
           />
        </div>
      </div>

      {/* Analysis Panel (Right) */}
      <div className="flex flex-col overflow-y-auto pr-2 custom-scrollbar">
        <h3 className="font-headline-sm text-headline-sm text-on-surface mb-6 flex items-center gap-2">
          <span className="material-symbols-outlined text-tertiary">psychology</span>
          Origin Analysis Report
        </h3>
        
        {/* Verdict Badge */}
        <div className={`p-4 rounded-lg border ${statusColor} flex items-center gap-4 mb-6 shadow-sm`}>
            <div className="w-12 h-12 rounded-full bg-background/50 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px]">{iconName}</span>
            </div>
            <div>
                <p className="font-label-caps text-label-caps opacity-70 mb-1 tracking-wider uppercase">Forensic Verdict</p>
                <p className="font-headline-md text-headline-md tracking-tight leading-none uppercase">{verdict}</p>
            </div>
        </div>

        {/* Generator Signature */}
        {generator && (
          <div className="mb-8">
            <h4 className="font-technical-sm text-technical-sm text-outline uppercase tracking-wider mb-3">Identified Generator</h4>
            <div className="p-3 bg-surface border border-outline-variant/15 rounded text-on-surface flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-[20px]">brush</span>
              <span className="font-mono-data text-[14px]">{generator}</span>
            </div>
          </div>
        )}

        {/* Evidence Log */}
        <div>
          <h4 className="font-technical-sm text-technical-sm text-outline uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">list_alt</span>
            Forensic Evidence Log
          </h4>
          <div className="space-y-2">
            {evidence && evidence.length > 0 ? (
                evidence.map((ev, idx) => (
                    <div key={idx} className="p-3 bg-surface-container-low border border-outline-variant/10 rounded flex items-start gap-3 group">
                        <span className="material-symbols-outlined text-[16px] text-tertiary/70 mt-0.5 group-hover:text-tertiary transition-colors">info</span>
                        <span className="font-body-md text-body-md text-on-surface-variant leading-relaxed">{ev}</span>
                    </div>
                ))
            ) : (
                <p className="text-on-surface-variant italic font-body-sm text-[13px] p-3">No metadata evidence extracted.</p>
            )}
          </div>
        </div>
        
        {/* Info box for conclusive results vs inconclusive */}
        {!isGenerated && (
             <div className="mt-8 p-4 bg-secondary-container/10 border border-secondary/20 rounded-lg flex gap-3 text-on-surface-variant">
                 <span className="material-symbols-outlined text-secondary shrink-0">help_center</span>
                 <div className="font-body-md text-[13px] leading-relaxed">
                     <strong className="text-secondary block mb-1">Why Inconclusive?</strong>
                     This module strictly analyzes files for known C2PA manifests, generative XMP tags, and AI software signatures. If an AI generated image is stripped of metadata or does not embed these signatures, the origin cannot be conclusively proven using metadata alone. In these cases, it is advised to use Error Level Analysis (ELA) or visual inspection.
                 </div>
             </div>
        )}

      </div>
    </div>
  );
}
