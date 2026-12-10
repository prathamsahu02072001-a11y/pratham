import React from 'react';
import { Briefcase, Sparkles, UploadCloud } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAnalysisResult,
  NavigationSection,
} from '../types/datamind';

interface InsightsPageProps {
  profile: DatasetProfile | null;
  aiResult: GeminiAnalysisResult | null;
  onNavigate: (section: NavigationSection) => void;
}

export function InsightsPage({ profile, aiResult, onNavigate }: InsightsPageProps) {
  if (!profile) {
    return (
      <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-10 text-center space-y-4">
        <p className="font-display text-lg font-semibold text-slate-100">No Active Dataset</p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Upload a dataset and run the AI Analytics Advisor to translate technical findings into executive business applications.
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
          Business Insights Pending AI Analysis
        </p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Run the AI Analytics Advisor on "{profile.overview.datasetName}" to generate actionable business applications, operational implications, and risk caveats.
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
          Business Insights &amp; Decision Support
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Translating analytical recommendations for {profile.overview.datasetName} into decision-ready business actions while distinguishing observed dataset properties from potential future modeling outcomes.
        </p>
      </div>

      {/* Business Applications per Objective */}
      <section className="space-y-5">
        {aiResult.business_applications.map((app, idx) => (
          <article
            key={`${app.objective_name}-${idx}`}
            className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800/80">
              <Briefcase className="w-4 h-4 text-blue-400 shrink-0" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {app.objective_name}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs leading-relaxed">
              <div>
                <p className="font-medium text-slate-400 mb-1">Business Problem</p>
                <p className="text-slate-200">{app.business_problem}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Potential Analytical Insight</p>
                <p className="text-slate-200">{app.potential_insight}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Practical Business Application</p>
                <p className="text-blue-200">{app.business_application}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">Expected Decision-Making Benefits</p>
                <p className="text-slate-300">{app.expected_decision_benefits}</p>
              </div>
              <div>
                <p className="font-medium text-slate-400 mb-1">
                  Operational or Financial Implications
                </p>
                <p className="text-slate-300">{app.operational_or_financial_implications}</p>
              </div>
              <div>
                <p className="font-medium text-amber-400 mb-1">Limitations &amp; Risks</p>
                <p className="text-slate-400">{app.limitations_and_risks}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 text-xs">
              <p className="font-medium text-slate-400 mb-1.5">Recommended Next Steps</p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-slate-300 list-disc list-inside">
                {app.recommended_next_steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>

      {/* Expected Outcomes & Action Plan */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Expected Outcomes &amp; Caveats
          </h2>
          <div className="space-y-4 divide-y divide-slate-800/70">
            {aiResult.expected_outcomes.map((out, idx) => (
              <div key={idx} className="pt-3 first:pt-0 text-xs space-y-1">
                <p className="font-semibold text-slate-100">{out.outcome_title}</p>
                <p className="text-slate-300">{out.business_impact}</p>
                <p className="text-slate-500">
                  Basis: {out.analytical_basis} · Caveat: {out.caveat}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Implementation Roadmap
          </h2>
          <div className="space-y-3 divide-y divide-slate-800/70">
            {aiResult.next_steps.map((step, idx) => (
              <div key={idx} className="pt-3 first:pt-0 text-xs space-y-1">
                <p className="text-blue-400 font-medium">
                  {step.phase} · Owner: {step.owner_role}
                </p>
                <p className="text-slate-200">{step.action}</p>
                <p className="text-slate-500">Deliverable: {step.deliverable}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Constraints & Methodological Limitations */}
      <section className="rounded-xl bg-[#0f172a] border border-slate-800/90 p-6 space-y-4 text-xs">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Dataset Constraints &amp; Methodological Limitations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="font-medium text-slate-400 mb-2">Observed Data Constraints</p>
            <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
              {aiResult.limitations.data_constraints.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-slate-400 mb-2">Methodological Caveats</p>
            <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
              {aiResult.limitations.methodological_caveats.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
