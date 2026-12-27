'use client';

import React, { useState } from 'react';
import { SupabaseProject } from '@/lib/types';
import { useCurrentTime } from '@/hooks/use-current-time';
import {
  Activity,
  Play,
  Clock,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  FileText,
  Trash2,
  CheckCircle2,
  Sliders,
  AlertCircle
} from 'lucide-react';

interface ProjectCardProps {
  project: SupabaseProject;
  onPing: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenDiagnostics: (project: SupabaseProject) => void;
  onEdit: (project: SupabaseProject) => void;
}

export function ProjectCard({
  project,
  onPing,
  onDelete,
  onOpenDiagnostics,
  onEdit,
}: ProjectCardProps) {
  const [isPinging, setIsPinging] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handlePing = async () => {
    setIsPinging(true);
    try {
      await onPing(project.id);
    } finally {
      setIsPinging(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(project.id);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // Calculate 7-Day Inactivity Window Math
  const currentTime = useCurrentTime();
  const now = currentTime > 0 ? currentTime : (project.lastPingAt ? new Date(project.lastPingAt).getTime() : 0);
  const SEVEN_DAYS_MS = 7 * 24 * 3600 * 1000;
  const lastPingMs = project.lastPingAt ? new Date(project.lastPingAt).getTime() : null;
  const msSinceLastPing = lastPingMs ? Math.max(0, now - lastPingMs) : SEVEN_DAYS_MS;
  const msRemainingUntilPause = Math.max(0, SEVEN_DAYS_MS - msSinceLastPing);
  const daysRemaining = (msRemainingUntilPause / (24 * 3600 * 1000)).toFixed(1);
  const percentBufferRemaining = Math.max(0, Math.min(100, Math.round((msRemainingUntilPause / SEVEN_DAYS_MS) * 100)));

  // Determine status
  const isDetectedPaused = project.history?.[0]?.isPausedDetected || project.lastStatus === 503;

  // Time formatters
  const formatTimeAgo = (iso: string | null) => {
    if (!iso) return 'Never pinged';
    if (!now) return 'Recently';
    const diffSec = Math.floor((now - new Date(iso).getTime()) / 1000);
    if (diffSec < 60) return `${Math.max(0, diffSec)}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const formatDueIn = (iso: string) => {
    if (!now) return 'Scheduled';
    const diffSec = Math.floor((new Date(iso).getTime() - now) / 1000);
    if (diffSec <= 0) return 'Due now';
    if (diffSec < 3600) return `in ${Math.floor(diffSec / 60)}m`;
    if (diffSec < 86400) return `in ${Math.floor(diffSec / 3600)}h ${Math.floor((diffSec % 3600) / 60)}m`;
    return `in ${Math.floor(diffSec / 86400)}d`;
  };

  return (
    <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 shadow-sm transition-all hover:border-slate-700/80">
      {/* Top Header Row */}
      <div className="p-4 sm:p-5 border-b border-slate-800/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-semibold text-white tracking-tight">
                {project.name}
              </h3>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60">
                ref: {project.projectRef}
              </span>
              {!project.active && (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/60">
                  Paused Schedule
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
              <a
                href={project.supabaseUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-slate-300 hover:text-emerald-400 transition-colors inline-flex items-center gap-1"
              >
                {project.supabaseUrl}
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`https://supabase.com/dashboard/project/${project.projectRef}`}
                target="_blank"
                rel="noreferrer"
                className="text-slate-400 hover:text-slate-200 transition-colors inline-flex items-center gap-1"
              >
                Supabase Dashboard
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              <span aria-hidden="true">·</span>
              <span>Probe: {project.endpoint}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePing}
              disabled={isPinging}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${isPinging ? 'animate-spin' : ''}`} />
              <span>{isPinging ? 'Pinging...' : 'Ping Now'}</span>
            </button>

            <button
              onClick={() => onOpenDiagnostics(project)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-lg transition-colors whitespace-nowrap"
              title="View Ping Logs and Headers"
            >
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Logs</span>
            </button>

            <button
              onClick={() => onEdit(project)}
              className="p-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-lg transition-colors"
              title="Edit Project Configuration"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>

            {showDeleteConfirm ? (
              <div className="flex items-center gap-1 bg-red-950/80 border border-red-800/80 p-0.5 rounded-lg">
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-2 py-1 text-xs font-medium text-red-200 hover:text-white bg-red-800/80 rounded"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-1.5 text-xs font-medium text-slate-400 hover:text-red-400 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-lg transition-colors"
                title="Remove Project"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Paused Alert Banner if detected */}
      {isDetectedPaused && (
        <div className="mx-4 sm:mx-5 mt-4 p-3 rounded-lg bg-red-950/50 border border-red-800/60 flex items-start gap-2.5 text-xs text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-red-100">
              Supabase Project Paused (HTTP 503)
            </p>
            <p className="text-red-300">
              This database was paused by Supabase after exceeding 7 days of inactivity. Automated pings cannot restore a paused database directly—you must click below to unpause it in Supabase, and SupaPulse will keep it active afterwards.
            </p>
            <a
              href={`https://supabase.com/dashboard/project/${project.projectRef}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-white underline hover:text-red-100 mt-1"
            >
              Restore in Supabase Console
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Main Stats Strip */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Column 1: Keep-Alive Status */}
        <div className="space-y-1.5">
          <div className="text-xs text-slate-400 font-medium">Keep-Alive Status</div>
          <div className="flex items-center gap-2">
            {project.lastSuccess ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : project.lastStatus === null ? (
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span className="text-sm font-semibold text-white">
              {project.lastSuccess
                ? 'Active & Protected'
                : project.lastStatus === null
                ? 'Pending First Ping'
                : `HTTP ${project.lastStatus} (${project.lastStatus === 401 ? 'Auth Required' : 'Alert'})`}
            </span>
          </div>
          <div className="text-xs text-slate-400 line-clamp-1" title={project.lastMessage || ''}>
            {project.lastMessage || 'Waiting for scheduled ping'}
          </div>
        </div>

        {/* Column 2: 7-Day Inactivity Buffer Gauge */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">7-Day Inactivity Safety</span>
            <span className="font-mono tabular-nums font-semibold text-emerald-400">
              {daysRemaining} days safe
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                percentBufferRemaining > 50
                  ? 'bg-emerald-400'
                  : percentBufferRemaining > 25
                  ? 'bg-amber-400'
                  : 'bg-red-400'
              }`}
              style={{ width: `${percentBufferRemaining}%` }}
            />
          </div>
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Last ping: {formatTimeAgo(project.lastPingAt)}</span>
            <span>Next: {formatDueIn(project.nextPingDue)}</span>
          </div>
        </div>

        {/* Column 3: Metrics */}
        <div className="space-y-1.5">
          <div className="text-xs text-slate-400 font-medium">Performance & Cadence</div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-sans">Roundtrip</span>
              <span className="font-semibold text-white">
                {project.lastLatencyMs ? `${project.lastLatencyMs}ms` : '—'}
              </span>
            </div>
            <div className="border-l border-slate-800 pl-4">
              <span className="text-slate-400 block text-[10px] uppercase font-sans">Cadence</span>
              <span className="font-semibold text-white">
                Every {project.intervalHours === 24 ? '1 day' : `${project.intervalHours}h`}
              </span>
            </div>
            <div className="border-l border-slate-800 pl-4">
              <span className="text-slate-400 block text-[10px] uppercase font-sans">Total Pings</span>
              <span className="font-semibold text-white">{project.pingCount}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
