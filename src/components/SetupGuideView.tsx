import { ShieldOff } from 'lucide-react';

export function SetupGuideView({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'space-y-6' : 'max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6'}>
      <div className="rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldOff className="h-6 w-6 text-slate-500 dark:text-slate-400" />
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Firebase &amp; Supabase Disabled
          </h1>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Both Firebase (Auth &amp; Firestore) and Supabase have been disabled. App Bazar is currently running in local mode.
        </p>
      </div>
    </div>
  );
}
