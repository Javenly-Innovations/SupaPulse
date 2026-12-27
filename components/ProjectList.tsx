'use client';

import React, { useState } from 'react';
import { SupabaseProject } from '@/lib/types';
import { useCurrentTime } from '@/hooks/use-current-time';
import { ProjectCard } from './ProjectCard';
import { Search, Plus, Database, ShieldCheck, AlertTriangle } from 'lucide-react';

interface ProjectListProps {
  projects: SupabaseProject[];
  onPing: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenDiagnostics: (project: SupabaseProject) => void;
  onEdit: (project: SupabaseProject) => void;
  onOpenAddModal: () => void;
}

export function ProjectList({
  projects,
  onPing,
  onDelete,
  onOpenDiagnostics,
  onEdit,
  onOpenAddModal,
}: ProjectListProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'safe' | 'due'>('all');
  const currentTime = useCurrentTime();

  const filteredProjects = projects.filter((p) => {
    // Search
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.supabaseUrl.toLowerCase().includes(search.toLowerCase()) ||
      p.projectRef.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    // Filter
    if (filter === 'safe') {
      if (!p.lastPingAt) return false;
      const refTime = currentTime > 0 ? currentTime : new Date(p.lastPingAt).getTime();
      const msSince = refTime - new Date(p.lastPingAt).getTime();
      return msSince < 5 * 24 * 3600 * 1000;
    }
    if (filter === 'due') {
      if (!p.lastPingAt) return true;
      const refTime = currentTime > 0 ? currentTime : new Date(p.lastPingAt).getTime();
      const msSince = refTime - new Date(p.lastPingAt).getTime();
      return msSince >= 24 * 3600 * 1000;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name, URL, or ref..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500/80 transition-colors"
          />
        </div>

        {/* Filter Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg self-start sm:self-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'all'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({projects.length})
          </button>
          <button
            onClick={() => setFilter('safe')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'safe'
                ? 'bg-slate-800 text-emerald-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Protected
          </button>
          <button
            onClick={() => setFilter('due')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'due'
                ? 'bg-slate-800 text-amber-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Due / At Risk
          </button>
        </div>
      </div>

      {/* Projects List */}
      {filteredProjects.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-800 bg-slate-900/40">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-slate-400">
            <Database className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white mb-1">
            {projects.length === 0 ? 'No Supabase Databases Added Yet' : 'No Databases Match Search'}
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto mb-5">
            {projects.length === 0
              ? 'Input your Supabase project URL below. SupaPulse will automatically ping it every 1 day to keep your free-tier database from pausing.'
              : 'Try clearing your search query or switching filters to see other databases.'}
          </p>
          {projects.length === 0 && (
            <button
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Your First Supabase URL</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onPing={onPing}
              onDelete={onDelete}
              onOpenDiagnostics={onOpenDiagnostics}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  );
}
