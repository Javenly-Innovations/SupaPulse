'use client';

import React, { useState } from 'react';
import { Copy, Check, Terminal, Play, ExternalLink, Zap, ShieldCheck, RefreshCw } from 'lucide-react';

interface CronAutomationHubProps {
  onTriggerCron: (forceAll: boolean) => Promise<void>;
  isTriggering: boolean;
}

export function CronAutomationHub({
  onTriggerCron,
  isTriggering,
}: CronAutomationHubProps) {
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [cronTestOutcome, setCronTestOutcome] = useState<string | null>(null);

  const getOrigin = () => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return 'https://your-app-domain.run.app';
  };

  const webhookUrl = `${getOrigin()}/api/cron`;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleTestCron = async (force: boolean) => {
    setCronTestOutcome(null);
    try {
      await onTriggerCron(force);
      setCronTestOutcome(`Success! Automated keep-alive evaluated all registered databases.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Execution failed';
      setCronTestOutcome(`Error executing cron: ${msg}`);
    }
  };

  const githubActionYaml = `name: Daily Supabase Keep-Alive Ping
on:
  schedule:
    # Runs automatically once every day at 00:00 UTC
    - cron: '0 0 * * *'
  workflow_dispatch: # Allows manual trigger from GitHub UI

jobs:
  keep-alive:
    runs-on: ubuntu-latest
    steps:
      - name: Ping SupaPulse Keep-Alive Engine
        run: |
          curl -s -X POST "${webhookUrl}"
`;

  const crontabCommand = `0 0 * * * curl -s -X POST "${webhookUrl}" > /dev/null 2>&1`;

  return (
    <div className="space-y-6">
      {/* Intro & Instant Manual Trigger */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white">Daily Keep-Alive Automation Engine</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-medium">
              Every 24h
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            SupaPulse continuously monitors all your Supabase projects with a built-in background daemon. For maximum multi-cloud redundancy, you can also connect the webhook below to GitHub Actions or external cron monitors.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleTestCron(false)}
            disabled={isTriggering}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTriggering ? 'animate-spin' : ''}`} />
            <span>{isTriggering ? 'Executing...' : 'Ping All Due Databases'}</span>
          </button>

          <button
            onClick={() => handleTestCron(true)}
            disabled={isTriggering}
            className="px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
            title="Ping every active project right now regardless of next due time"
          >
            Force Ping All
          </button>
        </div>
      </div>

      {cronTestOutcome && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/80 text-xs text-emerald-200 flex items-center justify-between">
          <span>{cronTestOutcome}</span>
          <button onClick={() => setCronTestOutcome(null)} className="text-slate-400 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Webhook endpoint */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            1. Direct Webhook / Trigger URL
          </h3>
          <span className="text-[11px] font-mono text-slate-400">GET or POST</span>
        </div>
        <p className="text-xs text-slate-400">
          Send a daily GET or POST request to this URL from any external service (such as cron-job.org, UptimeRobot, or Cloudflare Workers) to trigger all due keep-alive pings automatically.
        </p>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2 font-mono text-xs">
          <input
            type="text"
            readOnly
            value={webhookUrl}
            className="flex-1 bg-transparent text-emerald-400 focus:outline-none select-all"
          />
          <button
            onClick={() => copyToClipboard(webhookUrl, 'webhook')}
            className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded border border-slate-700 flex items-center gap-1 shrink-0"
          >
            {copiedIndex === 'webhook' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedIndex === 'webhook' ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* GitHub Actions Workflow */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">
              2. 1-Click GitHub Actions Workflow (100% Free Forever)
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
              Zero Server Cost
            </span>
          </div>
          <button
            onClick={() => copyToClipboard(githubActionYaml, 'github')}
            className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded border border-slate-700 flex items-center gap-1 shrink-0"
          >
            {copiedIndex === 'github' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedIndex === 'github' ? 'Copied' : 'Copy YAML'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Save this file in any of your repositories as <code className="text-emerald-400 font-mono">.github/workflows/supabase-keepalive.yml</code>. GitHub&apos;s cloud runners will automatically ping your databases once every day at 00:00 UTC without needing any local computer turned on!
        </p>

        <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed">
          {githubActionYaml}
        </pre>
      </div>

      {/* Linux / VPS / Mac Crontab */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            3. Linux / Mac / Server Crontab Snippet
          </h3>
          <button
            onClick={() => copyToClipboard(crontabCommand, 'crontab')}
            className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded border border-slate-700 flex items-center gap-1 shrink-0"
          >
            {copiedIndex === 'crontab' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedIndex === 'crontab' ? 'Copied' : 'Copy Cron'}</span>
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Run <code className="text-slate-200 font-mono">crontab -e</code> in your terminal and append this single line:
        </p>
        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto">
          {crontabCommand}
        </div>
      </div>
    </div>
  );
}
