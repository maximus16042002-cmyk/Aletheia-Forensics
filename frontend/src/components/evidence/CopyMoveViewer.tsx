import React, { useRef, useState } from "react";
import { CopyMoveResultData } from "../../types/analysis";
import { Copy, ZoomIn, ZoomOut, RotateCcw, AlertTriangle, CheckCircle2, Crosshair, Layers } from "lucide-react";

interface CopyMoveViewerProps {
  data: CopyMoveResultData;
  originalImageUrl: string;
  overlayImageUrl: string;
  caseId: string;
  onClose?: () => void;
}

export function CopyMoveViewer({ data, originalImageUrl, overlayImageUrl, onClose }: CopyMoveViewerProps) {
  const [activeTab, setActiveTab] = useState<"overlay" | "original">("overlay");
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const isDetected = data.copy_move_detected;
  const score = data.copy_move_score || 0;

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const resetView = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full max-h-[82vh] bg-[#111111] text-[#e5e2e1] overflow-hidden rounded-xl border border-white/5">
      {/* Main Canvas Viewport */}
      <div className="flex-1 flex flex-col relative bg-[#0a0a0a] overflow-hidden select-none">
        {/* Canvas Toolbar */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-[#1c1b1b]/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 shadow-xl">
          <button
            onClick={() => setActiveTab("overlay")}
            className={`px-3 py-1 rounded text-xs font-['Space_Mono'] transition-colors ${activeTab === 'overlay' ? 'bg-[#00dbe9]/20 text-[#00dbe9] border border-[#00dbe9]/40' : 'text-[#b9cacb] hover:text-white'}`}
          >
            Clone Overlay
          </button>
          <button
            onClick={() => setActiveTab("original")}
            className={`px-3 py-1 rounded text-xs font-['Space_Mono'] transition-colors ${activeTab === 'original' ? 'bg-[#00dbe9]/20 text-[#00dbe9] border border-[#00dbe9]/40' : 'text-[#b9cacb] hover:text-white'}`}
          >
            Original
          </button>
          <div className="w-px h-4 bg-white/20 mx-1"></div>
          <button onClick={() => setScale(s => Math.min(4, s + 0.25))} className="p-1 hover:text-[#00dbe9] text-[#b9cacb] transition-colors" title="Zoom In">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={() => setScale(s => Math.max(0.5, s - 0.25))} className="p-1 hover:text-[#00dbe9] text-[#b9cacb] transition-colors" title="Zoom Out">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={resetView} className="p-1 hover:text-[#00dbe9] text-[#b9cacb] transition-colors" title="Reset">
            <RotateCcw className="w-4 h-4" />
          </button>
          <span className="font-['Space_Mono'] text-[11px] text-[#b9cacb] pl-1">{Math.round(scale * 100)}%</span>
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 z-20 flex items-center gap-4 bg-[#1c1b1b]/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs font-['Space_Mono']">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#00dbe9]"></span>
            <span className="text-[#b9cacb]">Source Patch</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-[#ff007f]"></span>
            <span className="text-[#b9cacb]">Clone Target</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#00ff80]"></span>
            <span className="text-[#b9cacb]">Displacement Vector</span>
          </div>
        </div>

        {/* Interactive Image Container */}
        <div
          className="flex-1 flex items-center justify-center cursor-grab active:cursor-grabbing p-6 overflow-hidden"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              transition: isDragging ? "none" : "transform 0.1s ease-out"
            }}
            className="origin-center shadow-2xl relative"
          >
            <img
              src={activeTab === "overlay" ? overlayImageUrl : originalImageUrl}
              alt="Copy Move Inspection"
              className="max-h-[68vh] max-w-full object-contain pointer-events-none rounded border border-white/10"
            />
          </div>
        </div>
      </div>

      {/* Inspector Sidebar */}
      <aside className="w-full lg:w-96 bg-[#161616] border-t lg:border-t-0 lg:border-l border-white/5 flex flex-col p-5 overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <div className="flex items-center gap-2">
            <Copy className="w-5 h-5 text-[#00dbe9]" />
            <h2 className="font-['Geist'] text-base font-semibold text-[#e5e2e1]">Copy-Move Forgery</h2>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-['Space_Mono'] border uppercase tracking-wider flex items-center gap-1 ${isDetected ? 'bg-[#ff453a]/20 border-[#ff453a]/40 text-[#ff453a]' : 'bg-[#00dbe9]/20 border-[#00dbe9]/40 text-[#00dbe9]'}`}>
            {isDetected ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
            {isDetected ? "Cloning Confirmed" : "Natural Scene"}
          </span>
        </div>

        {/* Confidence Score Gauge */}
        <div className="bg-[#1c1b1b] rounded-xl p-4 border border-white/5 mb-4">
          <div className="flex justify-between items-baseline mb-2">
            <span className="text-xs font-['Space_Mono'] text-[#b9cacb]">Anomaly Score</span>
            <span className={`text-2xl font-bold font-['Space_Mono'] ${isDetected ? 'text-[#ff453a]' : 'text-[#00dbe9]'}`}>{score}/100</span>
          </div>
          <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
            <div
              className={`h-full transition-all duration-500 ${isDetected ? 'bg-gradient-to-r from-amber-500 to-[#ff453a]' : 'bg-gradient-to-r from-emerald-500 to-[#00dbe9]'}`}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>

        {/* Quantitative Metrics */}
        <div className="space-y-3 font-['Space_Mono'] text-xs mb-5">
          <div className="flex justify-between items-center py-1.5 border-b border-white/5">
            <span className="text-[#b9cacb] flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-[#00dbe9]" /> Matched Keypoint Pairs</span>
            <span className="font-semibold text-white">{data.match_count || 0}</span>
          </div>
          <div className="flex justify-between items-center py-1.5 border-b border-white/5">
            <span className="text-[#b9cacb] flex items-center gap-1.5"><Crosshair className="w-3.5 h-3.5 text-[#ff007f]" /> Cloned Region Clusters</span>
            <span className="font-semibold text-white">{data.cluster_count || 0}</span>
          </div>
          <div className="flex justify-between items-center py-1.5 border-b border-white/5">
            <span className="text-[#b9cacb]">Keypoints Evaluated</span>
            <span className="text-[#e5e2e1]">{data.total_keypoints_analyzed || 0}</span>
          </div>
          {data.dimensions && (
            <div className="flex justify-between items-center py-1.5 border-b border-white/5">
              <span className="text-[#b9cacb]">Image Dimensions</span>
              <span className="text-[#e5e2e1]">{data.dimensions}</span>
            </div>
          )}
        </div>

        {/* Narrative Forensic Assessment */}
        <div className="bg-[#1c1b1b] rounded-xl p-4 border border-white/5 mb-5 flex-1">
          <h3 className="text-xs font-semibold text-white mb-2 font-['Geist'] flex items-center gap-1.5">
            Forensic Findings
          </h3>
          <p className="text-xs text-[#b9cacb] leading-relaxed font-['Geist']">
            {data.interpretation}
          </p>
        </div>

        {/* Duplicate Regions Coordinates */}
        {data.duplicate_regions && data.duplicate_regions.length > 0 && (
          <div className="bg-[#1c1b1b] rounded-xl p-4 border border-white/5 mb-4">
            <h4 className="text-[11px] font-['Space_Mono'] uppercase tracking-wider text-[#b9cacb] mb-2">
              Detected Bounding Coordinates
            </h4>
            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {data.duplicate_regions.map((reg, idx) => (
                <div key={idx} className="bg-black/40 p-2 rounded text-[10px] font-['Space_Mono'] border border-white/5 text-[#b9cacb]">
                  <div className="text-[#00dbe9] font-medium mb-1">Region #{idx + 1} ({reg.matches_count} vectors)</div>
                  <div>SRC: ({reg.source.x}, {reg.source.y}) • {reg.source.width}×{reg.source.height}px</div>
                  <div>DST: ({reg.target.x}, {reg.target.y}) • {reg.target.width}×{reg.target.height}px</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className="w-full mt-auto py-2 bg-white/5 hover:bg-white/10 text-[#e5e2e1] rounded-lg text-xs font-['Space_Mono'] transition-colors border border-white/10"
          >
            Close Workstation
          </button>
        )}
      </aside>
    </div>
  );
}
