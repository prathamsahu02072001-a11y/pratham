import React from 'react';
import { Download, FileSpreadsheet, FileText, Sparkles, UploadCloud } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';
import {
  exportAlgorithmsCsv,
  exportFullPdfReport,
  exportProfilingCsv,
  exportQualityCsv,
} from '../utils/reportExport';

interface ReportsPageProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  onNavigate: (section: NavigationSection) => void;
}

export function ReportsPage({ profile, aiResult, onNavigate }: ReportsPageProps) {
  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">
          No Dataset Available for Reporting
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a dataset to generate downloadable PDF executive reports and CSV analysis tables.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload Dataset</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Executive Report &amp; Exports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Genuine analytical findings for {profile.overview.datasetName} · Generated{' '}
            {new Date().toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportFullPdfReport(profile, aiResult)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Full PDF Report</span>
          </button>
          <button
            type="button"
            onClick={() => exportProfilingCsv(profile)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Profiling CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportQualityCsv(profile)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Quality CSV</span>
          </button>
          {aiResult && (
            <button
              type="button"
              onClick={() => exportAlgorithmsCsv(profile, aiResult)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Algorithms CSV</span>
            </button>
          )}
        </div>
      </div>

      {!aiResult && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200">
          <span>
            AI Analytics Advisor has not been run yet. You can export profiling &amp; quality sections now, or run the AI Advisor first to populate all 15 report sections.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Run AI Advisor</span>
          </button>
        </div>
      )}

      {/* Structured 15-Section Preview */}
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 divide-y divide-slate-800/80">
        <div className="p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs text-blue-400 font-medium">
            <FileText className="w-4 h-4" />
            <span>Section 01 · Executive Summary</span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {aiResult
              ? `${aiResult.dataset_understanding.domain_context} ${aiResult.dataset_understanding.observation_summary}`
              : `Dataset "${profile.overview.datasetName}" comprises ${profile.overview.totalRows.toLocaleString()} records across ${profile.overview.totalColumns} columns with ${profile.overview.completenessRate}% overall completeness and ${profile.qualityIssues.length} automated quality findings.`}
          </p>
        </div>

        <div className="p-6 space-y-3">
          <p className="text-xs text-blue-400 font-medium">
            Section 02–04 · Dataset Overview, Characteristics &amp; Profiling Summary
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-400">Dataset Shape</p>
              <p className="font-mono text-slate-100 mt-0.5 tabular-nums">
                {profile.overview.totalRows.toLocaleString()} × {profile.overview.totalColumns}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Column Mix</p>
              <p className="font-mono text-slate-100 mt-0.5 tabular-nums">
                {profile.overview.numericalColumns} num · {profile.overview.categoricalColumns} cat ·{' '}
                {profile.overview.datetimeColumns} date
              </p>
            </div>
            <div>
              <p className="text-slate-400">Duplicates</p>
              <p className="font-mono text-slate-100 mt-0.5 tabular-nums">
                {profile.overview.duplicateRowCount} rows
              </p>
            </div>
            <div>
              <p className="text-slate-400">Missing Cells</p>
              <p className="font-mono text-slate-100 mt-0.5 tabular-nums">
                {profile.overview.totalMissingCells} ({profile.overview.overallMissingPercentage}%)
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-3">
          <p className="text-xs text-blue-400 font-medium">
            Section 05–06 · Data Quality Assessment &amp; Preprocessing
          </p>
          {profile.qualityIssues.length === 0 ? (
            <p className="text-xs text-emerald-400">No structural quality issues detected.</p>
          ) : (
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
              {profile.qualityIssues.map((q) => (
                <li key={q.id}>
                  <span className="font-medium text-slate-100">[{q.severity.toUpperCase()}]</span>{' '}
                  {q.title} — {q.recommendedPreprocessing}
                </li>
              ))}
            </ul>
          )}
        </div>

        {aiResult && (
          <>
            <div className="p-6 space-y-3">
              <p className="text-xs text-blue-400 font-medium">
                Section 07–10 · Objectives, Variables &amp; Best-Suited Algorithms
              </p>
              <div className="space-y-3">
                {aiResult.best_algorithm_per_objective.map((b) => (
                  <div key={b.objective_id} className="text-xs space-y-1">
                    <p className="font-semibold text-slate-100">
                      {b.objective_name} → Best Suited: {b.best_algorithm_name}
                    </p>
                    <p className="text-slate-300">{b.why_ranks_first}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs text-blue-400 font-medium">
                Section 11–13 · Statistical Techniques, Business Applications &amp; Outcomes
              </p>
              <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                {aiResult.statistical_techniques.map((s, i) => (
                  <li key={i}>
                    <strong className="text-slate-100 font-medium">{s.technique_name}:</strong>{' '}
                    {s.business_usage}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 space-y-3">
              <p className="text-xs text-blue-400 font-medium">
                Section 14–15 · Limitations, Assumptions &amp; Next Steps
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {aiResult.limitations.non_validated_disclaimer}
              </p>
              <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
                {aiResult.next_steps.map((n, i) => (
                  <li key={i}>
                    <span className="text-slate-200">{n.phase}:</span> {n.action} ({n.owner_role})
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
