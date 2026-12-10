import React, { useMemo, useState } from 'react';
import type { ColumnProfile, CorrelationMatrix } from '../types/datamind';

function formatCompactNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2);
}

export function HistogramChart({ column }: { column: ColumnProfile }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const bins = column.numericStats?.histogram ?? [];
  if (bins.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        No histogram bins available for this column.
      </div>
    );
  }

  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const width = 560;
  const height = 220;
  const pad = { top: 20, right: 16, bottom: 42, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const barW = plotW / bins.length;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-300">
          Distribution Histogram — {column.name}
        </span>
        {hoveredIdx !== null && bins[hoveredIdx] ? (
          <span className="text-xs font-mono tabular-nums text-blue-300">
            [{formatCompactNum(bins[hoveredIdx].binStart)}, {formatCompactNum(bins[hoveredIdx].binEnd)}]:{' '}
            {bins[hoveredIdx].count} rows
          </span>
        ) : (
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Mean {formatCompactNum(column.numericStats!.mean)} · Median{' '}
            {formatCompactNum(column.numericStats!.median)}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible select-none"
        role="img"
        aria-label={`Histogram of ${column.name}`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#1e293b"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {bins.map((b, i) => {
          const barH = (b.count / maxCount) * plotH;
          const x = pad.left + i * barW + 2;
          const y = pad.top + plotH - barH;
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={Math.max(4, barW - 4)}
                height={Math.max(1, barH)}
                rx={2}
                fill={isHovered ? '#60a5fa' : '#3b82f6'}
                fillOpacity={isHovered ? 0.95 : 0.75}
              />
              {(i === 0 || i === bins.length - 1 || i === Math.floor(bins.length / 2)) && (
                <text
                  x={x + Math.max(4, barW - 4) / 2}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {formatCompactNum(b.binStart)}
                </text>
              )}
            </g>
          );
        })}
        <text
          x={pad.left + plotW / 2}
          y={height - 1}
          textAnchor="middle"
          className="fill-slate-500 text-[10px]"
        >
          Value Range ({column.name})
        </text>
      </svg>
    </div>
  );
}

export function BoxPlotChart({ column }: { column: ColumnProfile }) {
  const stats = column.numericStats;
  if (!stats) return null;

  const span = stats.max - stats.min || 1;
  const toX = (val: number) => 40 + ((val - stats.min) / span) * 480;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-300">
          Five-Number Summary &amp; Spread — {column.name}
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          IQR {formatCompactNum(stats.iqr)} · Outliers {stats.outlierCount}
        </span>
      </div>
      <svg
        viewBox="0 0 560 110"
        className="w-full h-28"
        role="img"
        aria-label={`Box plot of ${column.name}`}
      >
        <line x1={toX(stats.min)} x2={toX(stats.max)} y1={46} y2={46} stroke="#475569" strokeWidth={2} />
        <line x1={toX(stats.min)} x2={toX(stats.min)} y1={34} y2={58} stroke="#64748b" strokeWidth={2} />
        <line x1={toX(stats.max)} x2={toX(stats.max)} y1={34} y2={58} stroke="#64748b" strokeWidth={2} />

        <rect
          x={toX(stats.q1)}
          y={26}
          width={Math.max(4, toX(stats.q3) - toX(stats.q1))}
          height={40}
          rx={3}
          fill="#6366f1"
          fillOpacity={0.35}
          stroke="#818cf8"
          strokeWidth={1.5}
        />

        <line
          x1={toX(stats.median)}
          x2={toX(stats.median)}
          y1={26}
          y2={66}
          stroke="#f8fafc"
          strokeWidth={2.5}
        />

        {[
          { label: 'Min', val: stats.min, y: 86 },
          { label: 'Q1', val: stats.q1, y: 16 },
          { label: 'Med', val: stats.median, y: 86 },
          { label: 'Q3', val: stats.q3, y: 16 },
          { label: 'Max', val: stats.max, y: 86 },
        ].map((pt) => (
          <text
            key={pt.label}
            x={toX(pt.val)}
            y={pt.y}
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-mono"
          >
            {pt.label}: {formatCompactNum(pt.val)}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function CategoryBarChart({ column }: { column: ColumnProfile }) {
  const items = column.categoricalStats?.topValues.slice(0, 8) ?? [];
  if (items.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-sm text-slate-400">
        No categorical frequencies available.
      </div>
    );
  }
  const maxCount = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-300">
          Top Categories — {column.name}
        </span>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {column.uniqueCount} unique
        </span>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.value} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200 truncate max-w-[68%]" title={item.value}>
                {item.value}
              </span>
              <span className="font-mono tabular-nums text-slate-400">
                {item.count} ({item.percentage}%)
              </span>
            </div>
            <div className="h-2 w-full rounded bg-slate-800/80 overflow-hidden">
              <div
                className="h-full rounded bg-violet-500/80"
                style={{ width: `${Math.max(2, (item.count / maxCount) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const DONUT_PALETTE = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#64748b'];

export function CategoryDonutChart({ column }: { column: ColumnProfile }) {
  const top = column.categoricalStats?.topValues.slice(0, 5) ?? [];
  if (top.length === 0) return null;
  const totalShown = top.reduce((a, b) => a + b.count, 0);
  const remaining = Math.max(0, column.nonNullCount - totalShown);
  const slices =
    remaining > 0
      ? [...top, { value: 'Other', count: remaining, percentage: Number(((remaining / Math.max(1, column.nonNullCount)) * 100).toFixed(1)) }]
      : top;

  const total = slices.reduce((a, b) => a + b.count, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 140 140" className="w-36 h-36 shrink-0" role="img" aria-label={`Share breakdown of ${column.name}`}>
        {slices.map((s, idx) => {
          const frac = s.count / total;
          const dash = frac * circumference;
          const offset = -cumulative * circumference;
          cumulative += frac;
          return (
            <circle
              key={s.value}
              cx={70}
              cy={70}
              r={radius}
              fill="none"
              stroke={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
              strokeWidth={18}
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={offset}
              transform="rotate(-90 70 70)"
            />
          );
        })}
        <text x={70} y={67} textAnchor="middle" className="fill-slate-100 text-sm font-mono font-semibold">
          {column.uniqueCount}
        </text>
        <text x={70} y={82} textAnchor="middle" className="fill-slate-400 text-[10px]">
          classes
        </text>
      </svg>
      <div className="flex-1 w-full space-y-1.5">
        {slices.map((s, idx) => (
          <div key={s.value} className="flex items-center justify-between text-xs gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length] }}
              />
              <span className="text-slate-300 truncate">{s.value}</span>
            </div>
            <span className="font-mono tabular-nums text-slate-400 shrink-0">{s.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MissingValuesChart({ columns }: { columns: ColumnProfile[] }) {
  const missingCols = columns
    .filter((c) => c.missingCount > 0)
    .sort((a, b) => b.missingPercentage - a.missingPercentage);

  if (missingCols.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-emerald-400">
        100% data completeness across all {columns.length} columns — zero missing values detected.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {missingCols.map((col) => (
        <div key={col.name} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-200 font-medium truncate max-w-[65%]">{col.name}</span>
            <span className="font-mono tabular-nums text-slate-400">
              {col.missingCount} missing ({col.missingPercentage}%)
            </span>
          </div>
          <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded ${
                col.missingPercentage >= 20
                  ? 'bg-rose-500'
                  : col.missingPercentage >= 5
                    ? 'bg-amber-500'
                    : 'bg-blue-500'
              }`}
              style={{ width: `${Math.max(2, col.missingPercentage)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CorrelationHeatmap({ matrix }: { matrix: CorrelationMatrix }) {
  const [hovered, setHovered] = useState<{ i: number; j: number } | null>(null);
  const cols = matrix.columns;

  if (cols.length < 2) {
    return (
      <div className="py-10 text-center text-sm text-slate-400">
        At least two non-identifier numerical columns are required to compute a Pearson correlation matrix.
      </div>
    );
  }

  const cellColor = (r: number) => {
    const abs = Math.min(1, Math.abs(r));
    if (r >= 0) {
      return `rgba(59, 130, 246, ${(0.12 + abs * 0.72).toFixed(2)})`;
    }
    return `rgba(139, 92, 246, ${(0.12 + abs * 0.72).toFixed(2)})`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Pearson r (−1.0 inverse violet to +1.0 positive blue)</span>
        {hovered ? (
          <span className="font-mono tabular-nums text-slate-200">
            {cols[hovered.i]} vs {cols[hovered.j]}: r = {matrix.matrix[hovered.i][hovered.j].toFixed(3)}
          </span>
        ) : (
          <span>Hover any cell to inspect exact correlation</span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-1.5" />
              {cols.map((col) => (
                <th
                  key={col}
                  className="p-1.5 font-medium text-slate-400 text-left max-w-[90px] truncate"
                  title={col}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cols.map((rowCol, i) => (
              <tr key={rowCol}>
                <td
                  className="p-1.5 font-medium text-slate-300 max-w-[120px] truncate pr-3"
                  title={rowCol}
                >
                  {rowCol}
                </td>
                {cols.map((_, j) => {
                  const r = matrix.matrix[i][j];
                  return (
                    <td
                      key={j}
                      onMouseEnter={() => setHovered({ i, j })}
                      onMouseLeave={() => setHovered(null)}
                      className="p-0.5"
                    >
                      <div
                        className="w-12 h-9 rounded flex items-center justify-center font-mono tabular-nums text-[11px] text-slate-100 border border-slate-800/70 transition-transform hover:scale-105"
                        style={{ backgroundColor: cellColor(r) }}
                      >
                        {r.toFixed(2)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.trim().replace(/^[$€£¥₹]\s*/, '').replace(/,/g, '').replace(/%$/, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function ScatterPlotChart({
  rows,
  xCol,
  yCol,
}: {
  rows: Record<string, unknown>[];
  xCol: string;
  yCol: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (const row of rows) {
      const x = toNum(row[xCol]);
      const y = toNum(row[yCol]);
      if (x !== null && y !== null) pts.push({ x, y });
    }
    return pts;
  }, [rows, xCol, yCol]);

  if (points.length < 2) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        Insufficient numeric pairs for {xCol} vs {yCol}.
      </div>
    );
  }

  const minX = Math.min(...points.map((p) => p.x));
  const maxX = Math.max(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y));
  const maxY = Math.max(...points.map((p) => p.y));
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const width = 560;
  const height = 240;
  const pad = { top: 18, right: 20, bottom: 38, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-300">
          Scatter Plot: {xCol} vs {yCol}
        </span>
        {hoveredIdx !== null && points[hoveredIdx] ? (
          <span className="text-xs font-mono tabular-nums text-blue-300">
            ({formatCompactNum(points[hoveredIdx].x)}, {formatCompactNum(points[hoveredIdx].y)})
          </span>
        ) : (
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {points.length} sampled observations
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-60 overflow-visible">
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          const yVal = minY + spanY * t;
          return (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {formatCompactNum(yVal)}
              </text>
            </g>
          );
        })}
        {points.map((p, i) => {
          const cx = pad.left + ((p.x - minX) / spanX) * plotW;
          const cy = pad.top + plotH - ((p.y - minY) / spanY) * plotH;
          const active = hoveredIdx === i;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={active ? 5.5 : 3.5}
              fill={active ? '#a78bfa' : '#3b82f6'}
              fillOpacity={active ? 1 : 0.7}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            />
          );
        })}
        <text x={pad.left} y={height - 14} className="fill-slate-500 text-[10px] font-mono">
          {formatCompactNum(minX)}
        </text>
        <text x={width - pad.right} y={height - 14} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
          {formatCompactNum(maxX)}
        </text>
        <text x={pad.left + plotW / 2} y={height - 2} textAnchor="middle" className="fill-slate-400 text-[10px]">
          {xCol}
        </text>
      </svg>
    </div>
  );
}

export function TimeSeriesLineChart({
  rows,
  dateCol,
  valueCol,
}: {
  rows: Record<string, unknown>[];
  dateCol: string;
  valueCol: string;
}) {
  const series = useMemo(() => {
    const grouped = new Map<string, number[]>();
    for (const row of rows) {
      const dRaw = row[dateCol];
      const vNum = toNum(row[valueCol]);
      if (!dRaw || vNum === null) continue;
      const dt = Date.parse(String(dRaw));
      if (Number.isNaN(dt)) continue;
      const iso = new Date(dt).toISOString().split('T')[0];
      if (!grouped.has(iso)) grouped.set(iso, []);
      grouped.get(iso)!.push(vNum);
    }
    return [...grouped.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, vals]) => ({
        date,
        value: vals.reduce((acc, v) => acc + v, 0) / vals.length,
      }));
  }, [rows, dateCol, valueCol]);

  if (series.length < 2) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        Insufficient chronological points for {dateCol} and {valueCol}.
      </div>
    );
  }

  const minVal = Math.min(...series.map((s) => s.value));
  const maxVal = Math.max(...series.map((s) => s.value));
  const span = maxVal - minVal || 1;
  const width = 560;
  const height = 220;
  const pad = { top: 18, right: 20, bottom: 38, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const coords = series.map((s, i) => ({
    x: pad.left + (i / Math.max(1, series.length - 1)) * plotW,
    y: pad.top + plotH - ((s.value - minVal) / span) * plotH,
    ...s,
  }));

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-300">
          Time Trend: Mean {valueCol} over {dateCol}
        </span>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {series[0].date} to {series[series.length - 1].date}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 overflow-visible">
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          const v = minVal + span * t;
          return (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {formatCompactNum(v)}
              </text>
            </g>
          );
        })}
        <path d={pathD} fill="none" stroke="#3b82f6" strokeWidth={2} />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={2.8} fill="#93c5fd">
            <title>{`${c.date}: ${formatCompactNum(c.value)}`}</title>
          </circle>
        ))}
        <text x={pad.left} y={height - 12} className="fill-slate-500 text-[10px] font-mono">
          {series[0].date}
        </text>
        <text x={width - pad.right} y={height - 12} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
          {series[series.length - 1].date}
        </text>
      </svg>
    </div>
  );
}
