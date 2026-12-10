import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Trash2, ShieldCheck } from 'lucide-react';

interface SettingsPageProps {
  historyCount: number;
  autoSaveHistory: boolean;
  onToggleAutoSave: (val: boolean) => void;
  onClearHistory: () => void;
}

export function SettingsPage({
  historyCount,
  autoSaveHistory,
  onToggleAutoSave,
  onClearHistory,
}: SettingsPageProps) {
  const [health, setHealth] = useState<{
    status: string;
    geminiConfigured: boolean;
    maxFileSizeMb: number;
  } | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-5 border-b border-slate-800/80">
        <h1 className="font-display text-2xl font-bold text-slate-50">Workspace Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Review server-side AI service connectivity, workspace storage preferences, and analytical governance rules.
        </p>
      </div>

      {/* Server & Gemini Configuration Status (Read-only, no key inputs) */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          AI Intelligence Engine Status
        </h2>
        {health ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2.5">
              {health.geminiConfigured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-emerald-300 font-medium">
                    Gemini API server-side integration is active and ready.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-amber-300 font-medium">
                    GEMINI_API_KEY is not detected in the server environment. Configure it in the platform Settings &gt; Secrets panel.
                  </span>
                </>
              )}
            </div>
            <p className="text-slate-400">
              Maximum upload limit configured on server:{' '}
              <span className="font-mono text-slate-200">{health.maxFileSizeMb} MB</span> per CSV or Excel file.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Checking backend health status...</p>
        )}
      </section>

      {/* Local Workspace Persistence */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Session &amp; History Storage
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs">
          <div>
            <p className="font-medium text-slate-200">Save dataset profiles &amp; AI advisories locally</p>
            <p className="text-slate-400 mt-0.5">
              Stores recent analyses in browser local storage so you can revisit them across page reloads ({historyCount} saved).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleAutoSave(!autoSaveHistory)}
            className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors shrink-0 ${
              autoSaveHistory
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {autoSaveHistory ? 'Auto-Save Enabled' : 'Auto-Save Disabled'}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">
            Clear all locally cached dataset profiles and AI recommendations from this browser.
          </p>
          <button
            type="button"
            disabled={historyCount === 0}
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-rose-300 text-xs font-medium shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History ({historyCount})</span>
          </button>
        </div>
      </section>

      {/* Governance & Epistemic Policy */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-3 text-xs text-slate-300 leading-relaxed">
        <div className="flex items-center gap-2 text-slate-100 font-display text-base font-semibold">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <h2>Analytical Governance &amp; Privacy Guarantees</h2>
        </div>
        <ul className="space-y-2 list-disc list-inside text-slate-400">
          <li>
            All statistical metrics (mean, median, quartiles, skewness, outliers, missingness, duplicates, correlations) are computed deterministically by backend data-processing logic—never estimated by an LLM.
          </li>
          <li>
            Gemini receives only structural metadata, computed statistical summaries, quality flags, and up to 5 representative rows. Raw files are never persisted on disk.
          </li>
          <li>
            Algorithm rankings represent methodological suitability guidance and never fabricate accuracy, R-squared, precision, or recall scores without empirical model validation.
          </li>
        </ul>
      </section>
    </div>
  );
}
