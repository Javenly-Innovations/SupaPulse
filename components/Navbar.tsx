'use client';

import React from 'react';
import { Database, Plus, RefreshCw, Zap } from 'lucide-react';

interface NavbarProps {
  onOpenAddModal: () => void;
  onTriggerAllDue: () => void;
  isTriggeringCron: boolean;
  activeTab: 'projects' | 'prober' | 'cron' | 'docs';
  setActiveTab: (tab: 'projects' | 'prober' | 'cron' | 'docs') => void;
}

export function Navbar({
  onOpenAddModal,
  onTriggerAllDue,
  isTriggeringCron,
  activeTab,
  setActiveTab,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 py-3.5">
        {/* Zone 1: Single text element wordmark with icon */}
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Database className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
            SupaPulse
            <span className="text-xs font-normal text-emerald-400/90 tracking-normal px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800/50">
              Keep-Alive
            </span>
          </span>
        </div>

        {/* Zone 2: 4-5 single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            onClick={() => setActiveTab('projects')}
            className={`transition-colors whitespace-nowrap shrink-0 text-left py-1 ${
              activeTab === 'projects'
                ? 'text-white border-b-2 border-emerald-400 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Monitored Projects
          </button>
          <button
            onClick={() => setActiveTab('prober')}
            className={`transition-colors whitespace-nowrap shrink-0 text-left py-1 ${
              activeTab === 'prober'
                ? 'text-white border-b-2 border-emerald-400 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Probe Tester
          </button>
          <button
            onClick={() => setActiveTab('cron')}
            className={`transition-colors whitespace-nowrap shrink-0 text-left py-1 ${
              activeTab === 'cron'
                ? 'text-white border-b-2 border-emerald-400 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Cron Automations
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`transition-colors whitespace-nowrap shrink-0 text-left py-1 ${
              activeTab === 'docs'
                ? 'text-white border-b-2 border-emerald-400 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            7-Day Pause Rules
          </button>
        </nav>

        {/* Zone 3: Primary action button + Quick Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onTriggerAllDue}
            disabled={isTriggeringCron}
            title="Evaluate and ping any projects due right now"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTriggeringCron ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
            <span>Check Due Pings</span>
          </button>

          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Supabase DB</span>
          </button>
        </div>
      </div>
    </header>
  );
}
