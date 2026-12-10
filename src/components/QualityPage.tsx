import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  UploadCloud,
} from 'lucide-react';
import type { DatasetProfile, IssueSeverity, NavigationSection } from '../types/datamind';
import { MissingValuesChart } from './Charts';

interface QualityPageProps {
  profile: DatasetProfile | null;
  onNavigate: (section: NavigationSection) => void;
}

export function QualityPage({ profile, onNavigate }: QualityPageProps) {
  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">
          No Quality Diagnostic Active
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a dataset to automatically audit missing values, duplicates, mixed types, outliers, identifiers, and preprocessing steps.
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

  const { overview, qualityIssues, columns } = profile;
  const highCount = qualityIssues.filter((q) => q.severity === 'high').length;
  const medCount = qualityIssues.filter((q) => q.severity === 'medium').length;
  const lowCount = qualityIssues.filter((q) => q.severity === 'low').length;

  const severityMeta = (sev: IssueSeverity) => {
    if (sev === 'high') {
      return {
        label: 'High Severity',
        color: 'text-rose-400',
        Icon: ShieldAlert,
      };
    }
    if (sev === 'medium') {
      return {
        label: 'Medium Severity',
        color: 'text-amber-400',
        Icon: AlertTriangle,
      };
    }
    return {
      label: 'Low Severity',
      color: 'text-blue-400',
      Icon: Info,
    };
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Data Quality &amp; Preprocessing Advisor
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Non-destructive audit for {overview.datasetName}. Original uploaded records remain completely unaltered.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('advisor')}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium self-start whitespace-nowrap"
        >
          Run AI Advisor
        </button>
      </div>

      {/* Summary Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Completeness Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {overview.completenessRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {overview.totalMissingCells.toLocaleString()} missing cells
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Duplicate Records</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {overview.duplicateRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overview.duplicateColumns.length} identical column group(s)
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">High / Medium Findings</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {highCount} / {medCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">{lowCount} low-severity advisory</p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Original Data Status</p>
          <p className="mt-1.5 text-sm font-semibold text-emerald-400">Preserved Unmodified</p>
          <p className="mt-1 text-xs text-slate-500">Transparent guidance only</p>
        </div>
      </section>

      {/* Missingness Chart */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Missing-Value Distribution by Column
        </h2>
        <MissingValuesChart columns={columns} />
      </section>

      {/* Detailed Quality Issues */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Detected Quality Issues &amp; Preprocessing Guidance
        </h2>

        {qualityIssues.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#0f172a] border border-slate-800 flex items-center gap-3 text-sm text-emerald-300">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              No missing values, duplicates, mixed types, constant columns, or structural anomalies were flagged. Standard feature scaling and cross-validation splitting still apply before modeling.
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            {qualityIssues.map((issue) => {
              const { label, color, Icon } = severityMeta(issue.severity);
              return (
                <article
                  key={issue.id}
                  className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="space-y-1">
                      <div className={`flex items-center gap-2 text-xs font-medium ${color}`}>
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{label}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400">{issue.category}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-100">
                        {issue.title}
                      </h3>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        issue.addressBeforeModeling ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {issue.addressBeforeModeling
                        ? 'Address before modeling'
                        : 'Inspect during feature engineering'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{issue.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800/80 text-xs">
                    <div>
                      <p className="font-medium text-slate-400 mb-1">Affected Columns</p>
                      <p className="font-mono text-slate-200">{issue.affectedColumns.join(', ')}</p>
                    </div>
                    <div>
                      <p className="font-medium text-slate-400 mb-1">Why It Matters</p>
                      <p className="text-slate-300 leading-relaxed">{issue.whyItMatters}</p>
                    </div>
                    <div>
                      <p className="font-medium text-slate-400 mb-1">
                        Recommended Preprocessing Technique
                      </p>
                      <p className="text-blue-200 leading-relaxed">
                        {issue.recommendedPreprocessing}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
