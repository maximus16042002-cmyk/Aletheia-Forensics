import React, { useState } from "react";
import { AiDetectionResultData, AiHeuristic } from "../../types/analysis";
import { motion, AnimatePresence } from "framer-motion";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import { Info, AlertTriangle, ShieldCheck, HelpCircle, AlertOctagon, ChevronDown, ChevronUp, Cpu, ScanLine } from "lucide-react";

interface AiDetectionViewerProps {
  data: AiDetectionResultData;
  originalImageUrl: string;
}

export function AiDetectionViewer({ data, originalImageUrl }: AiDetectionViewerProps) {
  const { verdict, confidence, evidence, generator, heuristics } = data;
  const [expandedHeuristic, setExpandedHeuristic] = useState<string | null>(null);
  
  const isGenerated = verdict === "Likely AI Generated" || verdict === "Generated";
  const isPossiblyGenerated = verdict === "Possibly AI Generated";
  const isAuthentic = verdict === "Likely Authentic";
  
  let statusColor = "text-amber-500 border-amber-500/30 bg-amber-500/10";
  let icon = <HelpCircle className="w-8 h-8" />;
  
  if (isGenerated) {
    statusColor = "text-red-500 border-red-500/30 bg-red-500/10";
    icon = <AlertOctagon className="w-8 h-8" />;
  } else if (isPossiblyGenerated) {
    statusColor = "text-orange-500 border-orange-500/30 bg-orange-500/10";
    icon = <AlertTriangle className="w-8 h-8" />;
  } else if (isAuthentic) {
    statusColor = "text-emerald-500 border-emerald-500/30 bg-emerald-500/10";
    icon = <ShieldCheck className="w-8 h-8" />;
  }
  
  // Format data for Radar Chart
  const radarData = heuristics?.filter(h => h.name !== "Metadata Analysis").map(h => ({
    subject: h.name.split(' ')[0], // Shorten name for chart
    score: h.score,
    fullMark: 100,
  })) || [];

  return (
    <div className="flex flex-col h-full gap-6">
      
      {/* Top Section: Overview & Gauge */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className={`col-span-1 md:col-span-2 p-6 rounded-xl border ${statusColor} flex items-center gap-6 shadow-sm backdrop-blur-sm relative overflow-hidden`}>
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="w-16 h-16 rounded-full bg-background/50 flex items-center justify-center shrink-0 z-10 shadow-inner"
          >
             {icon}
          </motion.div>
          <div className="z-10">
              <p className="font-mono text-xs opacity-70 mb-1 tracking-wider uppercase">Forensic Verdict</p>
              <h2 className="text-3xl font-bold tracking-tight uppercase drop-shadow-md">{verdict}</h2>
              <p className="text-sm mt-2 opacity-80 max-w-lg">
                Based on mathematical analysis of {heuristics?.length || 10} independent image heuristics.
              </p>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-64 bg-gradient-to-l from-current/10 to-transparent pointer-events-none" />
        </div>

        <div className="col-span-1 p-6 bg-surface-container-lowest rounded-xl border border-outline-variant/20 flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
           <p className="font-mono text-xs text-on-surface-variant uppercase tracking-widest mb-4">Overall Confidence</p>
           
           <div className="relative w-32 h-32 flex items-center justify-center">
             <svg className="w-full h-full transform -rotate-90">
               <circle cx="64" cy="64" r="56" className="stroke-outline-variant/20" strokeWidth="12" fill="none" />
               <motion.circle 
                 cx="64" 
                 cy="64" 
                 r="56" 
                 className={`${isGenerated || isPossiblyGenerated ? 'stroke-red-500' : isAuthentic ? 'stroke-emerald-500' : 'stroke-amber-500'}`} 
                 strokeWidth="12" 
                 fill="none" 
                 strokeDasharray="351.86"
                 initial={{ strokeDashoffset: 351.86 }}
                 animate={{ strokeDashoffset: 351.86 - (351.86 * confidence) / 100 }}
                 transition={{ duration: 1.5, ease: "easeOut" }}
                 strokeLinecap="round"
               />
             </svg>
             <div className="absolute inset-0 flex flex-col items-center justify-center">
               <span className="text-3xl font-bold font-mono tracking-tighter">{confidence}%</span>
             </div>
           </div>
        </div>

      </div>

      {generator && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-primary/10 border border-primary/20 rounded-xl text-primary flex items-center gap-4"
        >
          <Cpu className="w-6 h-6" />
          <div>
            <h4 className="font-mono text-xs uppercase tracking-wider opacity-80">Identified Generator Signature</h4>
            <p className="font-bold text-lg">{generator}</p>
          </div>
        </motion.div>
      )}

      {/* Middle Section: Image & Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[400px]">
        
        {/* Visual Canvas (Left) */}
        <div className="flex flex-col bg-surface-container-lowest rounded-xl border border-outline-variant/20 overflow-hidden relative shadow-inner">
          <div className="absolute top-0 inset-x-0 h-10 bg-black/60 backdrop-blur-md border-b border-outline-variant/20 z-10 flex items-center px-4 justify-between">
            <span className="font-mono text-[10px] text-white/50 tracking-widest uppercase">Source Evidence</span>
            <ScanLine className="w-4 h-4 text-primary/50" />
          </div>
          
          <div className="flex-1 relative bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDUpIi8+PHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] bg-repeat overflow-hidden flex items-center justify-center p-12 group">
             <img 
                src={originalImageUrl} 
                alt="Source evidence" 
                className="max-w-full max-h-full object-contain filter drop-shadow-2xl z-10 relative"
             />
             
             {/* Scanning Animation Overlay */}
             <motion.div 
               className="absolute left-0 right-0 h-1 bg-primary/50 shadow-[0_0_15px_rgba(var(--color-primary),0.8)] z-20"
               animate={{ top: ["0%", "100%", "0%"] }}
               transition={{ duration: 4, ease: "linear", repeat: Infinity }}
             />
             <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none z-10 mix-blend-overlay" />
          </div>
        </div>

        {/* Radar Chart (Right) */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 p-6 flex flex-col shadow-inner">
          <h3 className="font-mono text-xs text-on-surface-variant uppercase tracking-widest mb-2 flex items-center gap-2">
            <ScanLine className="w-4 h-4" />
            Heuristic Anomaly Mapping
          </h3>
          <p className="text-xs text-on-surface-variant/70 mb-4">Values closer to outer edge indicate higher synthetic anomaly.</p>
          
          <div className="flex-1 min-h-[300px] w-full">
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'monospace' }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar name="Anomaly Score" dataKey="score" stroke="#3b82f6" strokeWidth={2} fill="#3b82f6" fillOpacity={0.2} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }}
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

      {/* Bottom Section: Detailed Progress Bars */}
      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/20 p-6 shadow-inner">
        <h3 className="font-mono text-xs text-on-surface-variant uppercase tracking-widest mb-6 flex items-center gap-2">
          <Info className="w-4 h-4" />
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
                  className="font-medium text-sm text-on-surface hover:text-primary transition-colors flex items-center gap-1 text-left"
                >
                  {h.name}
                  {expandedHeuristic === h.name ? <ChevronUp className="w-3 h-3 text-on-surface-variant" /> : <ChevronDown className="w-3 h-3 text-on-surface-variant" />}
                </button>
                <div className="flex flex-col items-end">
                  <span className={`font-mono font-bold text-sm ${isHigh ? 'text-red-400' : 'text-emerald-400'}`}>{h.score.toFixed(1)} / 100</span>
                  <span className="font-mono text-[10px] text-on-surface-variant">Weight: {h.weight.toFixed(2)}</span>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  className={`h-full ${isHigh ? 'bg-red-500' : 'bg-emerald-500'}`}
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
                    <div className="pt-2 pb-1 px-3 mt-1 bg-white/5 rounded text-xs text-on-surface-variant/80 border border-white/5 leading-relaxed">
                      {h.explanation}
                      {isHigh && (
                        <div className="mt-2 text-red-400/90 font-medium flex gap-2 items-start">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>Anomaly detected.</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}) : (
            <div className="col-span-1 md:col-span-2 p-6 text-center text-on-surface-variant italic text-sm border border-dashed border-white/10 rounded-lg">
              Detailed heuristics are not available for this analysis.
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
}
