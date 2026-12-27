'use client';

import React, { useState } from 'react';
import { SupabaseProject } from '@/lib/types';
import { normalizeSupabaseUrl } from '@/lib/supabase-pinger';
import { X, Play, Database, CheckCircle2, AlertTriangle } from 'lucide-react';

interface AddProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    supabaseUrl: string;
    anonKey?: string;
    endpoint?: string;
    intervalHours?: number;
    pingImmediately?: boolean;
    active?: boolean;
  }) => Promise<void>;
  editProject?: SupabaseProject | null;
}

export function AddProjectModal({
  isOpen,
  onClose,
  onSave,
  editProject,
}: AddProjectModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <ProjectFormContent
        key={editProject?.id || 'new'}
        onClose={onClose}
        onSave={onSave}
        editProject={editProject}
      />
    </div>
  );
}

interface ProjectFormContentProps {
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    supabaseUrl: string;
    anonKey?: string;
    endpoint?: string;
    intervalHours?: number;
    pingImmediately?: boolean;
    active?: boolean;
  }) => Promise<void>;
  editProject?: SupabaseProject | null;
}

function ProjectFormContent({
  onClose,
  onSave,
  editProject,
}: ProjectFormContentProps) {
  const [urlInput, setUrlInput] = useState(editProject?.supabaseUrl || '');
  const [nameInput, setNameInput] = useState(editProject?.name || '');
  const [anonKeyInput, setAnonKeyInput] = useState(editProject?.anonKey || '');
  const [endpointInput, setEndpointInput] = useState(editProject?.endpoint || '/auth/v1/health');
  const [intervalHours, setIntervalHours] = useState(editProject?.intervalHours || 24);
  const [pingImmediately, setPingImmediately] = useState(!editProject);
  const [active, setActive] = useState(editProject ? editProject.active : true);

  // Live test state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: number;
    latencyMs: number;
    success: boolean;
    message: string;
    isPausedDetected?: boolean;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Real-time URL parsing preview
  const parsed = normalizeSupabaseUrl(urlInput);

  const handleTestConnection = async () => {
    if (!urlInput.trim()) {
      setErrorMsg('Please enter your Supabase URL or project reference first.');
      return;
    }

    if (parsed.error) {
      setErrorMsg(parsed.error);
      return;
    }

    setErrorMsg('');
    setIsTesting(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseUrl: parsed.normalizedUrl,
          endpoint: endpointInput,
          anonKey: anonKeyInput || undefined,
        }),
      });

      const data = await res.json();
      if (data.success && data.result) {
        setTestResult(data.result);
      } else {
        setErrorMsg(data.error || 'Failed to ping Supabase URL');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      setErrorMsg(msg);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Please enter your Supabase URL or project reference.');
      return;
    }

    if (parsed.error) {
      setErrorMsg(parsed.error);
      return;
    }

    setIsSaving(true);
    setErrorMsg('');

    try {
      await onSave({
        id: editProject?.id,
        name: nameInput.trim() || `Supabase (${parsed.projectRef})`,
        supabaseUrl: parsed.normalizedUrl,
        anonKey: anonKeyInput.trim() || undefined,
        endpoint: endpointInput,
        intervalHours,
        pingImmediately,
        active,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save project';
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative w-full max-w-lg rounded-xl bg-slate-900 border border-slate-800 shadow-2xl p-6 text-slate-100 my-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              {editProject ? 'Configure Supabase Database' : 'Add Supabase Keep-Alive'}
            </h2>
            <p className="text-xs text-slate-400">
              Pings your database automatically every 1 day so it doesn&apos;t pause.
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4 pt-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-800/80 text-xs text-red-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Supabase URL Input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-300">
            Supabase Project URL or Reference <span className="text-emerald-400">*</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setTestResult(null);
                setErrorMsg('');
              }}
              placeholder="https://xyzabcdefghijklm.supabase.co or xyzabcdefghijklm"
              className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || !urlInput.trim()}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className={`w-3 h-3 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'Testing...' : 'Test Probe'}</span>
            </button>
          </div>

          {/* URL Normalized Preview */}
          {parsed.normalizedUrl && !parsed.error && (
            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-1">
              <span className="text-emerald-400">Target:</span>
              <span>{parsed.normalizedUrl}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">Ref: {parsed.projectRef}</span>
            </div>
          )}

          {/* Test Result Feedback */}
          {testResult && (
            <div
              className={`p-2.5 rounded-lg text-xs border mt-2 flex items-start gap-2 ${
                testResult.success
                  ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                  : testResult.isPausedDetected
                  ? 'bg-red-950/40 border-red-800/80 text-red-200'
                  : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold flex items-center gap-2">
                  <span>HTTP {testResult.status}</span>
                  <span className="font-mono tabular-nums">({testResult.latencyMs}ms)</span>
                </div>
                <p className="text-[11px] opacity-90">{testResult.message}</p>
              </div>
            </div>
          )}
        </div>

        {/* Project Label / Name */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-300">
            Database Label / Name
          </label>
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={parsed.projectRef ? `My Database (${parsed.projectRef})` : 'e.g. Production Supabase DB'}
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Ping Frequency (Default 1 Day) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-300">
            Ping Frequency (Cadence)
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIntervalHours(24)}
              className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                intervalHours === 24
                  ? 'bg-emerald-950/30 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-semibold text-slate-100">Every 1 Day (24h)</div>
              <div className="text-[10px] text-slate-400">Recommended for pause prevention</div>
            </button>

            <button
              type="button"
              onClick={() => setIntervalHours(12)}
              className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                intervalHours === 12
                  ? 'bg-emerald-950/30 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-semibold text-slate-100">Every 12 Hours</div>
              <div className="text-[10px] text-slate-400">High availability buffer</div>
            </button>

            <button
              type="button"
              onClick={() => setIntervalHours(48)}
              className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                intervalHours === 48
                  ? 'bg-emerald-950/30 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-semibold text-slate-100">Every 2 Days (48h)</div>
              <div className="text-[10px] text-slate-400">Conservative schedule</div>
            </button>

            <button
              type="button"
              onClick={() => setIntervalHours(72)}
              className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                intervalHours === 72
                  ? 'bg-emerald-950/30 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="font-semibold text-slate-100">Every 3 Days (72h)</div>
              <div className="text-[10px] text-slate-400">Lightweight check</div>
            </button>
          </div>
        </div>

        {/* Endpoint selection */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-300">
            Probe Endpoint
          </label>
          <div className="flex gap-2">
            <label
              className={`flex-1 flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer ${
                endpointInput === '/auth/v1/health'
                  ? 'bg-slate-950 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <input
                type="radio"
                name="endpoint"
                value="/auth/v1/health"
                checked={endpointInput === '/auth/v1/health'}
                onChange={() => setEndpointInput('/auth/v1/health')}
                className="accent-emerald-400"
              />
              <div>
                <span className="font-mono text-[11px]">/auth/v1/health</span>
                <span className="block text-[10px] text-slate-400">GoTrue Health (No API key needed)</span>
              </div>
            </label>

            <label
              className={`flex-1 flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer ${
                endpointInput === '/rest/v1/'
                  ? 'bg-slate-950 border-emerald-500/80 text-white font-medium'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <input
                type="radio"
                name="endpoint"
                value="/rest/v1/"
                checked={endpointInput === '/rest/v1/'}
                onChange={() => setEndpointInput('/rest/v1/')}
                className="accent-emerald-400"
              />
              <div>
                <span className="font-mono text-[11px]">/rest/v1/</span>
                <span className="block text-[10px] text-slate-400">PostgREST API Server</span>
              </div>
            </label>
          </div>
        </div>

        {/* Optional Anon Key */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-slate-300">
              Supabase Anon Key (Optional)
            </label>
            <span className="text-[10px] text-slate-400">Not required for Auth Health</span>
          </div>
          <input
            type="password"
            value={anonKeyInput}
            onChange={(e) => setAnonKeyInput(e.target.value)}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />
          <p className="text-[10px] text-slate-400">
            Only needed if pinging authenticated PostgREST endpoints. Kept private on the server.
          </p>
        </div>

        {/* Checkboxes */}
        <div className="pt-1 space-y-2">
          {!editProject && (
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={pingImmediately}
                onChange={(e) => setPingImmediately(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 accent-emerald-400 text-emerald-400"
              />
              <span>Execute first keep-alive ping immediately after saving</span>
            </label>
          )}

          {editProject && (
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 accent-emerald-400 text-emerald-400"
              />
              <span>Active Keep-Alive Schedule</span>
            </label>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors shadow-sm disabled:opacity-50 whitespace-nowrap"
          >
            {isSaving ? 'Saving...' : editProject ? 'Save Changes' : 'Enable Daily Keep-Alive'}
          </button>
        </div>
      </form>
    </div>
  );
}
