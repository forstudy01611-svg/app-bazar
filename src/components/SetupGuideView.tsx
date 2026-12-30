import { CheckCircle2, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

interface HealthInfo {
  firebase?: { authOnly?: boolean; configured?: boolean };
  supabase?: { enabled?: boolean; configured?: boolean; writeEnabled?: boolean };
}

export function SetupGuideView({ compact = false }: { compact?: boolean }) {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  }, []);

  const handleSyncCatalog = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await apiFetch('/api/supabase/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        counts?: { categories: number; software: number; content: number };
        error?: string;
      };
      if (res.ok && json.ok && json.counts) {
        setSyncMsg(
          `Synced ${json.counts.categories} categories, ${json.counts.software} software items, and ${json.counts.content} pages to Supabase.`
        );
      } else {
        setSyncMsg(json.error || 'Make sure you ran supabase/schema.sql in Supabase SQL Editor first.');
      }
    } catch {
      setSyncMsg('Could not reach /api/supabase/sync.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className={compact ? 'space-y-6' : 'max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6'}>
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Database className="h-6 w-6 text-emerald-500" />
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Database &amp; Auth Status
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] p-4 space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="h-4 w-4 text-sky-500" />
              <span>Firebase Authentication</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Connected (Auth-only mode for Google &amp; Email sign-in).
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#05192D] p-4 space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <CheckCircle2
                className={`h-4 w-4 ${health?.supabase?.configured ? 'text-emerald-500' : 'text-amber-500'}`}
              />
              <span>Supabase PostgreSQL</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {health?.supabase?.configured
                ? 'Server database connection configured.'
                : 'Checking server configuration...'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleSyncCatalog}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Seed Catalog to Supabase'}</span>
          </button>
          {syncMsg && <p className="text-xs text-slate-600 dark:text-slate-300">{syncMsg}</p>}
        </div>
      </div>
    </div>
  );
}
