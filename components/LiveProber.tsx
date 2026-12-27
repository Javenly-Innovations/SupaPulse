'use client';

import React, { useState } from 'react';
import { normalizeSupabaseUrl } from '@/lib/supabase-pinger';
import { Play, Database, CheckCircle2, AlertTriangle, AlertCircle, Plus, Copy, Check, ExternalLink } from 'lucide-react';

interface LiveProberProps {
  onAddDirectly: (url: string) => void;
}

export function LiveProber({ onAddDirectly }: LiveProberProps) {
  const [urlInput, setUrlInput] = useState('');
  const [endpoint, setEndpoint] = useState('/auth/v1/health');
  const [anonKey, setAnonKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [probeResult, setProbeResult] = useState<{
    status: number;
    latencyMs: number;
    success: boolean;
    endpoint: string;
    message: string;
    headersSummary?: Record<string, string>;
    isPausedDetected?: boolean;
    timestamp: string;
  } | null>(null);

  const [normalizedData, setNormalizedData] = useState<{
    normalizedUrl: string;
    projectRef: string;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState('');

  const handleTestProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Please enter a Supabase URL or project reference.');
      return;
    }

    const parsed = normalizeSupabaseUrl(urlInput);
    if (parsed.error) {
      setErrorMsg(parsed.error);
      return;
    }

    setErrorMsg('');
    setIsLoading(true);
    setProbeResult(null);
    setNormalizedData({ normalizedUrl: parsed.normalizedUrl, projectRef: parsed.projectRef });

    try {
      const res = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseUrl: parsed.normalizedUrl,
          endpoint,
          anonKey: anonKey.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (data.success && data.result) {
        setProbeResult(data.result);
      } else {
        setErrorMsg(data.error || 'Probe failed');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network failure';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCurl = () => {
    const targetUrl = `${(normalizedData?.normalizedUrl || urlInput).replace(/\/+$/, '')}${endpoint}`;
    let cmd = `curl -i -X GET "${targetUrl}"`;
    if (anonKey.trim()) {
      cmd += ` \\\n  -H "apikey: ${anonKey.trim()}" \\\n  -H "Authorization: Bearer ${anonKey.trim()}"`;
    }
    navigator.clipboard.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold text-white mb-1">
            Real-Time Supabase Health Probe
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Test any Supabase database endpoint directly from our server. Measure exact roundtrip latency, verify whether the project is currently active or paused, and inspect response headers.
          </p>
        </div>

        <form onSubmit={handleTestProbe} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Supabase URL or Reference
              </label>
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://xyz123abc.supabase.co or xyz123abc"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Target Endpoint
              </label>
              <select
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="/auth/v1/health">/auth/v1/health (Auth Health)</option>
                <option value="/rest/v1/">/rest/v1/ (PostgREST API)</option>
                <option value="/storage/v1/status">/storage/v1/status (Storage)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Optional Supabase Anon Key
            </label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="Paste anon key if testing authenticated REST queries..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isLoading || !urlInput.trim()}
              className="px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Executing Probe...' : 'Send Test Ping'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCurl}
              disabled={!urlInput.trim()}
              className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied cURL' : 'Copy cURL Command'}</span>
            </button>
          </div>
        </form>

        {/* Results Panel */}
        {probeResult && normalizedData && (
          <div className="mt-6 pt-6 border-t border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-medium text-slate-400">Probe Result</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                  {normalizedData.projectRef}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddDirectly(normalizedData.normalizedUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Automated 1-Day Keep-Alive</span>
              </button>
            </div>

            {/* Status Card */}
            <div
              className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                probeResult.success
                  ? 'bg-emerald-950/30 border-emerald-800/80'
                  : probeResult.isPausedDetected
                  ? 'bg-red-950/30 border-red-800/80'
                  : 'bg-amber-950/30 border-amber-800/80'
              }`}
            >
              <div className="flex items-start gap-3">
                {probeResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : probeResult.isPausedDetected ? (
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-base text-white">
                      HTTP {probeResult.status}
                    </span>
                    <span className="text-xs text-slate-300">·</span>
                    <span className="text-xs font-mono tabular-nums text-slate-200">
                      {probeResult.latencyMs}ms roundtrip
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {probeResult.message}
                  </p>
                </div>
              </div>

              {probeResult.isPausedDetected && (
                <a
                  href={`https://supabase.com/dashboard/project/${normalizedData.projectRef}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-red-800 hover:bg-red-700 rounded-lg transition-colors inline-flex items-center gap-1 shrink-0"
                >
                  <span>Restore in Supabase</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Header Telemetry */}
            {probeResult.headersSummary && Object.keys(probeResult.headersSummary).length > 0 && (
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 space-y-2">
                <span className="text-[11px] font-medium uppercase text-slate-400 tracking-wider block">
                  Supabase Gateway Response Headers
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                  {Object.entries(probeResult.headersSummary).map(([key, value]) => (
                    <div key={key} className="bg-slate-900/60 p-2 rounded border border-slate-800/60">
                      <span className="text-slate-400 block text-[10px]">{key}</span>
                      <span className="text-slate-200 text-xs break-all">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
