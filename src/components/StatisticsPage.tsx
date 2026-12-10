import React from 'react';
import { Sigma, Sparkles, UploadCloud } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';

interface StatisticsPageProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  onNavigate: (section: NavigationSection) => void;
}

export function StatisticsPage({
  profile,
  aiResult,
  onNavigate,
}: StatisticsPageProps) {
  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">No Active Dataset</p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a dataset and run the AI Analytics Advisor to receive tailored statistical and analytical method recommendations.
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
          Statistical Techniques Pending AI Analysis
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Run the AI Analytics Advisor on "{profile.overview.datasetName}" to dynamically identify the most informative statistical tests and exploratory methods for your columns.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('advisor')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          <Sparkles className="w-4 h-4" />
          <span>Run AI Analytics Advisor</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-800/80">
        <h1 className="font-display text-2xl font-bold text-slate-50">
          Statistical &amp; Analytical Techniques
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Dynamically selected statistical methods matched to the column types and distributions of {profile.overview.datasetName}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {aiResult.statistical_techniques.map((tech, idx) => (
          <article
            key={`${tech.technique_name}-${idx}`}
            className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <Sigma className="w-4 h-4 text-violet-400 shrink-0" />
                <h2 className="font-display text-base font-semibold text-slate-100">
                  {tech.technique_name}
                </h2>
              </div>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div>
                <p className="font-medium text-slate-400 mb-1">What the Technique Does</p>
                <p className="text-slate-200">{tech.what_it_does}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Why It Is Suitable Here</p>
                <p className="text-slate-300">{tech.why_suitable}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Variables Used</p>
                <p className="font-mono text-blue-300">{tech.variables_used.join(', ')}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                <div>
                  <p className="font-medium text-slate-400 mb-1">Potential Insight Revealed</p>
                  <p className="text-slate-300">{tech.potential_insight}</p>
                </div>
                <div>
                  <p className="font-medium text-slate-400 mb-1">How a Business Can Use It</p>
                  <p className="text-slate-300">{tech.business_usage}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800/80">
                <p className="font-medium text-amber-400 mb-1">Assumptions &amp; Limitations</p>
                <p className="text-slate-400">{tech.assumptions_and_limitations}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
