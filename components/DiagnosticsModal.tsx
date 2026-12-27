'use client';

import React, { useState } from 'react';
import { SupabaseProject } from '@/lib/types';
import { X, Play, Clock, CheckCircle2, AlertTriangle, ExternalLink, ShieldCheck, Database, RefreshCw } from 'lucide-react';

interface DiagnosticsModalProps {
  project: SupabaseProject | null;
  onClose: () => void;
  onPing: (id: string) => Promise<void>;
}

export function DiagnosticsModal({
  project,
  onClose,
  onPing,
}: DiagnosticsModalProps) {
  const [isPinging, setIsPinging] = useState(false);

  if (!project) return null;

  const handlePing = async () => {
    setIsPinging(true);
    try {
      await onPing(project.id);
    } finally {
      setIsPinging(false);
    }
  };

  const logs = project.history || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-xl bg-slate-900 border border-slate-800 shadow-2xl p-6 text-slate-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{project.name}</h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {project.projectRef}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                {project.supabaseUrl}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePing}
              disabled={isPinging}
              className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${isPinging ? 'animate-spin' : ''}`} />
              <span>{isPinging ? 'Pinging...' : 'Ping Now'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Diagnostic explanation banner */}
        <div className="my-4 p-3.5 rounded-lg bg-slate-950 border border-slate-800 flex items-start gap-3 text-xs">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-white">How Supabase Inactivity Prevention Works</p>
            <p className="text-slate-400 leading-relaxed">
              Supabase free-tier projects automatically pause after 7 days without incoming HTTP API or database queries. SupaPulse pings your project every 24 hours, registering genuine network traffic across Supabase&apos;s Kong API gateway and Auth/PostgREST proxies to keep the instance active continuously.
            </p>
          </div>
        </div>

        {/* Recent Ping Logs Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Keep-Alive Ping History ({logs.length} entries)
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Next scheduled ping: {new Date(project.nextPingDue).toLocaleString()}
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="text-center py-8 rounded-lg bg-slate-950 border border-slate-800/80 text-xs text-slate-400">
              No pings logged yet. Click &quot;Ping Now&quot; above to run the first test!
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 border-b border-slate-800 text-[11px] font-medium text-slate-400 uppercase tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3.5 py-2.5">Time</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Latency</th>
                    <th className="px-3.5 py-2.5">Endpoint</th>
                    <th className="px-3.5 py-2.5">Diagnostics / Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="px-3.5 py-2 whitespace-nowrap text-slate-400 text-[11px]">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                      <td className="px-3.5 py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            log.success
                              ? 'text-emerald-400'
                              : log.status === 401
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {log.status > 0 ? `HTTP ${log.status}` : 'Err'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2 whitespace-nowrap tabular-nums text-slate-200">
                        {log.latencyMs > 0 ? `${log.latencyMs}ms` : '—'}
                      </td>
                      <td className="px-3.5 py-2 whitespace-nowrap text-slate-400 text-[11px]">
                        {log.endpoint}
                      </td>
                      <td className="px-3.5 py-2 font-sans text-slate-300 text-xs">
                        <div className="line-clamp-2" title={log.message}>
                          {log.message}
                        </div>
                        {log.headersSummary && (
                          <div className="mt-1 text-[10px] font-mono text-slate-400 flex items-center gap-2">
                            {log.headersSummary['x-kong-proxy-latency'] && (
                              <span>kong: {log.headersSummary['x-kong-proxy-latency']}ms</span>
                            )}
                            {log.headersSummary['cf-ray'] && (
                              <span>cf: {log.headersSummary['cf-ray'].slice(0, 8)}...</span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-800 text-xs text-slate-400">
          <a
            href={`https://supabase.com/dashboard/project/${project.projectRef}`}
            target="_blank"
            rel="noreferrer"
            className="text-slate-300 hover:text-emerald-400 flex items-center gap-1 transition-colors"
          >
            <span>Open in Supabase Dashboard</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
