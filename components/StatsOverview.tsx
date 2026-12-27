'use client';

import React from 'react';
import { ProjectStats } from '@/lib/types';
import { Database, ShieldCheck, AlertTriangle, Zap, Activity } from 'lucide-react';

interface StatsOverviewProps {
  stats: ProjectStats;
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
      {/* Metric 1 */}
      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Monitored Databases
          </span>
          <Database className="w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-white">
            {stats.totalProjects}
          </span>
          <span className="text-xs text-slate-400 font-normal">
            ({stats.activeProjects} active schedule)
          </span>
        </div>
      </div>

      {/* Metric 2 */}
      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-emerald-400/90 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Safe From Pause
          </span>
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-emerald-400">
            {stats.safeProjects}
          </span>
          <span className="text-xs text-slate-400 font-normal">
            within 7-day safe window
          </span>
        </div>
      </div>

      {/* Metric 3 */}
      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-amber-400/90 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Due or Inactive
          </span>
          <AlertTriangle className="w-4 h-4 text-amber-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-amber-400">
            {stats.atRiskProjects}
          </span>
          <span className="text-xs text-slate-400 font-normal">
            needs keep-alive ping
          </span>
        </div>
      </div>

      {/* Metric 4 */}
      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between text-sky-400/90 mb-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg Ping Latency
          </span>
          <Activity className="w-4 h-4 text-sky-400" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-white">
            {stats.averageLatencyMs > 0 ? `${stats.averageLatencyMs}ms` : '—'}
          </span>
          <span className="text-xs text-slate-400 font-normal">
            {stats.totalPings} total pings sent
          </span>
        </div>
      </div>
    </div>
  );
}
