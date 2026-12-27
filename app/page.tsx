'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { SupabaseProject, ProjectStats } from '@/lib/types';
import { Navbar } from '@/components/Navbar';
import { StatsOverview } from '@/components/StatsOverview';
import { ProjectList } from '@/components/ProjectList';
import { AddProjectModal } from '@/components/AddProjectModal';
import { DiagnosticsModal } from '@/components/DiagnosticsModal';
import { LiveProber } from '@/components/LiveProber';
import { CronAutomationHub } from '@/components/CronAutomationHub';
import { EducationSection } from '@/components/EducationSection';
import { Database, Plus, RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  const [projects, setProjects] = useState<SupabaseProject[]>([]);
  const [stats, setStats] = useState<ProjectStats>({
    totalProjects: 0,
    activeProjects: 0,
    safeProjects: 0,
    atRiskProjects: 0,
    totalPings: 0,
    averageLatencyMs: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'projects' | 'prober' | 'cron' | 'docs'>('projects');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<SupabaseProject | null>(null);
  const [diagnosticsProject, setDiagnosticsProject] = useState<SupabaseProject | null>(null);
  const [isTriggeringCron, setIsTriggeringCron] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'warning' } | null>(null);

  const showToast = (text: string, type: 'success' | 'warning' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      if (data.success) {
        setProjects(data.projects || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    fetch('/api/projects')
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.success) {
          setProjects(data.projects || []);
          if (data.stats) setStats(data.stats);
        }
      })
      .catch((err) => {
        console.error('Failed to load projects:', err);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Ping a single project
  const handlePingProject = async (id: string) => {
    try {
      const res = await fetch(`/api/ping/${id}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setProjects((prev) =>
          prev.map((p) => (p.id === id ? data.project : p))
        );
        if (data.stats) setStats(data.stats);

        // Update diagnostics modal if currently open for this project
        if (diagnosticsProject?.id === id) {
          setDiagnosticsProject(data.project);
        }

        const latency = data.pingResult?.latencyMs ? `${data.pingResult.latencyMs}ms` : '';
        showToast(
          `Ping successful (${data.pingResult?.status || 200} OK${latency ? ` · ${latency}` : ''}). Database kept active!`,
          'success'
        );
      } else {
        showToast(data.error || 'Ping failed', 'warning');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Ping network failed';
      showToast(msg, 'warning');
    }
  };

  // Delete project
  const handleDeleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProjects((prev) => prev.filter((p) => p.id !== id));
        if (data.stats) setStats(data.stats);
        showToast('Supabase database removed from keep-alive monitor.', 'success');
      } else {
        showToast(data.error || 'Failed to delete project', 'warning');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Delete failed';
      showToast(msg, 'warning');
    }
  };

  // Save new or edited project
  const handleSaveProject = async (payload: {
    id?: string;
    name: string;
    supabaseUrl: string;
    anonKey?: string;
    endpoint?: string;
    intervalHours?: number;
    pingImmediately?: boolean;
    active?: boolean;
  }) => {
    if (payload.id) {
      // Edit
      const res = await fetch(`/api/projects/${payload.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setProjects((prev) =>
          prev.map((p) => (p.id === payload.id ? data.project : p))
        );
        if (data.stats) setStats(data.stats);
        showToast('Database configuration updated successfully.', 'success');
      } else {
        throw new Error(data.error || 'Failed to update project');
      }
    } else {
      // Create new
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setProjects((prev) => [data.project, ...prev.filter((p) => p.id !== data.project.id)]);
        if (data.stats) setStats(data.stats);
        showToast('Supabase database added to daily keep-alive schedule!', 'success');
        setActiveTab('projects');
      } else {
        throw new Error(data.error || 'Failed to add project');
      }
    }
  };

  // Trigger Cron for all due
  const handleTriggerCron = async (forceAll: boolean = false) => {
    setIsTriggeringCron(true);
    try {
      const res = await fetch(`/api/cron?${forceAll ? 'all=true' : ''}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await loadProjects();
        const pingedCount = data.data?.results?.length || 0;
        showToast(
          `Daily Keep-Alive executed! Evaluated ${data.data?.totalProjects || 0} databases; pinged ${pingedCount}.`,
          'success'
        );
      } else {
        showToast(data.error || 'Cron execution failed', 'warning');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Cron failed';
      showToast(msg, 'warning');
    } finally {
      setIsTriggeringCron(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Top Bar Navigation */}
      <Navbar
        onOpenAddModal={() => {
          setEditingProject(null);
          setIsAddModalOpen(true);
        }}
        onTriggerAllDue={() => handleTriggerCron(false)}
        isTriggeringCron={isTriggeringCron}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce duration-300">
          <div
            className={`p-3.5 rounded-xl border shadow-xl flex items-center gap-2.5 text-xs font-medium ${
              toastMessage.type === 'success'
                ? 'bg-slate-900 border-emerald-500/80 text-emerald-300'
                : 'bg-slate-900 border-amber-500/80 text-amber-300'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Automated 24h Inactivity Protection</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Supabase Keep-Alive Studio
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Input your Supabase project URL and let our automated engine ping your database every 1 day to continuously prevent Supabase from pausing your free-tier instance.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                setEditingProject(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Input Supabase URL</span>
            </button>
          </div>
        </div>

        {/* Global Stats Overview */}
        <StatsOverview stats={stats} />

        {/* Tab Content */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Monitored Databases</h2>
                <p className="text-xs text-slate-400">
                  Databases pinged on schedule to stay active within Supabase&apos;s 7-day inactivity limit.
                </p>
              </div>
            </div>

            {isLoading ? (
              <div className="py-16 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading monitored projects...</span>
              </div>
            ) : (
              <ProjectList
                projects={projects}
                onPing={handlePingProject}
                onDelete={handleDeleteProject}
                onOpenDiagnostics={(project) => setDiagnosticsProject(project)}
                onEdit={(project) => {
                  setEditingProject(project);
                  setIsAddModalOpen(true);
                }}
                onOpenAddModal={() => {
                  setEditingProject(null);
                  setIsAddModalOpen(true);
                }}
              />
            )}
          </div>
        )}

        {activeTab === 'prober' && (
          <LiveProber
            onAddDirectly={(url) => {
              setEditingProject(null);
              setIsAddModalOpen(true);
            }}
          />
        )}

        {activeTab === 'cron' && (
          <CronAutomationHub
            onTriggerCron={handleTriggerCron}
            isTriggering={isTriggeringCron}
          />
        )}

        {activeTab === 'docs' && <EducationSection />}
      </main>

      {/* Modals */}
      <AddProjectModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleSaveProject}
        editProject={editingProject}
      />

      <DiagnosticsModal
        project={diagnosticsProject}
        onClose={() => setDiagnosticsProject(null)}
        onPing={handlePingProject}
      />

      {/* Quiet Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span>SupaPulse — Supabase Database Keep-Alive & Inactivity Prevention</span>
          </div>
          <div className="text-slate-400">
            Automated daily keep-alives reset the 7-day inactivity pause window.
          </div>
        </div>
      </footer>
    </div>
  );
}
