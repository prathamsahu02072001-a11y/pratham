import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import type { ColumnProfile, DatasetProfile, NavigationSection } from '../types/datamind';
import {
  BoxPlotChart,
  CategoryBarChart,
  CategoryDonutChart,
  CorrelationHeatmap,
  HistogramChart,
} from './Charts';

interface ProfilingPageProps {
  profile: DatasetProfile | null;
  onNavigate: (section: NavigationSection) => void;
}

export function ProfilingPage({ profile, onNavigate }: ProfilingPageProps) {
  const [selectedColName, setSelectedColName] = useState<string>('');

  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">
          No Dataset Profile Available
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a CSV or Excel dataset to automatically calculate numerical quartiles, categorical distributions, date intervals, and correlation matrices.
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

  const { overview, columns, correlationMatrix } = profile;
  const activeCol: ColumnProfile =
    columns.find((c) => c.name === selectedColName) ?? columns[0];

  const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Automatic Data Profiling
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Deterministic statistical inspection of {overview.datasetName} ({overview.fileType.toUpperCase()}
            {overview.sheetName ? ` · Sheet: ${overview.sheetName}` : ''})
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('advisor')}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium self-start whitespace-nowrap"
        >
          Proceed to AI Analytics Advisor
        </button>
      </div>

      {/* Dataset Overview Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Total Rows</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {overview.totalRows.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Total Columns</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {overview.totalColumns}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Numerical / Date</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {overview.numericalColumns} / {overview.datetimeColumns}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Categorical / Bool</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {overview.categoricalColumns} / {overview.booleanColumns}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">Text / Mixed</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {overview.textColumns} / {overview.mixedColumns}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90">
          <p className="text-xs text-slate-400">File Size</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-slate-50 tabular-nums">
            {formatSize(overview.fileSizeBytes)}
          </p>
        </div>
      </section>

      {/* Column-Level Profile Table */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Column-Level Statistical Summary
          </h2>
          <span className="text-xs text-slate-400">Click any row to inspect distributions</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b1120] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Column Name</th>
                <th className="px-4 py-3 font-medium">Detected Type</th>
                <th className="px-4 py-3 font-medium text-right">Non-Null</th>
                <th className="px-4 py-3 font-medium text-right">Missing</th>
                <th className="px-4 py-3 font-medium text-right">Unique</th>
                <th className="px-4 py-3 font-medium">Summary / Range</th>
                <th className="px-4 py-3 font-medium">Examples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {columns.map((col) => {
                const isSelected = activeCol?.name === col.name;
                const flags: string[] = [];
                if (col.isPotentialId) flags.push('ID');
                if (col.isConstant) flags.push('Constant');
                if (col.isHighCardinality) flags.push('High-Card');
                if (col.isMixedType) flags.push('Mixed');

                return (
                  <tr
                    key={col.name}
                    onClick={() => setSelectedColName(col.name)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-500/10' : 'hover:bg-slate-800/35'
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-100">
                      <span>{col.name}</span>
                      {flags.length > 0 && (
                        <span className="ml-2 text-[11px] text-amber-400 font-normal">
                          · {flags.join(' · ')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">{col.detectedType}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                      {col.nonNullCount.toLocaleString()}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-mono tabular-nums ${
                        col.missingPercentage >= 20
                          ? 'text-rose-400'
                          : col.missingCount > 0
                            ? 'text-amber-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {col.missingCount} ({col.missingPercentage}%)
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-300">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-400">
                      {col.numericStats ? (
                        <span>
                          μ={col.numericStats.mean} · med={col.numericStats.median} · σ=
                          {col.numericStats.stdDev}
                        </span>
                      ) : col.datetimeStats ? (
                        <span>
                          {col.datetimeStats.minDate} to {col.datetimeStats.maxDate} (
                          {col.datetimeStats.spanDays}d)
                        </span>
                      ) : col.categoricalStats?.topValues[0] ? (
                        <span>
                          Top: {col.categoricalStats.topValues[0].value} (
                          {col.categoricalStats.topValues[0].percentage}%)
                        </span>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-[200px] truncate">
                      {col.exampleValues.slice(0, 3).join(', ') || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deep Column Inspector */}
      {activeCol && (
        <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Column Inspector: {activeCol.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Type: {activeCol.detectedType} · Non-null: {activeCol.nonNullCount} · Missing:{' '}
                {activeCol.missingCount} ({activeCol.missingPercentage}%) · Unique:{' '}
                {activeCol.uniqueCount}
              </p>
            </div>
            <select
              value={activeCol.name}
              onChange={(e) => setSelectedColName(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#0b1120] border border-slate-700 text-xs text-slate-100"
              aria-label="Select column to inspect"
            >
              {columns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.detectedType})
                </option>
              ))}
            </select>
          </div>

          {activeCol.numericStats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {[
                  { label: 'Mean', val: activeCol.numericStats.mean },
                  { label: 'Median', val: activeCol.numericStats.median },
                  { label: 'Std Dev', val: activeCol.numericStats.stdDev },
                  { label: 'Min', val: activeCol.numericStats.min },
                  { label: 'Q1 (25%)', val: activeCol.numericStats.q1 },
                  { label: 'Q3 (75%)', val: activeCol.numericStats.q3 },
                  { label: 'Max', val: activeCol.numericStats.max },
                  { label: 'Skewness', val: activeCol.numericStats.skewness ?? '—' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-lg bg-[#0b1120] border border-slate-800"
                  >
                    <p className="text-[11px] text-slate-400">{stat.label}</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <HistogramChart column={activeCol} />
                <BoxPlotChart column={activeCol} />
              </div>
            </div>
          )}

          {activeCol.categoricalStats && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              <CategoryBarChart column={activeCol} />
              <div className="space-y-4">
                <CategoryDonutChart column={activeCol} />
                <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800 text-xs text-slate-300 space-y-1.5">
                  <p>
                    <span className="text-slate-400">Imbalance Ratio (Max / Min):</span>{' '}
                    <span className="font-mono tabular-nums">
                      {activeCol.categoricalStats.imbalanceRatio}:1
                    </span>
                  </p>
                  {activeCol.categoricalStats.inconsistentCaseGroups.length > 0 && (
                    <p className="text-amber-300">
                      Inconsistent label casing detected:{' '}
                      {activeCol.categoricalStats.inconsistentCaseGroups
                        .map((g) => g.join(' / '))
                        .join('; ')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeCol.datetimeStats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs text-slate-400">Earliest Valid Date</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100">
                  {activeCol.datetimeStats.minDate}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs text-slate-400">Latest Valid Date</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100">
                  {activeCol.datetimeStats.maxDate}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs text-slate-400">Span (Days)</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {activeCol.datetimeStats.spanDays}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs text-slate-400">Median Step (Days)</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {activeCol.datetimeStats.medianIntervalDays ?? 'N/A'}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800">
                <p className="text-xs text-slate-400">Time-Series Suitability</p>
                <p className="mt-1 text-sm font-semibold text-slate-100">
                  {activeCol.datetimeStats.isTimeSeriesCandidate
                    ? 'Suitable for temporal modeling'
                    : 'Limited temporal span'}
                </p>
              </div>
            </div>
          )}

          {!activeCol.numericStats &&
            !activeCol.categoricalStats &&
            !activeCol.datetimeStats && (
              <div className="p-4 rounded-lg bg-[#0b1120] border border-slate-800 text-xs text-slate-300 space-y-2">
                <p>
                  Example entries:{' '}
                  <span className="font-mono text-slate-200">
                    {activeCol.exampleValues.join(' | ') || 'No non-null values'}
                  </span>
                </p>
                {activeCol.mixedBreakdown && (
                  <p className="text-amber-300">
                    Mixed type breakdown: {JSON.stringify(activeCol.mixedBreakdown)}
                  </p>
                )}
              </div>
            )}
        </section>
      )}

      {/* Pearson Correlation Heatmap */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Numerical Correlation Matrix
        </h2>
        <CorrelationHeatmap matrix={correlationMatrix} />
      </section>
    </div>
  );
}
