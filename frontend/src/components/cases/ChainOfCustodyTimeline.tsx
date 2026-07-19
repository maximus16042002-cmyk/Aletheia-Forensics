import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { Clock, User, Hash, FileText, Download, Edit3, Trash2, Shield, Search } from "lucide-react";
import { chainOfCustodyApi, ChainOfCustodyRecord } from "../../api/chain_of_custody";

interface Props {
  caseId: string;
}

export function ChainOfCustodyTimeline({ caseId }: Props) {
  const [records, setRecords] = useState<ChainOfCustodyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRecords() {
      try {
        setLoading(true);
        const data = await chainOfCustodyApi.getForCase(caseId);
        setRecords(data);
        setError(null);
      } catch (err) {
        console.error("Failed to load chain of custody:", err);
        setError("Failed to load audit trail.");
      } finally {
        setLoading(false);
      }
    }
    loadRecords();
  }, [caseId]);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-500 text-sm">
        {error}
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm italic">
        No chain of custody records found for this case.
      </div>
    );
  }

  const getIconForAction = (action: string) => {
    if (action.includes("Upload")) return <Download className="w-4 h-4 text-emerald-400" />;
    if (action.includes("Update") || action.includes("Edit")) return <Edit3 className="w-4 h-4 text-blue-400" />;
    if (action.includes("Delete")) return <Trash2 className="w-4 h-4 text-red-400" />;
    if (action.includes("Analysis")) return <Search className="w-4 h-4 text-purple-400" />;
    if (action.includes("Report")) return <FileText className="w-4 h-4 text-indigo-400" />;
    return <Shield className="w-4 h-4 text-accent" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" />
            Chain of Custody
          </h3>
          <p className="text-sm text-gray-400">Cryptographically secure audit trail</p>
        </div>
      </div>
      
      <div className="relative border-l border-white/10 ml-3 pl-6 space-y-6 pt-4">
        {records.map((record) => (
          <div key={record.id} className="relative">
            <div className="absolute -left-[31px] top-1 bg-darker p-1 rounded-full border border-white/10">
              {getIconForAction(record.action)}
            </div>
            
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-2 hover:bg-white/10 transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-medium text-white">{record.action}</span>
                  <div className="text-xs text-gray-400 mt-1">
                    {format(new Date(record.timestamp), "MMM d, yyyy HH:mm:ss 'UTC'")}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-accent bg-accent/10 px-2 py-1 rounded">
                  <User className="w-3 h-3" />
                  {record.user_name}
                </div>
              </div>
              
              {record.notes && (
                <p className="text-sm text-gray-300">{record.notes}</p>
              )}
              
              {record.current_hash && (
                <div className="flex items-start gap-2 mt-2 pt-2 border-t border-white/5 text-xs font-mono text-gray-400">
                  <Hash className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <div className="break-all">{record.current_hash}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
