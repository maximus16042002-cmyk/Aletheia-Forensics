import React, { useEffect, useRef, useState } from "react";
import { ElaResultData } from "../../types/analysis";
import { reportsApi } from "../../api/reports";
import { BarChart3, FileText, MapPin, Palette } from "lucide-react";

interface ElaViewerProps {
  data: ElaResultData;
  originalImageUrl: string;
  elaImageUrl: string;
  caseId: string;
  onClose?: () => void;
}

export function ElaViewer({ data, originalImageUrl, elaImageUrl, caseId, onClose }: ElaViewerProps) {
  const score = data.ela_anomaly_score || 0;
  const isHighRisk = score > 60;
  
  // Refs for DOM manipulation of ELA canvas
  const vpElaRef = useRef<HTMLDivElement>(null);
  const innerElaRef = useRef<HTMLDivElement>(null);
  const chElaRef = useRef<HTMLDivElement>(null);
  
  // Refs for Original Canvas (synchronized)
  const vpOrigRef = useRef<HTMLDivElement>(null);
  const innerOrigRef = useRef<HTMLDivElement>(null);
  const chOrigRef = useRef<HTMLDivElement>(null);
  
  const hxRef = useRef<HTMLSpanElement>(null);
  const hyRef = useRef<HTMLSpanElement>(null);
  const zoomRef = useRef<HTMLSpanElement>(null);
  
  const [leftWidth, setLeftWidth] = useState(400);

  useEffect(() => {
    const vpEla = vpElaRef.current;
    const innerEla = innerElaRef.current;
    const chEla = chElaRef.current;
    
    const vpOrig = vpOrigRef.current;
    const innerOrig = innerOrigRef.current;
    const chOrig = chOrigRef.current;
    
    if (!vpEla || !innerEla || !chEla || !vpOrig || !innerOrig || !chOrig) return;

    let scale = 1;
    let panX = 0;
    let panY = 0;
    let isPanning = false;
    let startPanX = 0;
    let startPanY = 0;

    const applyTransform = () => {
      const transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
      innerEla.style.transform = transform;
      innerOrig.style.transform = transform;
      if (zoomRef.current) {
        zoomRef.current.textContent = `${Math.round(scale * 100)}%`;
      }
    };

    const getRelativePos = (e: MouseEvent, vp: HTMLDivElement) => {
      const rect = vp.getBoundingClientRect();
      const x = (e.clientX - rect.left - panX) / scale;
      const y = (e.clientY - rect.top - panY) / scale;
      return { 
        x: Math.max(0, Math.min(x, rect.width)), 
        y: Math.max(0, Math.min(y, rect.height)),
        rectW: rect.width,
        rectH: rect.height,
        rawX: e.clientX - rect.left,
        rawY: e.clientY - rect.top
      };
    };

    const updateCrosshair = (e: MouseEvent, sourceVp: HTMLDivElement) => {
      const drawCrosshair = (ch: HTMLDivElement, vp: HTMLDivElement) => {
        const hLine = ch.querySelector('.ch-h') as HTMLDivElement;
        const vLine = ch.querySelector('.ch-v') as HTMLDivElement;
        
        // Transform the coordinates to match the other viewport if needed
        // Since they have different aspect ratios potentially, this is tricky.
        // For now, assume they display exactly the same transformed image.
        const sourcePos = getRelativePos(e, sourceVp);
        const targetX = sourcePos.x * scale + panX;
        const targetY = sourcePos.y * scale + panY;
        
        const targetRect = vp.getBoundingClientRect();
        
        if (targetX >= 0 && targetX <= targetRect.width && targetY >= 0 && targetY <= targetRect.height) {
            if (hLine) hLine.style.top = `${targetY}px`;
            if (vLine) vLine.style.left = `${targetX}px`;
            ch.style.opacity = '1';
        } else {
            ch.style.opacity = '0';
        }
      };
      
      drawCrosshair(chEla, vpEla);
      drawCrosshair(chOrig, vpOrig);
    };

    const hideCrosshairs = () => {
      if (chEla) chEla.style.opacity = '0';
      if (chOrig) chOrig.style.opacity = '0';
      if (hxRef.current) hxRef.current.textContent = '---';
      if (hyRef.current) hyRef.current.textContent = '---';
    };

    const handleHover = (e: MouseEvent, sourceVp: HTMLDivElement) => {
      if(isPanning) return;
      
      const pos = getRelativePos(e, sourceVp);
      const xPct = pos.x / pos.rectW;
      const yPct = pos.y / pos.rectH;

      updateCrosshair(e, sourceVp);

      const mappedX = Math.round(xPct * 4096);
      const mappedY = Math.round(yPct * 2160);

      if (hxRef.current) hxRef.current.textContent = mappedX.toString();
      if (hyRef.current) hyRef.current.textContent = mappedY.toString();
    };

    const handleWheel = (e: WheelEvent, sourceVp: HTMLDivElement) => {
      e.preventDefault();
      const xs = (e.clientX - sourceVp.getBoundingClientRect().left - panX) / scale;
      const ys = (e.clientY - sourceVp.getBoundingClientRect().top - panY) / scale;
      
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      scale *= delta;
      scale = Math.min(Math.max(0.2, scale), 8);

      panX = e.clientX - sourceVp.getBoundingClientRect().left - xs * scale;
      panY = e.clientY - sourceVp.getBoundingClientRect().top - ys * scale;

      applyTransform();
    };

    const handleMouseDown = (e: MouseEvent) => {
      isPanning = true;
      startPanX = e.clientX - panX;
      startPanY = e.clientY - panY;
      vpEla.style.cursor = 'grabbing';
      vpOrig.style.cursor = 'grabbing';
      hideCrosshairs();
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isPanning) return;
      panX = e.clientX - startPanX;
      panY = e.clientY - startPanY;
      applyTransform();
    };

    const handleMouseUp = () => {
      isPanning = false;
      if (vpEla) vpEla.style.cursor = 'crosshair';
      if (vpOrig) vpOrig.style.cursor = 'crosshair';
    };

    // Listeners for ELA
    vpEla.addEventListener('mousemove', (e) => { if(!isPanning) handleHover(e, vpEla); else handleMouseMove(e); });
    vpEla.addEventListener('mouseleave', hideCrosshairs);
    vpEla.addEventListener('wheel', (e) => handleWheel(e, vpEla), { passive: false });
    vpEla.addEventListener('mousedown', handleMouseDown);
    
    // Listeners for Orig
    vpOrig.addEventListener('mousemove', (e) => { if(!isPanning) handleHover(e, vpOrig); else handleMouseMove(e); });
    vpOrig.addEventListener('mouseleave', hideCrosshairs);
    vpOrig.addEventListener('wheel', (e) => handleWheel(e, vpOrig), { passive: false });
    vpOrig.addEventListener('mousedown', handleMouseDown);
    
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);

    applyTransform();

    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-[#131313] text-[#e5e2e1] overflow-hidden flex flex-col font-['Geist'] text-[14px]">
      <style dangerouslySetInnerHTML={{__html: `
        .v3-glass-panel {
            background: rgba(28, 27, 27, 0.6);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 0.5px solid rgba(255, 255, 255, 0.1);
        }
        .v3-resize-handle {
            width: 4px;
            cursor: col-resize;
            background: rgba(255, 255, 255, 0.05);
            transition: background 0.2s;
        }
        .v3-resize-handle:hover {
            background: rgba(0, 219, 233, 0.5);
        }
        .pattern-grid-lg {
            background-image: 
                linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px);
            background-size: 40px 40px;
        }
      `}} />

      {/* TopAppBar */}
      <header className="flex justify-between items-center w-full px-6 h-16 bg-[#131313]/80 backdrop-blur-xl border-b border-[#3b494b]/30 shadow-md shrink-0 z-50">
        <div className="flex items-center gap-4">
          <span className="font-['Geist'] text-[24px] font-bold tracking-tighter text-[#00dbe9]">Aletheia</span>
          <div className="h-6 w-px bg-[#849495]/50 mx-2"></div>
          <span className="font-['Space_Mono'] text-[10px] font-bold text-[#b9cacb] uppercase tracking-widest">ELA Workstation</span>
        </div>
        
        {/* Toolbar Actions */}
        <div className="flex items-center gap-1">
          <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#00dbe9] transition-colors rounded">
            <span className="material-symbols-outlined">zoom_in</span>
          </button>
          <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#00dbe9] transition-colors rounded">
            <span className="material-symbols-outlined">pan_tool</span>
          </button>
          <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#00dbe9] transition-colors rounded">
            <span className="material-symbols-outlined">zoom_out_map</span>
          </button>
          <div className="w-px h-4 bg-[#849495]/50 mx-1"></div>
          <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#00dbe9] transition-colors rounded">
            <span className="material-symbols-outlined">restart_alt</span>
          </button>
          <button className="p-2 text-[#b9cacb] hover:bg-[#353534]/50 hover:text-[#00dbe9] transition-colors rounded">
            <span className="material-symbols-outlined">layers</span>
          </button>
          <div className="w-px h-4 bg-[#849495]/50 mx-1"></div>
          <button onClick={onClose} className="p-2 text-[#ff453a] hover:bg-[#ff453a]/10 transition-colors rounded flex items-center gap-2">
            <span className="material-symbols-outlined">close</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold tracking-widest uppercase">Exit</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden pb-8">
        
        {/* Left Panel: Original Image */}
        <section style={{ width: leftWidth }} className="flex-shrink-0 flex flex-col relative min-w-[250px] max-w-[50%]">
          <div className="absolute top-4 left-4 z-10 v3-glass-panel px-3 py-1.5 rounded-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-[#b9cacb] text-[16px]">image</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold text-[#b9cacb] uppercase">Original Source</span>
          </div>
          
          <div className="flex-1 bg-[#0e0e0e] relative overflow-hidden flex items-center justify-center p-4">
             <div ref={vpOrigRef} className="relative w-full h-full flex items-center justify-center cursor-crosshair overflow-hidden border border-white/5 shadow-2xl rounded">
                <div ref={innerOrigRef} className="absolute w-[90%] h-[90%] transform-origin-center will-change-transform flex items-center justify-center">
                  <img className="w-full h-full object-contain opacity-80" src={originalImageUrl} alt="Original reference" />
                </div>
                {/* Crosshair */}
                <div ref={chOrigRef} className="absolute w-full h-full top-0 left-0 z-10 pointer-events-none opacity-0 transition-opacity duration-100">
                  <div className="ch-h absolute h-px w-full bg-[#00dbe9]/40 top-1/2" />
                  <div className="ch-v absolute w-px h-full bg-[#00dbe9]/40 left-1/2" />
                </div>
             </div>
          </div>
        </section>
        
        {/* Resizer */}
        <div 
          className="v3-resize-handle"
          onMouseDown={(e) => {
            const startX = e.clientX;
            const startWidth = leftWidth;
            const onMouseMove = (moveEvent: MouseEvent) => {
              setLeftWidth(startWidth + (moveEvent.clientX - startX));
            };
            const onMouseUp = () => {
              document.removeEventListener("mousemove", onMouseMove);
              document.removeEventListener("mouseup", onMouseUp);
            };
            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
          }}
        ></div>

        {/* Center Panel: ELA Heatmap */}
        <section className="flex-1 flex flex-col relative border-l border-[#3b494b]/20 min-w-[400px]">
          <div className="absolute top-4 left-4 z-10 v3-glass-panel px-3 py-1.5 rounded-lg flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00dbe9] text-[16px]">biotech</span>
            <span className="font-['Space_Mono'] text-[10px] font-bold text-[#00dbe9] uppercase tracking-widest">ELA Heatmap</span>
          </div>
          <div className="absolute top-4 right-4 z-10 v3-glass-panel px-3 py-1.5 rounded-lg flex items-center gap-3">
            <span className="font-['Space_Mono'] text-[12px] text-[#b9cacb]">Low</span>
            <div className="w-24 h-2 rounded bg-gradient-to-r from-[#00dbe9] via-[#e9b3ff] to-[#ff007f]"></div>
            <span className="font-['Space_Mono'] text-[12px] text-[#b9cacb]">High</span>
          </div>

          <div className="flex-1 bg-[#0e0e0e] relative overflow-hidden flex items-center justify-center p-4 pattern-grid-lg">
             <div ref={vpElaRef} className="relative w-full h-full flex items-center justify-center cursor-crosshair overflow-hidden border border-[#849495]/30 shadow-[0_0_40px_rgba(0,219,233,0.1)] rounded">
                <div ref={innerElaRef} className="absolute w-[90%] h-[90%] transform-origin-center will-change-transform flex items-center justify-center">
                  <img className="w-full h-full object-contain mix-blend-screen opacity-90" src={elaImageUrl} alt="ELA Heatmap" />
                </div>
                {/* Overlay Grid */}
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'linear-gradient(to right, rgba(0,219,233,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,219,233,0.1) 1px, transparent 1px)', backgroundSize: '10% 10%' }}></div>
                
                {/* Crosshair */}
                <div ref={chElaRef} className="absolute w-full h-full top-0 left-0 z-20 pointer-events-none opacity-0 transition-opacity duration-100">
                  <div className="ch-h absolute h-px w-full bg-[#00dbe9]/60 top-1/2 shadow-[0_0_8px_#00dbe9]" />
                  <div className="ch-v absolute w-px h-full bg-[#00dbe9]/60 left-1/2 shadow-[0_0_8px_#00dbe9]" />
                </div>
             </div>
          </div>
        </section>

        {/* Right Panel: Inspector */}
        <aside className="w-80 shrink-0 bg-[#0e0e0e]/90 backdrop-blur-2xl border-l border-[#3b494b]/30 shadow-2xl flex flex-col h-full overflow-y-auto">
          <div className="p-6 flex flex-col gap-6">
            
            {/* Header */}
            <div>
              <h2 className="font-['Geist'] text-[18px] font-semibold text-[#00dbe9] mb-1">Analysis Inspector</h2>
              <p className="font-['Space_Mono'] text-[12px] text-[#b9cacb]">Job ID: ELA-992-FX</p>
            </div>
            
            {/* Global Verdict */}
            <div className={`v3-glass-panel p-4 rounded-lg border-l-2 ${isHighRisk ? 'border-l-[#ff007f]' : score > 20 ? 'border-l-[#ffb4ab]' : 'border-l-[#00dbe9]'}`}>
              <p className="font-['Space_Mono'] text-[10px] font-bold text-[#b9cacb] mb-2 tracking-widest uppercase">Global Verdict</p>
              <div className="flex items-center justify-between">
                <span className={`font-['Geist'] text-[15px] font-semibold ${isHighRisk ? 'text-[#ff007f]' : 'text-[#00dbe9]'}`}>
                  [{data.interpretation || (isHighRisk ? 'Manipulated' : 'Authentic')}]
                </span>
                <span className="font-['Space_Mono'] text-[11px] text-[#b9cacb] bg-[#353534]/50 px-2 py-1 rounded">
                  {isHighRisk ? 'High Severity' : score < 15 ? 'Low Variance' : 'Verified'}
                </span>
              </div>
            </div>
            
            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-px bg-[#3b494b]/30 rounded-lg overflow-hidden border border-[#3b494b]/30">
              <div className="bg-[#201f1f] p-3 flex flex-col">
                <span className="font-['Space_Mono'] text-[10px] font-bold text-[#b9cacb] mb-1 tracking-widest uppercase">Anomaly Index</span>
                <span className="font-['Space_Mono'] text-[18px] text-[#00dbe9]">{score.toFixed(1)}%</span>
              </div>
              <div className="bg-[#201f1f] p-3 flex flex-col">
                <span className="font-['Space_Mono'] text-[10px] font-bold text-[#b9cacb] mb-1 tracking-widest uppercase">Splicing Prob.</span>
                <span className={`font-['Space_Mono'] text-[18px] ${isHighRisk ? 'text-[#ff007f]' : 'text-[#e9b3ff]'}`}>
                  {score.toFixed(1)}%
                </span>
              </div>
            </div>
            
            {/* Heatmap Stats */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-[#b9cacb]" />
                <h3 className="font-['Geist'] text-[14px] text-[#e5e2e1]">Heatmap Statistics</h3>
              </div>
              <div className="space-y-2 font-['Space_Mono'] text-[12px]">
                <div className="flex justify-between items-center py-1 border-b border-[#3b494b]/20">
                  <span className="text-[#b9cacb]">Min Intensity</span>
                  <span className="text-[#e5e2e1]">{(data as Record<string, number>).min_difference?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-[#3b494b]/20">
                  <span className="text-[#b9cacb]">Max Intensity</span>
                  <span className="text-[#ff007f]">{(data as Record<string, number>).max_difference?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-[#3b494b]/20">
                  <span className="text-[#b9cacb]">Avg Intensity</span>
                  <span className="text-[#00dbe9]">{(data as Record<string, number>).average_difference?.toFixed(2) || "0.00"}</span>
                </div>
              </div>
            </div>
            
            {/* Action */}
            <div className="mt-auto pt-4">
              <button
                onClick={async () => {
                  try {
                    const blob = await reportsApi.downloadInvestigationReport(caseId);
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `aletheia-report-${caseId.substring(0, 8)}.pdf`;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                  } catch (e) {
                    console.error("Failed to download report", e);
                  }
                }}
                className="w-full bg-[#353534]/30 hover:bg-[#353534]/50 border border-[#3b494b]/50 text-[#00dbe9] font-['Geist'] text-[14px] py-2 rounded transition-colors flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                Generate Report
              </button>
            </div>
          </div>
        </aside>

      </main>

      {/* Footer Status Bar */}
      <footer className="fixed bottom-0 w-full z-50 flex justify-between items-center px-6 py-1.5 bg-[#1c1b1b]/95 backdrop-blur-md border-t border-[#3b494b]/40">
        <div className="flex items-center gap-6 font-['Space_Mono'] text-[12px] text-[#b9cacb]">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00dbe9] animate-pulse shadow-[0_0_6px_#00f0ff]"></span>
            Active Tracking
          </span>
          <span className="flex items-center gap-2 border-l border-[#3b494b]/50 pl-6">
            <MapPin className="w-3.5 h-3.5 text-[#00dbe9]" />
            <span ref={hxRef}>0</span>, <span ref={hyRef}>0</span>
          </span>
          <span className="flex items-center gap-2 border-l border-[#3b494b]/50 pl-6">
            <Palette className="w-3.5 h-3.5 text-[#00dbe9]" />
            #000000
          </span>
        </div>
        
        <div className="flex items-center gap-6 font-['Space_Mono'] text-[12px] text-[#b9cacb]">
          <span className="flex items-center gap-2">
            Intensity: <span className="text-[#00dbe9]">0%</span>
          </span>
          <span className="flex items-center gap-2 border-l border-[#3b494b]/50 pl-6">
            Zoom: <span ref={zoomRef} className="text-[#00dbe9]">100%</span>
          </span>
        </div>
      </footer>

    </div>
  );
}
