import React, { useState, useEffect, useRef } from "react";
import { 
  Bot, 
  Send, 
  Sparkles, 
  X, 
  ShieldAlert, 
  ShieldCheck, 
  FileCheck2, 
  Scale, 
  Eye, 
  HelpCircle, 
  Copy, 
  Check, 
  Loader2, 
  RefreshCw,
  Cpu
} from "lucide-react";
import { agentApi, AgentAuditResponse } from "../../api/agent";
import { toast } from "sonner";

interface Message {
  role: "user" | "agent";
  content: string;
  engine?: string;
  timestamp: string;
}

interface ForensicAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  caseId: string;
  evidenceId: string;
  evidenceFilename: string;
}

export function ForensicAgentDrawer({
  isOpen,
  onClose,
  caseId,
  evidenceId,
  evidenceFilename
}: ForensicAgentDrawerProps) {
  const [activeTab, setActiveTab] = useState<"chat" | "audit">("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [auditData, setAuditData] = useState<AgentAuditResponse | null>(null);
  const [isLoadingAudit, setIsLoadingAudit] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize greeting on open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          role: "agent",
          content: `### Forensic Co-Pilot Active\n\nI have reviewed the forensic dossier and visual telemetry for **\`${evidenceFilename}\`**.\n\nYou can ask me to evaluate physical lighting, explain synthetic frequency anomalies, or draft a formal courtroom witness affidavit.`,
          engine: "Aletheia Judicial AI Subsystem",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      fetchAudit();
    }
  }, [isOpen, evidenceFilename]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchAudit = async () => {
    setIsLoadingAudit(true);
    try {
      const data = await agentApi.getAudit(caseId, evidenceId);
      setAuditData(data);
    } catch (e) {
      console.error("Failed to load agent audit", e);
    } finally {
      setIsLoadingAudit(false);
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputValue.trim();
    if (!textToSend || isSending) return;

    const userMsg: Message = {
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!customText) setInputValue("");
    setIsSending(true);

    try {
      const historyPayload = messages.map(m => ({ role: m.role, content: m.content }));
      const res = await agentApi.chat(caseId, evidenceId, textToSend, historyPayload);

      const agentMsg: Message = {
        role: "agent",
        content: res.response,
        engine: res.engine,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, agentMsg]);
    } catch (err: any) {
      console.error("Agent chat error:", err);
      toast.error("Agent Service Error", { description: "Failed to communicate with the forensic reasoning engine." });
    } finally {
      setIsSending(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success("Copied to clipboard", { description: "Statement ready for paste into case filing." });
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-xl h-full bg-[#111112] border-l border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#161618] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#00dbe9]/20 to-[#9d4edd]/20 border border-[#00dbe9]/40 flex items-center justify-center text-[#00dbe9] shadow-[0_0_15px_rgba(0,219,233,0.2)]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-['Geist'] text-sm font-semibold text-white tracking-tight">Forensic AI Co-Pilot</h2>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono-data bg-[#00dbe9]/10 text-[#00dbe9] border border-[#00dbe9]/30">
                  ONLINE
                </span>
              </div>
              <p className="text-[11px] text-[#8c909f] font-mono-data truncate max-w-xs">{evidenceFilename}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-[#141416] px-5 gap-4 text-xs font-['Geist'] shrink-0">
          <button
            onClick={() => setActiveTab("chat")}
            className={`py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "chat"
                ? "border-[#00dbe9] text-[#00dbe9]"
                : "border-transparent text-white/50 hover:text-white"
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Interactive Dialogue
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`py-2.5 font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "audit"
                ? "border-[#00dbe9] text-[#00dbe9]"
                : "border-transparent text-white/50 hover:text-white"
            }`}
          >
            <Scale className="w-3.5 h-3.5" /> Judicial Brief & Checklist
          </button>
        </div>

        {/* Tab Content: Chat */}
        {activeTab === "chat" ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Quick Prompt Pills */}
            <div className="p-3 bg-[#131315] border-b border-white/5 overflow-x-auto flex gap-2 shrink-0">
              <button
                onClick={() => handleSendMessage("Draft a formal courtroom sworn affidavit for this exhibit.")}
                className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-[11px] shrink-0 transition-colors flex items-center gap-1.5"
              >
                <Scale className="w-3 h-3 text-[#00dbe9]" /> Courtroom Affidavit
              </button>
              <button
                onClick={() => handleSendMessage("Analyze corneal reflections, pupils, and facial lighting consistency.")}
                className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-[11px] shrink-0 transition-colors flex items-center gap-1.5"
              >
                <Eye className="w-3 h-3 text-[#d0bcff]" /> Eyes & Lighting
              </button>
              <button
                onClick={() => handleSendMessage("Explain the technical evidence behind why this image is flagged as synthetic.")}
                className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-[11px] shrink-0 transition-colors flex items-center gap-1.5"
              >
                <Cpu className="w-3 h-3 text-[#ffb4ab]" /> Why Synthetic?
              </button>
            </div>

            {/* Message Thread */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-white/40 font-mono-data">
                    <span>{m.role === "user" ? "INVESTIGATOR" : "FORENSIC AGENT"}</span>
                    <span>•</span>
                    <span>{m.timestamp}</span>
                  </div>

                  <div
                    className={`max-w-[88%] rounded-2xl p-4 text-[13px] leading-relaxed shadow-lg ${
                      m.role === "user"
                        ? "bg-[#00dbe9] text-[#002022] font-medium rounded-tr-none"
                        : "bg-[#1c1c1f] text-[#e5e2e1] border border-white/10 rounded-tl-none font-['Geist'] whitespace-pre-wrap"
                    }`}
                  >
                    {m.content}

                    {m.role === "agent" && (
                      <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-white/40">
                        <span className="font-mono-data text-[10px]">{m.engine || "Forensic Agent"}</span>
                        <button
                          onClick={() => copyToClipboard(m.content, idx)}
                          className="flex items-center gap-1 hover:text-white transition-colors"
                        >
                          {copiedIndex === idx ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedIndex === idx ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-[#00dbe9] font-mono-data p-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Examining visual frequencies and judicial precedents...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 bg-[#161618] border-t border-white/10 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                placeholder="Ask about lighting, shadows, frequency anomalies, or legal admissibility..."
                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[#00dbe9] transition-colors"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || isSending}
                className="p-2.5 rounded-xl bg-[#00dbe9] hover:bg-[#00f0ff] disabled:opacity-40 text-[#002022] font-semibold transition-all shadow-[0_0_12px_rgba(0,219,233,0.25)] shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Tab Content: Judicial Audit */
          <div className="flex-1 p-5 overflow-y-auto space-y-5">
            {isLoadingAudit ? (
              <div className="flex flex-col items-center justify-center py-20 text-white/50">
                <Loader2 className="w-8 h-8 animate-spin text-[#00dbe9] mb-3" />
                <p className="text-xs font-mono-data">Synthesizing judicial briefing...</p>
              </div>
            ) : auditData ? (
              <>
                {/* Court Admissibility Banner */}
                <div className={`p-4 rounded-xl border ${
                  auditData.tamper_probability > 50
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                }`}>
                  <div className="flex items-center gap-2 mb-1">
                    <Scale className="w-4 h-4" />
                    <span className="text-[11px] font-mono-data uppercase tracking-wider font-bold">FRE 901 Courtroom Admissibility Assessment</span>
                  </div>
                  <h3 className="text-sm font-bold font-['Geist'] tracking-tight">
                    {auditData.courtroom_admissibility}
                  </h3>
                </div>

                {/* Metrics Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-[#18181a] border border-white/5 rounded-xl">
                    <span className="text-[10px] text-white/50 font-mono-data block uppercase">Tamper Probability</span>
                    <span className="text-xl font-bold font-mono-data text-white">{auditData.tamper_probability}%</span>
                  </div>
                  <div className="p-3 bg-[#18181a] border border-white/5 rounded-xl">
                    <span className="text-[10px] text-white/50 font-mono-data block uppercase">Primary Modality</span>
                    <span className="text-xl font-bold font-mono-data text-[#00dbe9]">{auditData.primary_modality}</span>
                  </div>
                </div>

                {/* Semantic Checklist */}
                <div>
                  <h4 className="text-xs font-mono-data uppercase text-white/60 tracking-wider mb-3">
                    Visual & Semantic Anomaly Inspection
                  </h4>
                  <div className="space-y-2">
                    {auditData.semantic_checklist.map((item, i) => (
                      <div
                        key={i}
                        className="p-3 bg-[#161619] border border-white/5 rounded-xl flex items-start justify-between gap-3"
                      >
                        <div>
                          <span className="text-xs font-semibold text-white block mb-0.5">{item.category}</span>
                          <p className="text-[11px] text-white/60 leading-relaxed">{item.observation}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono-data font-bold shrink-0 ${
                          item.status === "PASSED"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : item.status === "FAILED"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Refresh Action */}
                <button
                  onClick={fetchAudit}
                  className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-white/80 border border-white/10 flex items-center justify-center gap-2 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Re-audit Evidence Checklist
                </button>
              </>
            ) : (
              <p className="text-xs text-white/40">No audit telemetry available.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
