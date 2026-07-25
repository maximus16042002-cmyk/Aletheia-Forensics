import React, { useState } from "react";
import { AiDetectionResultData } from "../../types/analysis";
import { motion, AnimatePresence } from "framer-motion";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import { Info, AlertTriangle, ChevronDown, ChevronUp, Cpu, ScanLine } from "lucide-react";

interface AiDetectionViewerProps {
  data: AiDetectionResultData;
  originalImageUrl: string;
}

export function AiDetectionViewer({ data, originalImageUrl }: AiDetectionViewerProps) {
  const { verdict, confidence, generator, heuristics } = data;
  const [expandedHeuristic, setExpandedHeuristic] = useState<string | null>(null);
  
  const isGenerated = verdict === "Likely AI Generated" || verdict === "Generated";
  const isPossiblyGenerated = verdict === "Possibly AI Generated";
  const isAuthentic = verdict === "Likely Authentic";
  
  let statusColor = "text-amber-400";
  let strokeColor = "#f59e0b";
  let chartColor = "#fbbf24";
  
  if (isGenerated) {
    statusColor = "text-error";
    strokeColor = "#ffb4ab";
    chartColor = "#ef4444";
  } else if (isPossiblyGenerated) {
    statusColor = "text-amber-400";
    strokeColor = "#f59e0b";
    chartColor = "#f97316";
  } else if (isAuthentic) {
    statusColor = "text-emerald-400";
    strokeColor = "#10b981";
    chartColor = "#10b981";
  }
  
  // Format data for Radar Chart
  const radarData = heuristics?.filter(h => h.name !== "Metadata Analysis").map(h => ({
    subject: h.name.split(' ')[0], // Shorten name for chart
    score: h.score,
    fullMark: 100,
  })) || [];

  return (
    <div className="flex flex-col gap-6 w-full font-body-md">
      
      {/* ── Header ── */}
      <div className="flex justify-between items-end mb-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="font-label-caps text-secondary">Authenticity Analysis Module</span>
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse"></span>
          </div>
          <p className="font-body-md text-on-surface-variant">Deep-scan forensic evaluation for synthetic generation artifacts.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[500px]">
        {/* Left Side: Image and Chart (Spans 8 cols) */}
        <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
            {/* Visual Canvas (Left) */}
            <div className="glass-panel flex flex-col rounded-xl overflow-hidden relative shadow-lg">
              <div className="p-3 border-b border-white/5 flex items-center justify-between z-10 bg-black/20 backdrop-blur-md">
                <span className="font-label-caps text-on-surface tracking-wider">Source Evidence</span>
                <ScanLine className="w-3.5 h-3.5 text-secondary" strokeWidth={1.5} />
              </div>
              
              <div className="flex-1 relative bg-black/40 overflow-hidden flex items-center justify-center p-8 group">
                <img 
                  src={originalImageUrl} 
                  alt="Source evidence" 
                  className="max-w-full max-h-full object-contain filter drop-shadow-2xl z-10 relative"
                />
                
                {/* Scanning Animation Overlay */}
                <motion.div 
                  className="absolute left-0 right-0 h-[2px] bg-secondary/80 shadow-[0_0_15px_rgba(208,188,255,0.8)] z-20"
                  animate={{ top: ["0%", "100%", "0%"] }}
                  transition={{ duration: 4, ease: "linear", repeat: Infinity }}
                />
              </div>
            </div>

            {/* Radar Chart (Right) */}
            <div className="glass-panel rounded-xl p-4 flex flex-col shadow-lg">
              <div className="flex items-center gap-2 mb-2">
                <ScanLine className="w-3.5 h-3.5 text-on-surface-variant" strokeWidth={1.5} />
                <h3 className="font-label-caps text-on-surface-variant tracking-wider">Heuristic Anomaly Mapping</h3>
              </div>
              <p className="text-[11px] text-outline mb-4">Values closer to outer edge indicate higher synthetic anomaly.</p>
              
              <div className="flex-1 w-full min-h-[250px]">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                      <PolarGrid stroke="rgba(255,255,255,0.1)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'monospace' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name="Anomaly Score" dataKey="score" stroke={chartColor} strokeWidth={2} fill={chartColor} fillOpacity={0.3} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'rgba(0,0,0,0.85)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <p className="text-on-surface-variant/50 text-sm font-mono">Radar data unavailable.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Progress Bars */}
          <div className="glass-panel rounded-xl p-6 shadow-lg flex-1 overflow-y-auto max-h-[400px]">
            <h3 className="font-label-caps text-on-surface-variant uppercase tracking-wider mb-6 flex items-center gap-2">
              <Info className="w-3.5 h-3.5" strokeWidth={1.5} />
              Detailed Forensic Breakdown
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
              {heuristics ? heuristics.map((h, idx) => {
                const isHigh = h.score > 50;
                return (
                <div key={idx} className="flex flex-col gap-2">
                  <div className="flex justify-between items-end">
                    <button 
                      onClick={() => setExpandedHeuristic(expandedHeuristic === h.name ? null : h.name)}
                      className="font-medium text-[13px] text-on-surface/80 hover:text-on-surface transition-colors flex items-center gap-1.5 text-left"
                    >
                      {h.name}
                      {expandedHeuristic === h.name ? <ChevronUp className="w-3.5 h-3.5 text-white/40" strokeWidth={1.5} /> : <ChevronDown className="w-3.5 h-3.5 text-white/40" strokeWidth={1.5} />}
                    </button>
                    <div className="flex flex-col items-end">
                      <span className={`font-mono-data font-semibold text-[13px] ${isHigh ? 'text-error' : 'text-emerald-400'}`}>{h.score.toFixed(1)} / 100</span>
                      <span className="font-mono-data text-[10px] text-on-surface-variant mt-0.5">Weight: {h.weight.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden border border-white/5">
                    <motion.div 
                      className={`h-full ${isHigh ? 'bg-error' : 'bg-emerald-500'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${h.score}%` }}
                      transition={{ duration: 1, delay: idx * 0.05, ease: "easeOut" }}
                    />
                  </div>

                  {/* Expandable Explanation */}
                  <AnimatePresence>
                    {expandedHeuristic === h.name && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 pb-1 px-3 mt-1 bg-white/[0.02] rounded-md text-[13px] text-on-surface-variant border border-white/[0.04] leading-relaxed">
                          {h.explanation}
                          {isHigh && (
                            <div className="mt-2 text-error/90 font-medium flex gap-2 items-start text-[12px]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={1.5} />
                              <span>Anomaly detected.</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}) : (
                <div className="col-span-1 md:col-span-2 p-6 text-center text-outline italic text-sm border border-dashed border-white/10 rounded-lg">
                  Detailed heuristics are not available for this analysis.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Analysis Results (Spans 4 cols) */}
        <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
          {/* Main Verdict Card */}
          <div className="glass-panel rounded-xl p-6 relative overflow-hidden flex flex-col items-center text-center">
            <div className={`absolute top-0 left-0 w-full h-1 ${isGenerated ? 'bg-error' : isPossiblyGenerated ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            
            <p className="font-mono-data text-[10px] text-on-surface-variant uppercase tracking-widest mb-4">Overall Confidence</p>
            
            <div className="relative w-32 h-32 flex items-center justify-center mb-6">
              <svg className="w-full h-full transform -rotate-90 z-10 relative">
                <circle cx="64" cy="64" r="56" className="stroke-white/[0.04]" strokeWidth="12" fill="none" />
                <motion.circle 
                  cx="64" 
                  cy="64" 
                  r="56" 
                  className={isGenerated || isPossiblyGenerated ? 'stroke-error' : 'stroke-emerald-500'} 
                  strokeWidth="12" 
                  fill="none" 
                  strokeDasharray="351.86"
                  initial={{ strokeDashoffset: 351.86 }}
                  animate={{ strokeDashoffset: 351.86 - (351.86 * confidence) / 100 }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10 relative">
                <span className={`text-3xl font-bold font-mono-data ${statusColor}`}>{confidence}%</span>
              </div>
            </div>

            <h3 className="font-title-md font-bold text-on-surface mb-2 tracking-tight uppercase">
              {verdict}
            </h3>
            <p className="text-[13px] mt-1 text-on-surface-variant leading-relaxed">
              Based on mathematical analysis of {heuristics?.length || 10} independent image heuristics.
            </p>
          </div>

          {/* Generator Info */}
          {generator && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-5 glass-panel rounded-xl flex items-center gap-4 relative overflow-hidden`}
              style={{ borderLeftColor: strokeColor, borderLeftWidth: 3 }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <Cpu className="w-6 h-6 relative z-10 text-on-surface" strokeWidth={1.5} />
              <div className="relative z-10">
                <h4 className="font-label-caps text-on-surface-variant tracking-wider mb-0.5">Identified Generator Signature</h4>
                <p className="font-medium text-on-surface text-lg">{generator}</p>
              </div>
            </motion.div>
          )}

          {/* Information Card */}
          <div className="glass-panel rounded-xl p-6 flex-1">
             <h4 className="font-label-caps text-on-surface-variant uppercase tracking-wider mb-2 border-b border-white/5 pb-2">Analysis Guide</h4>
             <p className="text-[12px] text-outline leading-relaxed">
               AI image generators leave specific, invisible patterns in the pixels they create. This tool analyzes high-frequency noise, color artifacts, and structural inconsistencies that are typically produced by Generative Adversarial Networks (GANs) or Diffusion Models.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
