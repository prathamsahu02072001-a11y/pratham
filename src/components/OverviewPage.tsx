import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  ArrowRight,
  Database,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileSpreadsheet,
  RefreshCw,
  ChevronDown,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  AnalysisHistoryEntry,
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';

interface OverviewPageProps {
  history: AnalysisHistoryEntry[];
  activeProfile: DatasetProfile | null;
  activeAiResult: GeminiAnalysisResult | null;
  onNavigate: (section: NavigationSection) => void;
  onLoadHistoryEntry: (entry: AnalysisHistoryEntry) => void;
  onStartFreshUpload: () => void;
  onResetActiveSession: () => void;
  onResetWorkspace: () => void;
  onDeleteHistoryEntry: (id: string) => void;
  onDeleteAllHistory: () => void;
}

export function OverviewPage({
  history,
  activeProfile,
  activeAiResult,
  onNavigate,
  onLoadHistoryEntry,
  onStartFreshUpload,
  onResetActiveSession,
  onResetWorkspace,
  onDeleteHistoryEntry,
  onDeleteAllHistory,
}: OverviewPageProps) {
  const [refreshOpen, setRefreshOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!refreshOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setRefreshOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRefreshOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [refreshOpen]);

  const totalDatasets = history.length;
  const totalAiAnalyses = history.filter((h) => h.aiResult !== null).length;
  const latestEntry = history[0] ?? null;

  const avgCompleteness =
    totalDatasets > 0
      ? (
          history.reduce(
            (acc, h) => acc + (typeof h.completenessRate === 'number' ? h.completenessRate : 0),
            0,
          ) / totalDatasets
        ).toFixed(1)
      : null;

  const qualityIssues = activeProfile?.qualityIssues ?? [];
  const highQualityCount = qualityIssues.filter((q) => q.severity === 'high').length;

  return (
    <div className="space-y-8">
      {/* Header Welcome */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-6 border-b border-slate-800/80">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-blue-400">
            DataMind AI · Intelligent Data Analytics &amp; Machine Learning Advisor
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
            Transform Raw Data into Intelligent Business Decisions.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Upload any CSV or Excel dataset from any industry to automatically profile column statistics,
            diagnose data quality issues, and generate tailored machine learning and statistical recommendations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Dataset</span>
          </button>
          {activeProfile && (
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span>{activeAiResult ? 'View AI Advisor' : 'Run AI Advisor'}</span>
            </button>
          )}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setRefreshOpen((open) => !open)}
              aria-expanded={refreshOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <RefreshCw className="w-4 h-4 text-slate-300" />
              <span>Refresh</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {refreshOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 rounded-xl bg-[#0f172a] border border-slate-700/90 shadow-xl py-1.5 z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setRefreshOpen(false);
                    onStartFreshUpload();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-800/70 transition-colors flex items-start gap-2.5"
                >
                  <UploadCloud className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-slate-100">Start with New Dataset</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clear active session and upload a new file or choose a demo dataset
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!activeProfile}
                  onClick={() => {
                    setRefreshOpen(false);
                    onResetActiveSession();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-800/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-start gap-2.5"
                >
                  <RotateCcw className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-slate-100">Reset Active Analysis</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clear current dataset &amp; AI results while keeping saved history
                    </p>
                  </div>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={totalDatasets === 0 && !activeProfile}
                  onClick={() => {
                    setRefreshOpen(false);
                    onResetWorkspace();
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-slate-800/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-start gap-2.5"
                >
                  <Trash2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-rose-200">Reset Entire Workspace</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Clear active session and all saved dataset history
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Genuine Application State KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Total Datasets Analysed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {totalDatasets}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalDatasets === 0 ? 'No datasets uploaded yet' : 'Across saved workspace sessions'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">AI Analyses Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {totalAiAnalyses}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalAiAnalyses === 0 ? 'Pending AI objective discovery' : 'Gemini-powered ML advisories'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Latest Dataset</p>
          <p
            className="mt-2 font-display text-lg font-semibold text-slate-100 truncate"
            title={latestEntry?.datasetName ?? 'None'}
          >
            {latestEntry ? latestEntry.datasetName : 'None'}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {latestEntry
              ? `${(latestEntry.totalRows ?? 0).toLocaleString()} rows · ${latestEntry.totalColumns ?? 0} cols`
              : 'Upload CSV or Excel to begin'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">
            {activeProfile ? 'Active Dataset Completeness' : 'Average Completeness'}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {activeProfile
              ? `${activeProfile.overview.completenessRate}%`
              : avgCompleteness
                ? `${avgCompleteness}%`
                : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeProfile
              ? `${activeProfile.qualityIssues.length} quality finding(s) detected`
              : 'Calculated upon file profiling'}
          </p>
        </div>
      </section>

      {/* First-Time Empty State OR Active Workspace Summary */}
      {totalDatasets === 0 && !activeProfile ? (
        <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-8 sm:p-10">
          <div className="max-w-2xl space-y-5">
            <div className="flex items-center gap-3 text-blue-400">
              <Database className="w-6 h-6" />
              <h2 className="font-display text-xl font-semibold text-slate-100">
                Start Your First Dataset Analysis
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              No fabricated metrics or sample dashboards are displayed here. Upload a real CSV, XLSX, or
              XLS file from your domain (sales, finance, operations, HR, healthcare, manufacturing,
              surveys, or research) to populate live profiling statistics and AI-driven machine learning guidance.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs font-semibold text-slate-200">01. Upload &amp; Profile</p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Automatic detection of data types, quartiles, category skew, date intervals, and correlations.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs font-semibold text-slate-200">02. Diagnose Quality</p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Surface missingness, duplicates, mixed types, IDs, outliers, and casing inconsistencies.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs font-semibold text-slate-200">03. Discover ML Paths</p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Gemini dynamically ranks algorithms, statistical methods, and business applications.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
              >
                <span>Go to Dataset Upload</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Recent Datasets Table */}
          <section className="xl:col-span-7 rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Recent Analysed Datasets
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                >
                  Upload another
                </button>
                <button
                  type="button"
                  onClick={onDeleteAllHistory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete History</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0b1120] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-medium">Dataset</th>
                    <th className="px-4 py-3 font-medium text-right">Shape</th>
                    <th className="px-4 py-3 font-medium text-right">Completeness</th>
                    <th className="px-4 py-3 font-medium">AI Advisor</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {history.map((entry) => {
                    const isActive = activeProfile?.id === entry?.profile?.id;
                    return (
                      <tr key={entry.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-slate-200 truncate max-w-[200px]">
                                {entry.datasetName}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {(entry.fileType ?? 'csv').toUpperCase()} ·{' '}
                                {new Date(entry.analyzedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                          {(entry.totalRows ?? 0).toLocaleString()} × {entry.totalColumns ?? 0}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                          {entry.completenessRate ?? 0}%
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {entry.aiResult ? (
                            <span className="text-emerald-400">
                              {entry.objectivesCount} objective(s)
                            </span>
                          ) : (
                            <span className="text-slate-500">Not run yet</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => onLoadHistoryEntry(entry)}
                              className={`text-xs font-medium ${
                                isActive
                                  ? 'text-slate-400 cursor-default'
                                  : 'text-blue-400 hover:text-blue-300'
                              }`}
                            >
                              {isActive ? 'Active' : 'Open'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteHistoryEntry(entry.id)}
                              className="text-slate-500 hover:text-rose-400 transition-colors p-1 rounded"
                              aria-label={`Delete ${entry.datasetName} from history`}
                              title="Delete from history"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Quality Overview & Recommended Analytical Objectives */}
          <section className="xl:col-span-5 space-y-6">
            {activeProfile && (
              <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-slate-100">
                    Active Data Quality Summary
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('quality')}
                    className="text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    Inspect details
                  </button>
                </div>
                {activeProfile.qualityIssues.length === 0 ? (
                  <div className="flex items-center gap-2.5 text-sm text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>No structural quality issues flagged in this dataset.</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 ${
                          highQualityCount > 0 ? 'text-rose-400' : 'text-amber-400'
                        }`}
                      />
                      <span>
                        {activeProfile.qualityIssues.length} issue(s) identified ({highQualityCount}{' '}
                        high severity)
                      </span>
                    </div>
                    <ul className="space-y-2 divide-y divide-slate-800/70">
                      {activeProfile.qualityIssues.slice(0, 3).map((issue) => (
                        <li key={issue.id} className="pt-2 first:pt-0 text-xs">
                          <p className="font-medium text-slate-200">{issue.title}</p>
                          <p className="text-slate-400 mt-0.5">
                            {issue.severity.toUpperCase()} · {issue.affectedColumns.slice(0, 3).join(', ')}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Recommended Analytical Objectives
                </h2>
                {activeProfile && (
                  <button
                    type="button"
                    onClick={() => onNavigate('advisor')}
                    className="text-xs font-medium text-blue-400 hover:text-blue-300"
                  >
                    {activeAiResult ? 'Open Advisor' : 'Discover now'}
                  </button>
                )}
              </div>
              {activeAiResult && Array.isArray(activeAiResult.analytical_objectives) ? (
                <ul className="space-y-3 divide-y divide-slate-800/70">
                  {activeAiResult.analytical_objectives.slice(0, 4).map((obj) => (
                    <li key={obj.id} className="pt-3 first:pt-0">
                      <p className="text-sm font-medium text-slate-100">{obj.objective_name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {obj.analytical_problem_type} · Target:{' '}
                        {obj.potential_target_variable ?? 'Unsupervised (no fixed target)'}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  {activeProfile
                    ? 'Your dataset has been profiled. Open the AI Analytics Advisor to dynamically discover analytical objectives and algorithm rankings using Gemini.'
                    : 'Upload a dataset and run the AI Analytics Advisor to view tailored analytical objectives.'}
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
