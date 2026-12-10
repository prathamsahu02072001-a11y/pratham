import React, { useState } from 'react';
import { Award, CheckCircle2, Info, Sparkles, UploadCloud } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';

interface AlgorithmsPageProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  focusedObjectiveId: string | null;
  onNavigate: (section: NavigationSection) => void;
}

export function AlgorithmsPage({
  profile,
  aiResult,
  focusedObjectiveId,
  onNavigate,
}: AlgorithmsPageProps) {
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string>('');

  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">No Active Dataset</p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a dataset and run the AI Analytics Advisor to receive dynamic machine learning algorithm rankings.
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

  if (!aiResult) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">
          AI Algorithm Advisor Not Yet Run
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Your dataset "{profile.overview.datasetName}" is profiled. Run the AI Analytics Advisor to dynamically rank machine learning algorithms for each discovered objective.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('advisor')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          <Sparkles className="w-4 h-4" />
          <span>Go to AI Analytics Advisor</span>
        </button>
      </div>
    );
  }

  const groups = aiResult.algorithm_recommendations;
  const activeId =
    (selectedObjectiveId && groups.some((g) => g.objective_id === selectedObjectiveId)
      ? selectedObjectiveId
      : focusedObjectiveId && groups.some((g) => g.objective_id === focusedObjectiveId)
        ? focusedObjectiveId
        : groups[0]?.objective_id) ?? '';

  const activeGroup = groups.find((g) => g.objective_id === activeId) ?? groups[0];
  const bestMatch =
    aiResult.best_algorithm_per_objective.find((b) => b.objective_id === activeGroup?.objective_id) ??
    aiResult.best_algorithm_per_objective.find(
      (b) => b.objective_name === activeGroup?.objective_name,
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            Dynamic Machine Learning Algorithm Advisor
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tailored algorithm rankings and methodological justifications for {profile.overview.datasetName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-medium self-start whitespace-nowrap"
        >
          Export Advisory Report
        </button>
      </div>

      {/* Epistemic Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[#0f172a] border border-blue-500/25 text-xs text-slate-300">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-slate-100 font-medium">
            Suitability Advisory (Not Experimentally Trained Scores):
          </strong>{' '}
          {aiResult.limitations.non_validated_disclaimer}
        </p>
      </div>

      {/* Objective Segmented Filter */}
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#0b1120] border border-slate-800/90">
          {groups.map((g, idx) => {
            const active = g.objective_id === activeGroup?.objective_id;
            return (
              <button
                key={g.objective_id}
                type="button"
                onClick={() => setSelectedObjectiveId(g.objective_id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                0{idx + 1}. {g.objective_name}
              </button>
            );
          })}
        </div>
      )}

      {/* Best Algorithm Selection */}
      {bestMatch && (
        <section className="rounded-xl bg-[#0f172a] border border-blue-500/35 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-blue-400">
                <Award className="w-4 h-4 shrink-0" />
                <span>Best-Suited Primary Algorithm · {bestMatch.objective_name}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-50">
                {bestMatch.best_algorithm_name}
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">Rank #1 Selection</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs leading-relaxed">
            <div className="space-y-3">
              <div>
                <p className="font-medium text-slate-400 mb-1">Why It Ranks First</p>
                <p className="text-slate-200">{bestMatch.why_ranks_first}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Why Alternatives Rank Lower</p>
                <p className="text-slate-300">{bestMatch.why_alternatives_rank_lower}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="font-medium text-slate-400 mb-1">
                  Conditions That Could Change This Ranking
                </p>
                <ul className="space-y-1 text-slate-300 list-disc list-inside">
                  {bestMatch.conditions_that_change_ranking.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">
                  Required Empirical Validation Protocol
                </p>
                <ul className="space-y-1 text-blue-200 list-disc list-inside">
                  {bestMatch.required_validation_protocol.map((v, i) => (
                    <li key={i}>{v}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80">
            <strong className="text-slate-300 font-medium">Confidence Caveat:</strong>{' '}
            {bestMatch.confidence_caveat}
          </p>
        </section>
      )}

      {/* Ranked Algorithms Detailed Breakdown */}
      {activeGroup && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Ranked Candidate Algorithms ({activeGroup.algorithms.length})
          </h2>

          <div className="space-y-5">
            {[...activeGroup.algorithms]
              .sort((a, b) => a.ranking - b.ranking)
              .map((alg) => (
                <article
                  key={`${alg.ranking}-${alg.algorithm_name}`}
                  className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
                    <div>
                      <p className="text-xs text-slate-400 font-mono">
                        Rank #{alg.ranking} · {alg.algorithm_category}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-100 mt-0.5">
                        {alg.algorithm_name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{alg.suitability_assessment}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs leading-relaxed">
                    <div className="space-y-3">
                      <div>
                        <p className="font-medium text-slate-400 mb-1">
                          Why This Algorithm Is Appropriate
                        </p>
                        <p className="text-slate-200">{alg.why_appropriate}</p>
                      </div>
                      <div>
                        <p className="font-medium text-slate-400 mb-1">
                          Supporting Dataset Characteristics
                        </p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {alg.supporting_dataset_characteristics.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium text-slate-400 mb-1">Expected Analytical Outcome</p>
                        <p className="text-blue-200">{alg.expected_analytical_outcome}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="font-medium text-slate-400 mb-1">Required Preprocessing</p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {alg.required_preprocessing.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium text-slate-400 mb-1">Important Assumptions</p>
                        <ul className="space-y-1 text-slate-300 list-disc list-inside">
                          {alg.important_assumptions.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <p className="font-medium text-emerald-400 mb-1">Advantages</p>
                          <ul className="space-y-1 text-slate-300 list-disc list-inside">
                            {alg.advantages.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-medium text-amber-400 mb-1">Limitations</p>
                          <ul className="space-y-1 text-slate-400 list-disc list-inside">
                            {alg.limitations.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80">
                    <strong className="text-slate-300 font-medium">
                      Computational Considerations:
                    </strong>{' '}
                    {alg.computational_considerations}
                  </p>
                </article>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
