import React, { useMemo, useState } from 'react';
import { Search, UploadCloud } from 'lucide-react';
import type { DatasetProfile, NavigationSection } from '../types/datamind';
import { ScatterPlotChart, TimeSeriesLineChart } from './Charts';

interface ExplorerPageProps {
  profile: DatasetProfile | null;
  onNavigate: (section: NavigationSection) => void;
}

export function ExplorerPage({ profile, onNavigate }: ExplorerPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const numericCols = useMemo(
    () =>
      profile?.columns.filter((c) => c.detectedType === 'numerical' && !c.isPotentialId) ?? [],
    [profile],
  );
  const dateCols = useMemo(
    () => profile?.columns.filter((c) => c.detectedType === 'datetime') ?? [],
    [profile],
  );

  const [xCol, setXCol] = useState<string>('');
  const [yCol, setYCol] = useState<string>('');
  const [dateCol, setDateCol] = useState<string>('');
  const [tsValCol, setTsValCol] = useState<string>('');

  const resolvedX = xCol && numericCols.some((c) => c.name === xCol) ? xCol : numericCols[0]?.name ?? '';
  const resolvedY =
    yCol && numericCols.some((c) => c.name === yCol)
      ? yCol
      : (numericCols[1]?.name ?? numericCols[0]?.name ?? '');
  const resolvedDate =
    dateCol && dateCols.some((c) => c.name === dateCol) ? dateCol : dateCols[0]?.name ?? '';
  const resolvedTsVal =
    tsValCol && numericCols.some((c) => c.name === tsValCol)
      ? tsValCol
      : numericCols[0]?.name ?? '';

  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">No Active Dataset</p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a CSV or Excel dataset to inspect raw rows, search records, and explore interactive variable relationships.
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

  const visibleColumns =
    typeFilter === 'all'
      ? profile.columns
      : profile.columns.filter((c) => c.detectedType === typeFilter);

  const filteredRows = profile.previewRows.filter((row) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return visibleColumns.some((col) =>
      String(row[col.name] ?? '')
        .toLowerCase()
        .includes(q),
    );
  });

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">Dataset Explorer</h1>
          <p className="mt-1 text-sm text-slate-400 font-mono tabular-nums">
            {profile.overview.datasetName} · Showing {filteredRows.length} of{' '}
            {profile.previewRows.length} preview rows ({profile.overview.totalRows.toLocaleString()}{' '}
            total)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search preview rows..."
              className="pl-9 pr-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 w-56"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-xs text-slate-200"
            aria-label="Filter columns by detected type"
          >
            <option value="all">All Column Types ({profile.columns.length})</option>
            <option value="numerical">Numerical ({profile.overview.numericalColumns})</option>
            <option value="categorical">Categorical ({profile.overview.categoricalColumns})</option>
            <option value="datetime">Date/Time ({profile.overview.datetimeColumns})</option>
            <option value="boolean">Boolean ({profile.overview.booleanColumns})</option>
            <option value="text">Text ({profile.overview.textColumns})</option>
          </select>
        </div>
      </div>

      {/* Data Grid */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#0b1120] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-3 py-3 font-mono text-[11px] text-slate-500">#</th>
                {visibleColumns.map((col) => (
                  <th key={col.name} className="px-3 py-3 font-medium whitespace-nowrap">
                    <span className="text-slate-200">{col.name}</span>
                    <span className="ml-1.5 text-[10px] font-mono text-slate-500">
                      {col.detectedType}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="px-4 py-10 text-center text-slate-400"
                  >
                    No preview rows match "{search}".
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-500">
                      {safePage * pageSize + idx + 1}
                    </td>
                    {visibleColumns.map((col) => {
                      const val = row[col.name];
                      const empty = val === null || val === undefined || val === '';
                      const isNum = col.detectedType === 'numerical';
                      return (
                        <td
                          key={col.name}
                          className={`px-3 py-2.5 max-w-[220px] truncate ${
                            empty
                              ? 'text-slate-600 italic'
                              : isNum
                                ? 'font-mono tabular-nums text-slate-200'
                                : 'text-slate-300'
                          }`}
                        >
                          {empty ? 'null' : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Page {safePage + 1} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Relationship Visualizations */}
      {(numericCols.length >= 2 || (dateCols.length >= 1 && numericCols.length >= 1)) && (
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {numericCols.length >= 2 && (
            <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Bivariate Scatter Explorer
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={resolvedX}
                    onChange={(e) => setXCol(e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#0b1120] border border-slate-700 text-slate-200"
                    aria-label="X axis variable"
                  >
                    {numericCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        X: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={resolvedY}
                    onChange={(e) => setYCol(e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#0b1120] border border-slate-700 text-slate-200"
                    aria-label="Y axis variable"
                  >
                    {numericCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        Y: {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <ScatterPlotChart rows={profile.sampledRows} xCol={resolvedX} yCol={resolvedY} />
            </div>
          )}

          {dateCols.length >= 1 && numericCols.length >= 1 && (
            <div className="p-5 rounded-xl bg-[#0f172a] border border-slate-800/90 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Chronological Trend Explorer
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={resolvedDate}
                    onChange={(e) => setDateCol(e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#0b1120] border border-slate-700 text-slate-200"
                    aria-label="Date column"
                  >
                    {dateCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        Date: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={resolvedTsVal}
                    onChange={(e) => setTsValCol(e.target.value)}
                    className="px-2.5 py-1 rounded bg-[#0b1120] border border-slate-700 text-slate-200"
                    aria-label="Metric column"
                  >
                    {numericCols.map((c) => (
                      <option key={c.name} value={c.name}>
                        Metric: {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <TimeSeriesLineChart
                rows={profile.sampledRows}
                dateCol={resolvedDate}
                valueCol={resolvedTsVal}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
