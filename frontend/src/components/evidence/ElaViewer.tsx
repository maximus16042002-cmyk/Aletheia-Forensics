import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { ElaResultData } from "../../types/analysis";

interface ElaViewerProps {
  data: ElaResultData;
  originalImageUrl: string;
  elaImageUrl: string;
}

interface CursorState {
  // Normalized 0..1 position within the image render area
  nx: number;
  ny: number;
  // Pixel coords within the image's natural resolution (approximated)
  px: number;
  py: number;
  // ELA intensity 0..255 sampled from the heatmap canvas
  elaValue: number;
  // Whether cursor is inside the image area
  inside: boolean;
}

// Derive a risk label from ELA sampled value
function getRisk(v: number): { label: string; color: string } {
  if (v > 160) return { label: "High", color: "#ef4444" };
  if (v > 80)  return { label: "Medium", color: "#f59e0b" };
  return { label: "Low", color: "#10b981" };
}

// ColorScale helper
function colorScaleLabel(v: number) {
  if (v > 200) return "🔴 Critical";
  if (v > 140) return "🟠 Elevated";
  if (v > 80)  return "🟡 Moderate";
  if (v > 40)  return "🟢 Minimal";
  return "⚪ Baseline";
}

// ───────────────────────────────────────────────
// Sub-component: interactive inspection panel
// ───────────────────────────────────────────────
interface InspectorPanelProps {
  imageUrl: string;
  altText: string;
  accentColor: string;
  label: string;
  cursor: CursorState;
  onCursorChange: (c: CursorState) => void;
  magnifierScale: number;
  showHighlightHint?: boolean;
  highAnomalyNx?: number;
  highAnomalyNy?: number;
  // For sampling ELA pixel colour
  isHeatmap?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

function InspectorPanel({
  imageUrl, altText, accentColor, label, cursor,
  onCursorChange, magnifierScale, showHighlightHint,
  highAnomalyNx = 0.5, highAnomalyNy = 0.33,
  isHeatmap, onCanvasReady,
}: InspectorPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Spring-animated cursor position (0..1)
  const mx = useMotionValue(cursor.nx);
  const my = useMotionValue(cursor.ny);
  const springX = useSpring(mx, { stiffness: 280, damping: 30, mass: 0.5 });
  const springY = useSpring(my, { stiffness: 280, damping: 30, mass: 0.5 });

  useEffect(() => { if (cursor.inside) { mx.set(cursor.nx); my.set(cursor.ny); } }, [cursor.nx, cursor.ny, cursor.inside, mx, my]);

  // Draw image onto offscreen canvas for pixel sampling
  useEffect(() => {
    if (!isHeatmap || !imgLoaded || !canvasRef.current || !imgRef.current) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      onCanvasReady?.(canvas);
    }
  }, [imgLoaded, isHeatmap, onCanvasReady]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const nx = Math.max(0, Math.min(1, relX / rect.width));
    const ny = Math.max(0, Math.min(1, relY / rect.height));

    let elaValue = cursor.elaValue;
    if (isHeatmap && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        const sx = Math.floor(nx * canvas.width);
        const sy = Math.floor(ny * canvas.height);
        const px = ctx.getImageData(Math.min(sx, canvas.width - 1), Math.min(sy, canvas.height - 1), 1, 1);
        // Average R+G channels as ELA proxy (heatmap is typically red-orange)
        elaValue = Math.round((px.data[0] + px.data[1]) / 2);
      }
    }

    const naturalW = imgRef.current?.naturalWidth || rect.width;
    const naturalH = imgRef.current?.naturalHeight || rect.height;

    onCursorChange({
      nx, ny,
      px: Math.round(nx * naturalW),
      py: Math.round(ny * naturalH),
      elaValue,
      inside: true,
    });
  }, [cursor.elaValue, isHeatmap, onCursorChange]);

  const handleMouseLeave = useCallback(() => {
    onCursorChange({ ...cursor, inside: false });
  }, [cursor, onCursorChange]);

  // Sizes for magnifier / inspection window
  const INSPECT_SIZE = 96;
  const MAG_INNER = INSPECT_SIZE / magnifierScale;

  return (
    <div className="flex flex-col gap-2">
      {/* Label bar */}
      <div className="flex justify-between items-center px-1">
        <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: accentColor }}>
          {label}
        </span>
        {cursor.inside && (
          <span className="font-mono text-[10px] text-white/40">
            {cursor.px}px × {cursor.py}px
          </span>
        )}
      </div>

      {/* Image container */}
      <div
        ref={containerRef}
        className="relative rounded-xl overflow-hidden cursor-crosshair select-none"
        style={{ height: 400, background: "#000", border: `1px solid ${accentColor}30` }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Hidden canvas for pixel sampling (heatmap only) */}
        {isHeatmap && <canvas ref={canvasRef} className="hidden" />}

        {/* Main image */}
        <img
          ref={imgRef}
          src={imageUrl}
          alt={altText}
          className="w-full h-full object-contain"
          onLoad={() => setImgLoaded(true)}
          crossOrigin="anonymous"
        />

        {/* Highest anomaly hint — subtle, not locked */}
        {showHighlightHint && (
          <div
            className="absolute pointer-events-none rounded-sm"
            style={{
              left: `${highAnomalyNx * 100}%`,
              top: `${highAnomalyNy * 100}%`,
              width: 48, height: 48,
              transform: "translate(-50%, -50%)",
              border: `1px dashed ${accentColor}50`,
              boxShadow: `0 0 12px ${accentColor}20`,
            }}
          />
        )}

        {/* Animated crosshair + inspection window */}
        {cursor.inside && (
          <>
            {/* Vertical crosshair */}
            <motion.div
              className="absolute top-0 bottom-0 w-px pointer-events-none"
              style={{
                left: springX.get() !== 0 ? undefined : `${cursor.nx * 100}%`,
                x: springX,
                background: `${accentColor}60`,
                translateX: "-50%",
                translateY: 0,
              }}
            >
              {/* Implemented differently below using transform */}
            </motion.div>
            
            {/* Crosshair H */}
            <motion.div
              className="absolute left-0 right-0 pointer-events-none"
              style={{
                top: 0,
                height: "1px",
                y: springY,
                background: `${accentColor}60`,
                scaleX: 1,
              }}
            />

            {/* Use a single positioned div for the crosshair centre */}
            <motion.div
              className="absolute pointer-events-none"
              style={{
                left: `${cursor.nx * 100}%`,
                top: `${cursor.ny * 100}%`,
                x: springX,
                y: springY,
              }}
            >
              {/* Crosshair lines */}
              <div className="absolute" style={{
                width: "100vw", height: 1, background: `${accentColor}50`,
                top: 0, left: "-50vw",
              }} />
              <div className="absolute" style={{
                height: "100vh", width: 1, background: `${accentColor}50`,
                left: 0, top: "-50vh",
              }} />

              {/* Inspection window */}
              <div
                className="absolute rounded-sm overflow-hidden"
                style={{
                  width: INSPECT_SIZE, height: INSPECT_SIZE,
                  transform: "translate(-50%, -50%)",
                  border: `1.5px solid ${accentColor}`,
                  boxShadow: `0 0 0 1px rgba(0,0,0,0.4), 0 0 20px ${accentColor}30`,
                  background: "transparent",
                  pointerEvents: "none",
                }}
              >
                {/* Corner ticks */}
                {[
                  ["top-0 left-0 border-t border-l"],
                  ["top-0 right-0 border-t border-r"],
                  ["bottom-0 left-0 border-b border-l"],
                  ["bottom-0 right-0 border-b border-r"],
                ].map((cls, i) => (
                  <div key={i} className={`absolute ${cls[0]} w-3 h-3`} style={{ borderColor: accentColor }} />
                ))}
                {/* Centre dot */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: accentColor }} />
                </div>
              </div>

              {/* Magnifier bubble */}
              <div
                className="absolute rounded-md overflow-hidden"
                style={{
                  width: INSPECT_SIZE,
                  height: INSPECT_SIZE,
                  left: INSPECT_SIZE / 2 + 8,
                  top: -(INSPECT_SIZE / 2),
                  border: `1px solid ${accentColor}80`,
                  boxShadow: `0 4px 20px rgba(0,0,0,0.5)`,
                  background: "#000",
                  pointerEvents: "none",
                  overflow: "hidden",
                }}
              >
                <img
                  src={imageUrl}
                  alt=""
                  style={{
                    width: `${magnifierScale * 100}%`,
                    height: `${magnifierScale * 100}%`,
                    maxWidth: "none",
                    position: "absolute",
                    left: `-${cursor.nx * magnifierScale * 100 - 50}%`,
                    top: `-${cursor.ny * magnifierScale * 100 - 50}%`,
                    imageRendering: "pixelated",
                  }}
                />
                <div className="absolute bottom-0 left-0 right-0 text-center font-mono text-[8px] text-white/60 bg-black/60 py-0.5">
                  {magnifierScale}× zoom
                </div>
              </div>
            </motion.div>
          </>
        )}

        {/* Live tooltip card */}
        {cursor.inside && isHeatmap && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute bottom-12 left-4 pointer-events-none z-30"
            style={{ minWidth: 180 }}
          >
            <div
              className="rounded-lg border font-mono text-xs"
              style={{
                background: "rgba(0,0,0,0.85)",
                backdropFilter: "blur(12px)",
                borderColor: `${accentColor}40`,
                boxShadow: `0 4px 20px rgba(0,0,0,0.6)`,
                padding: "10px 14px",
              }}
            >
              <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: accentColor }} />
                <span className="text-white/70 uppercase tracking-widest text-[9px]">Live Inspection</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-6">
                  <span className="text-white/50">ELA Value</span>
                  <span className="text-white font-bold">{cursor.elaValue}</span>
                </div>
                <div className="flex justify-between gap-6">
                  <span className="text-white/50">Normalized</span>
                  <span className="text-white">{(cursor.elaValue / 255).toFixed(3)}</span>
                </div>
                <div className="flex justify-between gap-6">
                  <span className="text-white/50">Rel. Diff</span>
                  <span className="text-white">{((cursor.elaValue / 255) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between gap-6">
                  <span className="text-white/50">Local Risk</span>
                  <span className="font-bold" style={{ color: getRisk(cursor.elaValue).color }}>
                    {getRisk(cursor.elaValue).label}
                  </span>
                </div>
                <div className="flex justify-between gap-6">
                  <span className="text-white/50">Color Scale</span>
                  <span className="text-white">{colorScaleLabel(cursor.elaValue)}</span>
                </div>
                <div className="pt-1 border-t border-white/10 flex justify-between gap-6">
                  <span className="text-white/50">X</span>
                  <span className="text-white">{cursor.px}</span>
                  <span className="text-white/50">Y</span>
                  <span className="text-white">{cursor.py}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Color scale legend */}
        <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
          <div className="flex justify-between text-[9px] font-mono text-white/40 mb-1">
            <span>Low Error</span><span>High Error</span>
          </div>
          <div
            className="h-1.5 rounded-full border border-white/10"
            style={{ background: "linear-gradient(to right, #0d1117, #1e3a5f, #f59e0b, #ef4444)" }}
          />
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────────────────────────
// Main ElaViewer
// ───────────────────────────────────────────────
export function ElaViewer({ data, originalImageUrl, elaImageUrl }: ElaViewerProps) {
  const score = data.ela_anomaly_score || 0;
  const isHighRisk = score > 60;
  const isMediumRisk = score > 35 && score <= 60;

  const ringColor = isHighRisk ? "text-red-400" : isMediumRisk ? "text-amber-400" : "text-emerald-400";
  const strokeColor = isHighRisk ? "#ef4444" : isMediumRisk ? "#f59e0b" : "#10b981";
  const dashArray = `${score}, 100`;

  const [magnifierScale, setMagnifierScale] = useState(2);

  // Shared cursor state
  const [cursor, setCursor] = useState<CursorState>({
    nx: 0.5, ny: 0.33, px: 0, py: 0, elaValue: 0, inside: false,
  });

  // Smooth motion values for the original-image crosshair mirror
  const mirrorX = useMotionValue(cursor.nx);
  const mirrorY = useMotionValue(cursor.ny);
  const smoothMirrorX = useSpring(mirrorX, { stiffness: 280, damping: 30 });
  const smoothMirrorY = useSpring(mirrorY, { stiffness: 280, damping: 30 });

  useEffect(() => {
    if (cursor.inside) {
      mirrorX.set(cursor.nx);
      mirrorY.set(cursor.ny);
    }
  }, [cursor.nx, cursor.ny, cursor.inside, mirrorX, mirrorY]);

  const [heatmapCanvas, setHeatmapCanvas] = useState<HTMLCanvasElement | null>(null);

  return (
    <div className="flex flex-col gap-6 w-full">

      {/* Top: controls */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">Magnifier</span>
          {([2, 3, 4] as const).map(s => (
            <button
              key={s}
              onClick={() => setMagnifierScale(s)}
              className="px-2.5 py-1 rounded text-xs font-mono transition-all"
              style={{
                background: magnifierScale === s ? `${strokeColor}20` : "rgba(255,255,255,0.05)",
                border: `1px solid ${magnifierScale === s ? strokeColor : "rgba(255,255,255,0.1)"}`,
                color: magnifierScale === s ? strokeColor : "rgba(255,255,255,0.5)",
              }}
            >
              {s}×
            </button>
          ))}
        </div>
        {cursor.inside && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-4 font-mono text-[11px] text-white/60"
          >
            <span>X: <strong className="text-white">{cursor.px}</strong></span>
            <span>Y: <strong className="text-white">{cursor.py}</strong></span>
            <span>ELA: <strong style={{ color: getRisk(cursor.elaValue).color }}>{cursor.elaValue}</strong></span>
            <span>Risk: <strong style={{ color: getRisk(cursor.elaValue).color }}>{getRisk(cursor.elaValue).label}</strong></span>
          </motion.div>
        )}
      </div>

      {/* Image grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Original (col 4) — synchronized mirror crosshair */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          <div className="flex justify-between items-center px-1">
            <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">Source Evidence</span>
            {cursor.inside && (
              <span className="font-mono text-[9px] text-white/30">{cursor.px}px × {cursor.py}px</span>
            )}
          </div>
          <div
            className="relative rounded-xl overflow-hidden"
            style={{ height: 400, background: "#000", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <img src={originalImageUrl} alt="Original Evidence" className="w-full h-full object-contain" />

            {/* Mirrored crosshair on original */}
            {cursor.inside && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{ left: 0, top: 0, right: 0, bottom: 0 }}
              >
                {/* Horizontal line */}
                <motion.div
                  className="absolute left-0 right-0"
                  style={{ height: 1, background: "rgba(99,179,237,0.5)", y: smoothMirrorY, top: 0, scaleY: 1 }}
                />
                {/* Vertical line */}
                <motion.div
                  className="absolute top-0 bottom-0"
                  style={{ width: 1, background: "rgba(99,179,237,0.5)", x: smoothMirrorX, left: 0 }}
                />
                {/* Centre marker */}
                <motion.div
                  className="absolute w-5 h-5 rounded-full"
                  style={{
                    border: "1.5px solid rgba(99,179,237,0.8)",
                    x: smoothMirrorX,
                    y: smoothMirrorY,
                    translateX: "-50%",
                    translateY: "-50%",
                    top: 0, left: 0,
                  }}
                />
              </motion.div>
            )}

            {/* Magnifier on original */}
            {cursor.inside && (
              <div
                className="absolute bottom-12 right-3 rounded-md overflow-hidden pointer-events-none z-30"
                style={{
                  width: 90, height: 90,
                  border: "1px solid rgba(99,179,237,0.4)",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
                  background: "#000",
                }}
              >
                <img
                  src={originalImageUrl}
                  alt=""
                  style={{
                    width: `${magnifierScale * 100}%`,
                    height: `${magnifierScale * 100}%`,
                    maxWidth: "none",
                    position: "absolute",
                    left: `-${cursor.nx * magnifierScale * 100 - 50}%`,
                    top: `-${cursor.ny * magnifierScale * 100 - 50}%`,
                    imageRendering: "pixelated",
                  }}
                />
                <div className="absolute bottom-0 left-0 right-0 text-center font-mono text-[8px] text-white/50 bg-black/60 py-0.5">
                  {magnifierScale}× zoom
                </div>
              </div>
            )}

            {/* Color scale legend */}
            <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
              <div className="flex justify-between text-[9px] font-mono text-white/30 mb-1">
                <span>Source Image</span>
              </div>
            </div>
          </div>
        </div>

        {/* ELA Heatmap (col 5) */}
        <div className="lg:col-span-5">
          <InspectorPanel
            imageUrl={elaImageUrl}
            altText="ELA Heatmap"
            accentColor="#F97316"
            label="🔥 ELA Heatmap — Hover to inspect"
            cursor={cursor}
            onCursorChange={setCursor}
            magnifierScale={magnifierScale}
            showHighlightHint
            highAnomalyNx={0.5}
            highAnomalyNy={0.33}
            isHeatmap
            onCanvasReady={setHeatmapCanvas}
          />
        </div>

        {/* Stats panel (col 3) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="bg-surface-container-low border border-white/10 rounded-xl p-5 flex flex-col gap-5 h-[420px] overflow-y-auto">

            {/* Score ring */}
            <div>
              <span className="font-mono text-[9px] uppercase tracking-widest text-white/40 block mb-3">Anomaly Score</span>
              <div className="relative w-24 h-24 flex items-center justify-center mx-auto">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={strokeColor} strokeDasharray={dashArray} strokeLinecap="round" strokeWidth="3" />
                </svg>
                <div className={`absolute font-bold text-2xl font-mono ${ringColor}`}>{score.toFixed(0)}</div>
              </div>
            </div>

            {/* Risk */}
            <div className="pt-3 border-t border-white/5">
              <span className="font-mono text-[9px] uppercase tracking-widest text-white/40 block mb-2">Risk Level</span>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full animate-pulse" style={{ background: strokeColor, boxShadow: `0 0 8px ${strokeColor}80` }} />
                <span className="font-bold text-sm" style={{ color: strokeColor }}>
                  {isHighRisk ? "High" : isMediumRisk ? "Medium" : "Low"}
                </span>
              </div>
            </div>

            {/* Live ELA stats while hovering */}
            {cursor.inside && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-3 border-t border-white/5"
              >
                <span className="font-mono text-[9px] uppercase tracking-widest text-white/40 block mb-3">Live Cursor</span>
                <div className="space-y-2">
                  {[
                    ["ELA Intensity", cursor.elaValue],
                    ["Normalized Score", (cursor.elaValue / 255).toFixed(3)],
                    ["Risk", getRisk(cursor.elaValue).label],
                    ["X", cursor.px],
                    ["Y", cursor.py],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="flex justify-between items-center">
                      <span className="font-mono text-[10px] text-white/40">{k}</span>
                      <span className="font-mono text-[10px] text-white">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Static metrics */}
            <div className="pt-3 border-t border-white/5">
              <span className="font-mono text-[9px] uppercase tracking-widest text-white/40 block mb-3">Key Metrics</span>
              <div className="space-y-2">
                {[
                  ["Max Diff Variance", data.max_difference || 0],
                  ["Avg Difference", data.average_difference || 0],
                  ["Regions Detected", data.number_of_connected_high_difference_regions || 0],
                  ["Pixels > Threshold", `${((data.percentage_of_pixels_above_threshold || 0)).toFixed(1)}%`],
                ].map(([k, v]) => (
                  <div key={String(k)} className="flex justify-between items-center border-b border-white/5 pb-1.5">
                    <span className="font-mono text-[10px] text-white/40">{k}</span>
                    <span className="font-mono text-[10px] text-white">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Verdict card */}
      <div
        className="rounded-xl p-6 relative overflow-hidden"
        style={{
          borderLeft: `4px solid ${strokeColor}`,
          background: `${strokeColor}08`,
          border: `1px solid ${strokeColor}20`,
          borderLeftColor: strokeColor,
          borderLeftWidth: 4,
        }}
      >
        <div
          className="absolute right-0 top-0 w-64 h-full pointer-events-none"
          style={{ background: `linear-gradient(to left, ${strokeColor}15, transparent)` }}
        />
        <div className="flex items-start gap-4 relative z-10">
          <div
            className="w-10 h-10 rounded flex items-center justify-center shrink-0 mt-1"
            style={{ background: `${strokeColor}20`, border: `1px solid ${strokeColor}40`, color: strokeColor }}
          >
            <span className="material-symbols-outlined">gavel</span>
          </div>
          <div>
            <h3 className="font-semibold text-white mb-2">
              Forensic Verdict: {isHighRisk ? "Likely Manipulated" : isMediumRisk ? "Suspicious" : "Authentic"}
            </h3>
            <p className="text-sm text-white/50 leading-relaxed max-w-4xl">
              {data.interpretation ||
                (isHighRisk
                  ? "Analysis reveals significant disparities in error levels. Distinct high-error regions strongly suggest elements were composited or re-saved at a different compression ratio than the base image."
                  : "Analysis reveals consistent error levels across the image, typical of authentic, unedited files.")}
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
