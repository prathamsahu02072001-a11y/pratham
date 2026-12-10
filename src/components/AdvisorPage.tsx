import React, { useState } from 'react';
import {
  Sparkles,
  AlertCircle,
  Loader2,
  ArrowRight,
  Target,
  CheckCircle2,
  UploadCloud,
  RefreshCw,
} from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';

interface AdvisorPageProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  analyzing: boolean;
  aiError: string | null;
  onRunAnalysis: (options?: {
    customQuestion?: string;
    selectedObjectiveFocus?: string;
  }) => Promise<void>;
  onResetOptions: () => void;
  onNavigate: (section: NavigationSection) => void;
  onFocusObjectiveForAlgorithms: (objectiveId: string) => void;
}

export function AdvisorPage({
  profile,
  aiResult,
  analyzing,
  aiError,
  onRunAnalysis,
  onResetOptions,
  onNavigate,
  onFocusObjectiveForAlgorithms,
}: AdvisorPageProps) {
  const [customQuestion, setCustomQuestion] = useState(
    aiResult?.custom_question_used ?? '',
  );
  const [selectedObjective, setSelectedObjective] = useState<string>('');

  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">
          Upload a Dataset to Activate the AI Advisor
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          The Gemini AI Analytics Advisor examines your dataset's computed statistical profile, column types, and quality findings to discover tailored analytical objectives.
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunAnalysis({
      customQuestion: customQuestion.trim() || undefined,
      selectedObjectiveFocus: selectedObjective || undefined,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            AI Analytical Objective Discovery
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Dynamic Gemini reasoning over {profile.overview.datasetName} ({profile.overview.totalRows.toLocaleString()} rows · {profile.overview.totalColumns} columns)
          </p>
        </div>
        {aiResult && (
          <button
            type="button"
            onClick={() => onNavigate('algorithms')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium self-start whitespace-nowrap"
          >
            <span>Explore Algorithm Rankings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Prompt / Business Question Configuration */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="custom-question" className="block text-xs font-medium text-slate-300">
              Optional Business Question or Analytical Focus
            </label>
            <input
              id="custom-question"
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder="e.g., What factors explain high churn or return rates? Or how should we segment accounts?"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b1120] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          {aiResult && aiResult.analytical_objectives.length > 0 && (
            <div className="lg:w-64 space-y-1.5">
              <label htmlFor="objective-focus" className="block text-xs font-medium text-slate-300">
                Deep-Dive Objective Focus
              </label>
              <select
                id="objective-focus"
                value={selectedObjective}
                onChange={(e) => setSelectedObjective(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0b1120] border border-slate-700 text-xs text-slate-200"
              >
                <option value="">Discover all objectives automatically</option>
                {aiResult.analytical_objectives.map((o) => (
                  <option key={o.id} value={o.objective_name}>
                    {o.objective_name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-center gap-2 shrink-0">
            {(aiResult || customQuestion || selectedObjective) && (
              <button
                type="button"
                disabled={analyzing}
                onClick={() => {
                  setCustomQuestion('');
                  setSelectedObjective('');
                  onResetOptions();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <span>Start Fresh</span>
              </button>
            )}
            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing with Gemini...</span>
                </>
              ) : aiResult ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Re-run AI Advisor</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Discover Objectives &amp; ML Paths</span>
                </>
              )}
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Submitting sends only the statistical profile, column metadata, quality diagnostics, and up to 5 sample rows to the Gemini API.
        </p>
      </form>

      {/* Error State */}
      {aiError && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-sm text-rose-200"
        >
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">AI Advisor Request Failed</p>
            <p className="text-xs text-rose-300">{aiError}</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {analyzing && (
        <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-8 text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-400 mx-auto" />
          <p className="font-display text-base font-medium text-slate-100">
            Generating Dataset-Specific Analytical Objectives &amp; Algorithm Rankings
          </p>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            Evaluating column distributions, missingness patterns, correlations, and potential target variables via Gemini...
          </p>
        </div>
      )}

      {/* Results */}
      {aiResult && !analyzing && (
        <div className="space-y-8">
          {/* Dataset Understanding */}
          <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <h2 className="font-display text-base font-semibold text-slate-100">
                AI Dataset Understanding
              </h2>
              <span className="text-xs text-slate-400 font-mono">
                Generated {new Date(aiResult.generated_at).toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
              <div>
                <p className="font-medium text-slate-400 mb-1">Detected Domain Context</p>
                <p className="text-slate-200">{aiResult.dataset_understanding.domain_context}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Entity &amp; Record Granularity</p>
                <p className="text-slate-200">{aiResult.dataset_understanding.entity_granularity}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Structural Observation Summary</p>
                <p className="text-slate-300">{aiResult.dataset_understanding.observation_summary}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Data Readiness &amp; Suitability</p>
                <p className="text-slate-300">
                  {aiResult.dataset_understanding.data_readiness_assessment}{' '}
                  {aiResult.dataset_understanding.suitability_notes}
                </p>
              </div>
            </div>
          </section>

          {/* Discovered Analytical Objectives */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Discovered Analytical Objectives ({aiResult.analytical_objectives.length})
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {aiResult.analytical_objectives.map((obj, idx) => (
                <article
                  key={obj.id}
                  className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-blue-400 font-medium">
                          Objective 0{idx + 1} · {obj.analytical_problem_type}
                        </p>
                        <h3 className="font-display text-base font-semibold text-slate-100 mt-1">
                          {obj.objective_name}
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm text-slate-200 font-medium leading-snug">
                      "{obj.business_question}"
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">{obj.why_suitable}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80 text-xs">
                      <div>
                        <p className="text-slate-400 font-medium mb-1">Potential Target Variable</p>
                        <p className="font-mono text-slate-100">
                          {obj.potential_target_variable ?? 'None (Unsupervised / Exploratory)'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium mb-1">Relevant Input Variables</p>
                        <p className="font-mono text-slate-300">
                          {obj.relevant_input_variables.join(', ') || 'All non-ID features'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400 font-medium mb-1">Required Assumptions</p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {obj.required_assumptions.slice(0, 3).map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium mb-1">Data Limitations</p>
                        <ul className="space-y-1 text-slate-400 list-disc list-inside">
                          {obj.data_limitations.slice(0, 3).map((l, i) => (
                            <li key={i}>{l}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedObjective(obj.objective_name);
                      }}
                      className="text-xs text-slate-400 hover:text-slate-200"
                    >
                      Set as re-run focus
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocusObjectiveForAlgorithms(obj.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                    >
                      <span>View Recommended Algorithms</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Target & Input Variable Roles */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-2">
                <Target className="w-4 h-4 text-violet-400" />
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Target Variable Assessment
                </h2>
              </div>
              <div className="p-5">
                {aiResult.target_variables.length === 0 ? (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    No single mandatory target column was forced. Unsupervised or multi-objective analytical paths are recommended for this dataset.
                  </p>
                ) : (
                  <div className="space-y-4 divide-y divide-slate-800/70">
                    {aiResult.target_variables.map((tv) => (
                      <div key={tv.column_name} className="pt-3 first:pt-0 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-slate-100">
                            {tv.column_name}
                          </span>
                          <span className="text-violet-300">{tv.problem_type}</span>
                        </div>
                        <p className="text-slate-300">{tv.rationale}</p>
                        <p className="text-slate-500">Caveat: {tv.caveats}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Input Variables &amp; Feature Roles
                </h2>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0b1120] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Column</th>
                      <th className="px-4 py-2.5 font-medium">Relevance</th>
                      <th className="px-4 py-2.5 font-medium">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {aiResult.input_variables.map((iv) => (
                      <tr key={iv.column_name}>
                        <td className="px-4 py-2.5 font-mono text-slate-100">{iv.column_name}</td>
                        <td className="px-4 py-2.5 text-slate-300">{iv.predictive_relevance}</td>
                        <td className="px-4 py-2.5 text-slate-400">{iv.role_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
