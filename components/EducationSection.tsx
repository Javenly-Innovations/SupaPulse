'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, AlertTriangle, ExternalLink, Database, Zap, Clock } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: React.ReactNode;
}

export function EducationSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: FaqItem[] = [
    {
      question: 'Why does Supabase pause free-tier projects after 7 days?',
      answer: (
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            Supabase operates an automated inactivity reaper on all Free Plan projects. If a project does not receive any database queries or API requests for <strong className="text-white">7 consecutive days (168 hours)</strong>, Supabase halts the underlying PostgreSQL compute instance to optimize server resources.
          </p>
          <p>
            While your database schema and data remain intact, the API endpoints stop responding with HTTP 503 until manually restarted from the Supabase web dashboard.
          </p>
        </div>
      ),
    },
    {
      question: 'How does SupaPulse prevent my database from pausing?',
      answer: (
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            SupaPulse registers automated keep-alive HTTP requests to your Supabase project every <strong className="text-white">1 day (24 hours)</strong>. Because this is well within the 7-day threshold (only ~14% of the inactivity timer), Supabase&apos;s activity monitor perpetually resets the 7-day countdown clock to zero.
          </p>
          <p>
            The probe reaches Supabase&apos;s Kong API Gateway and GoTrue/PostgREST proxies, which keep both the connection pooler and the database server awake.
          </p>
        </div>
      ),
    },
    {
      question: 'Why is /auth/v1/health recommended without requiring an API key?',
      answer: (
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            Supabase projects expose a public GoTrue authentication health check endpoint at <code className="text-emerald-400 font-mono">/auth/v1/health</code>.
          </p>
          <p>
            When pinged, the GoTrue auth daemon executes a check against the PostgreSQL database connection pool and returns <code className="text-emerald-400 font-mono">{`{"name":"GoTrue","version":"..."}`}</code> with HTTP 200 OK. This registers legitimate traffic and database connectivity without you needing to expose any private API credentials!
          </p>
        </div>
      ),
    },
    {
      question: 'Do I need to keep this web tab open 24/7 for the pings to work?',
      answer: (
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            <strong className="text-white">No!</strong> The pings are executed directly by SupaPulse&apos;s Node.js backend server. You can close your browser anytime.
          </p>
          <p>
            Furthermore, you can hook our <code className="text-emerald-400 font-mono">/api/cron</code> endpoint into our free 1-click GitHub Actions workflow or cron-job.org to guarantee 100% daily pings even if this applet restarts.
          </p>
        </div>
      ),
    },
    {
      question: 'What should I do if SupaPulse detects my database is already PAUSED?',
      answer: (
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            If a database was already paused before you added it to SupaPulse (or if it returns HTTP 503), an automated HTTP request cannot unpause it directly—Supabase requires account owner consent to spin the instance back up.
          </p>
          <p>
            Simply open your <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-emerald-400 underline inline-flex items-center gap-1">Supabase Dashboard <ExternalLink className="w-3 h-3" /></a>, select your project, and click <strong className="text-white">&quot;Restore Project&quot;</strong>. Once restored, SupaPulse will ping it every day to prevent it from ever pausing again!
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Policy Card */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-white">
              Understanding Supabase Free-Tier Inactivity Rules
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Supabase enforces a strict 7-day inactivity pause policy on all Free tier databases to prevent idle resources from consuming cloud infrastructure. Pinging the database every 1 day ensures your project stays 100% active, preventing unexpected downtime and cold restarts for your users.
            </p>
          </div>
        </div>

        {/* 7-Day Timeline Visualization */}
        <div className="mt-6 pt-6 border-t border-slate-800">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-4">
            Inactivity Lifespan & Daily Keep-Alive Protection
          </h3>

          <div className="space-y-3">
            <div className="relative pt-6 pb-2">
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden flex">
                <div className="w-[14.28%] bg-emerald-400 h-full" title="Day 1: Daily Ping window" />
                <div className="w-[42.85%] bg-slate-700 h-full" title="Days 2-4: Safe" />
                <div className="w-[28.57%] bg-amber-500/70 h-full" title="Days 5-6: Warning threshold" />
                <div className="w-[14.3%] bg-red-500 h-full" title="Day 7: Automatic Pause" />
              </div>

              {/* Day markers */}
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-2">
                <span className="text-emerald-400 font-semibold">Day 0 (Pinged)</span>
                <span className="text-emerald-300">Day 1 (Next Ping)</span>
                <span className="text-slate-400">Day 3</span>
                <span className="text-amber-400">Day 5</span>
                <span className="text-red-400 font-semibold">Day 7 (Paused)</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              With SupaPulse&apos;s 1-day interval, your project never leaves the green safe zone, ensuring the 7-day countdown clock is constantly reset back to Day 0.
            </p>
          </div>
        </div>
      </div>

      {/* Accordion FAQs */}
      <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 shadow-sm space-y-3">
        <h3 className="text-base font-bold text-white mb-4">
          Frequently Asked Questions
        </h3>

        <div className="divide-y divide-slate-800/80">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-3.5">
              <button
                onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                className="w-full flex items-center justify-between text-left text-sm font-medium text-slate-200 hover:text-white transition-colors"
              >
                <span>{faq.question}</span>
                {openIndex === idx ? (
                  <ChevronUp className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                )}
              </button>
              {openIndex === idx && <div className="mt-2.5 pt-1">{faq.answer}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
