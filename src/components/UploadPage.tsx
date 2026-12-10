import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Download,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { DatasetProfile, NavigationSection, SampleDatasetMeta } from '../types/datamind';

interface UploadPageProps {
  activeProfile: DatasetProfile | null;
  onProfileLoaded: (profile: DatasetProfile) => void;
  onClearDataset: () => void;
  onNavigate: (section: NavigationSection) => void;
}

const MAX_MB = 15;

export function UploadPage({
  activeProfile,
  onProfileLoaded,
  onClearDataset,
  onNavigate,
}: UploadPageProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [samples, setSamples] = useState<SampleDatasetMeta[]>([]);

  useEffect(() => {
    fetch('/api/samples')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.samples)) setSamples(data.samples);
      })
      .catch(() => {
        // Optional samples list failure is non-blocking
      });
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const parseApiResponse = async (res: Response, fallbackError: string) => {
    const raw = await res.text();
    let data: { profile?: DatasetProfile; error?: string } = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(
        res.ok
          ? 'Server returned an unexpected non-JSON response.'
          : `${fallbackError} (HTTP ${res.status}).`,
      );
    }
    if (!res.ok || !data.profile) {
      throw new Error(data.error || fallbackError);
    }
    return data.profile;
  };

  const handleUploadFile = async (file: File) => {
    setError(null);
    setSuccessMsg(null);
    setSelectedFile({ name: file.name, size: file.size });

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      setError('Unsupported file format. Please upload a .csv, .xlsx, or .xls dataset.');
      return;
    }

    if (file.size === 0) {
      setError('The selected file is empty (0 bytes).');
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      setError(
        `File size (${formatBytes(file.size)}) exceeds the ${MAX_MB} MB upload limit. Please upload a smaller slice or sample.`,
      );
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/datasets/profile', {
        method: 'POST',
        body: formData,
      });
      const profile = await parseApiResponse(res, 'Failed to profile uploaded file.');
      onProfileLoaded(profile);
      setSuccessMsg(
        `Successfully profiled "${profile.overview.datasetName}" (${profile.overview.totalRows.toLocaleString()} rows, ${profile.overview.totalColumns} columns).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleLoadSample = async (sampleId: string) => {
    setError(null);
    setSuccessMsg(null);
    setLoadingSampleId(sampleId);
    try {
      const res = await fetch(`/api/samples/${encodeURIComponent(sampleId)}/load`, {
        method: 'POST',
      });
      const profile = await parseApiResponse(res, 'Failed to load demonstration dataset.');
      setSelectedFile({
        name: profile.overview.datasetName,
        size: profile.overview.fileSizeBytes,
      });
      onProfileLoaded(profile);
      setSuccessMsg(
        `Loaded optional demo dataset "${profile.overview.datasetName}" (${profile.overview.totalRows} rows, ${profile.overview.totalColumns} columns).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sample dataset.');
    } finally {
      setLoadingSampleId(null);
    }
  };

  const handleSwitchSheet = async (sheetName: string) => {
    if (!activeProfile) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/datasets/${encodeURIComponent(activeProfile.id)}/switch-sheet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetName }),
      });
      const profile = await parseApiResponse(res, 'Unable to switch Excel worksheet.');
      onProfileLoaded(profile);
      setSuccessMsg(`Switched active Excel worksheet to "${sheetName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch sheet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            New Dataset Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload a CSV or Excel dataset from any domain to run automatic statistical profiling and AI modeling advice.
          </p>
        </div>
        {activeProfile && (
          <button
            type="button"
            onClick={() => {
              setSelectedFile(null);
              setSuccessMsg(null);
              setError(null);
              onClearDataset();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors self-start"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Clear Dataset</span>
          </button>
        )}
      </div>

      {/* Dropzone */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped) handleUploadFile(dropped);
        }}
        className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-slate-700/90 bg-[#0f172a] hover:border-slate-600'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUploadFile(file);
          }}
        />
        <div className="max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mx-auto text-blue-400">
            {loading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-slate-100">
              {loading ? 'Parsing and Profiling Dataset...' : 'Drag and drop your dataset here'}
            </p>
            <p className="text-xs text-slate-400">
              Supports CSV (.csv), Excel (.xlsx), and Excel 97–2003 (.xls) up to {MAX_MB} MB
            </p>
          </div>
          {selectedFile && (
            <p className="text-xs font-mono text-slate-300 tabular-nums">
              Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
            </p>
          )}
          <div className="pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              <span>Browse Files</span>
            </button>
          </div>
        </div>
      </section>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-sm text-rose-200"
        >
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Dataset Upload Error</p>
            <p className="text-xs text-rose-300 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-sm text-emerald-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="font-medium">Profiling Complete</p>
              <p className="text-xs text-emerald-300 mt-0.5">{successMsg}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('profiling')}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
              >
                View Data Profile
              </button>
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
              >
                <span>Run AI Advisor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy & Data Handling Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[#0f172a] border border-slate-800 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-200 font-medium">Data Handling Transparency:</strong>{' '}
          Your uploaded file is parsed and profiled deterministically without modifying the original records.
          When you invoke the AI Analytics Advisor, only a concise statistical summary, column schema, and up to
          5 representative sample rows are transmitted to the Gemini API—never the entire raw dataset.
        </p>
      </div>

      {/* Dataset Preview Before Analysis */}
      {activeProfile && (
        <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Dataset Preview — {activeProfile.overview.datasetName}
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                {activeProfile.overview.totalRows.toLocaleString()} rows ·{' '}
                {activeProfile.overview.totalColumns} columns ·{' '}
                {formatBytes(activeProfile.overview.fileSizeBytes)} ·{' '}
                {activeProfile.overview.completenessRate}% complete
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {activeProfile.overview.availableSheets &&
                activeProfile.overview.availableSheets.length > 1 && (
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>Worksheet:</span>
                    <select
                      value={activeProfile.overview.sheetName}
                      onChange={(e) => handleSwitchSheet(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0b1120] border border-slate-700 text-slate-100 text-xs"
                    >
                      {activeProfile.overview.availableSheets.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
              >
                <span>Analyze with AI Advisor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeProfile.warnings.length > 0 && (
            <div className="px-5 py-2.5 bg-amber-950/30 border-b border-amber-500/20 text-xs text-amber-200">
              {activeProfile.warnings.join(' ')}
            </div>
          )}

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#0b1120] text-slate-400 sticky top-0 border-b border-slate-800">
                <tr>
                  <th className="px-3 py-2.5 font-mono text-[11px] text-slate-500">#</th>
                  {activeProfile.columns.map((col) => (
                    <th key={col.name} className="px-3 py-2.5 font-medium whitespace-nowrap">
                      <span className="text-slate-200">{col.name}</span>
                      <span className="ml-1.5 text-[10px] font-mono text-slate-500">
                        {col.detectedType}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activeProfile.previewRows.slice(0, 12).map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2 font-mono text-slate-500 tabular-nums">{rIdx + 1}</td>
                    {activeProfile.columns.map((col) => {
                      const val = row[col.name];
                      const empty = val === null || val === undefined || val === '';
                      return (
                        <td
                          key={col.name}
                          className={`px-3 py-2 max-w-[200px] truncate ${
                            empty ? 'text-slate-600 italic' : 'text-slate-300'
                          }`}
                        >
                          {empty ? 'null' : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Optional Demonstration Datasets */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Optional Demonstration Datasets
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            For testing or evaluation only. You can load a sample directly into the profiler or download the raw CSV to test manual upload.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {samples.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-xl bg-[#0f172a] border border-slate-800/90 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-blue-400">
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.domain}</span>
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-100">{s.name}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{s.description}</p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums pt-1">
                  {s.rowsHint} rows · {s.columnsHint} columns · {s.filename}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  disabled={loadingSampleId === s.id}
                  onClick={() => handleLoadSample(s.id)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors"
                >
                  {loadingSampleId === s.id ? 'Loading...' : 'Load Sample'}
                </button>
                <a
                  href={`/api/samples/${encodeURIComponent(s.id)}/download`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0b1120] hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs transition-colors"
                  title={`Download ${s.filename}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
