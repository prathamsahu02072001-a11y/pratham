import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DatasetProfile, GeminiAnalysisResult } from '../src/types/datamind.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set your Gemini API key in the Settings > Secrets panel.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildCompactProfilePayload(profile: DatasetProfile) {
  const { overview, columns, qualityIssues, correlationMatrix, sampledRows } = profile;

  const compactColumns = columns.slice(0, 50).map((c) => ({
    name: c.name,
    detectedType: c.detectedType,
    nonNullCount: c.nonNullCount,
    missingCount: c.missingCount,
    missingPercentage: c.missingPercentage,
    uniqueCount: c.uniqueCount,
    flags: {
      isConstant: c.isConstant,
      isHighCardinality: c.isHighCardinality,
      isPotentialId: c.isPotentialId,
      isMixedType: c.isMixedType,
    },
    exampleValues: c.exampleValues.slice(0, 4),
    numericStats: c.numericStats
      ? {
          mean: c.numericStats.mean,
          median: c.numericStats.median,
          stdDev: c.numericStats.stdDev,
          min: c.numericStats.min,
          max: c.numericStats.max,
          q1: c.numericStats.q1,
          q3: c.numericStats.q3,
          skewness: c.numericStats.skewness,
          outlierCount: c.numericStats.outlierCount,
        }
      : undefined,
    categoricalStats: c.categoricalStats
      ? {
          uniqueCount: c.categoricalStats.uniqueCount,
          imbalanceRatio: c.categoricalStats.imbalanceRatio,
          topValues: c.categoricalStats.topValues.slice(0, 5),
          hasInconsistentCasing: c.categoricalStats.inconsistentCaseGroups.length > 0,
        }
      : undefined,
    datetimeStats: c.datetimeStats ?? undefined,
  }));

  const strongCorrelations: { pair: string; r: number }[] = [];
  for (let i = 0; i < correlationMatrix.columns.length; i++) {
    for (let j = i + 1; j < correlationMatrix.columns.length; j++) {
      const r = correlationMatrix.matrix[i][j];
      if (Math.abs(r) >= 0.35) {
        strongCorrelations.push({
          pair: `${correlationMatrix.columns[i]} <-> ${correlationMatrix.columns[j]}`,
          r,
        });
      }
    }
  }
  strongCorrelations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  // Send at most 5 concise representative rows with truncated string values
  const representativeSample = sampledRows.slice(0, 5).map((row) => {
    const clean: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(row)) {
      if (v === null || v === undefined) {
        clean[k] = null;
      } else if (typeof v === 'number' || typeof v === 'boolean') {
        clean[k] = v;
      } else {
        const s = String(v);
        clean[k] = s.length > 60 ? `${s.slice(0, 57)}...` : s;
      }
    }
    return clean;
  });

  return {
    overview: {
      datasetName: overview.datasetName,
      fileType: overview.fileType,
      totalRows: overview.totalRows,
      totalColumns: overview.totalColumns,
      columnTypeBreakdown: {
        numerical: overview.numericalColumns,
        categorical: overview.categoricalColumns,
        datetime: overview.datetimeColumns,
        boolean: overview.booleanColumns,
        text: overview.textColumns,
        mixed: overview.mixedColumns,
      },
      duplicateRowCount: overview.duplicateRowCount,
      duplicateColumns: overview.duplicateColumns,
      overallMissingPercentage: overview.overallMissingPercentage,
      completenessRate: overview.completenessRate,
    },
    columns: compactColumns,
    qualityIssues: qualityIssues.map((q) => ({
      severity: q.severity,
      category: q.category,
      title: q.title,
      affectedColumns: q.affectedColumns,
      addressBeforeModeling: q.addressBeforeModeling,
    })),
    notableCorrelations: strongCorrelations.slice(0, 12),
    representativeSample,
  };
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    dataset_understanding: {
      type: Type.OBJECT,
      properties: {
        domain_context: { type: Type.STRING },
        entity_granularity: { type: Type.STRING },
        observation_summary: { type: Type.STRING },
        data_readiness_assessment: { type: Type.STRING },
        suitability_notes: { type: Type.STRING },
      },
      required: [
        'domain_context',
        'entity_granularity',
        'observation_summary',
        'data_readiness_assessment',
        'suitability_notes',
      ],
    },
    analytical_objectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          objective_name: { type: Type.STRING },
          business_question: { type: Type.STRING },
          potential_target_variable: { type: Type.STRING, nullable: true },
          relevant_input_variables: { type: Type.ARRAY, items: { type: Type.STRING } },
          analytical_problem_type: { type: Type.STRING },
          why_suitable: { type: Type.STRING },
          required_assumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
          data_limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'id',
          'objective_name',
          'business_question',
          'relevant_input_variables',
          'analytical_problem_type',
          'why_suitable',
          'required_assumptions',
          'data_limitations',
        ],
      },
    },
    target_variables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          column_name: { type: Type.STRING },
          role_assessment: { type: Type.STRING },
          problem_type: { type: Type.STRING },
          rationale: { type: Type.STRING },
          caveats: { type: Type.STRING },
        },
        required: ['column_name', 'role_assessment', 'problem_type', 'rationale', 'caveats'],
      },
    },
    input_variables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          column_name: { type: Type.STRING },
          predictive_relevance: { type: Type.STRING },
          role_type: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['column_name', 'predictive_relevance', 'role_type', 'rationale'],
      },
    },
    algorithm_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective_id: { type: Type.STRING },
          objective_name: { type: Type.STRING },
          algorithms: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                algorithm_name: { type: Type.STRING },
                algorithm_category: { type: Type.STRING },
                ranking: { type: Type.INTEGER },
                suitability_assessment: { type: Type.STRING },
                why_appropriate: { type: Type.STRING },
                supporting_dataset_characteristics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                required_preprocessing: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                important_assumptions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
                limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
                computational_considerations: { type: Type.STRING },
                expected_analytical_outcome: { type: Type.STRING },
              },
              required: [
                'algorithm_name',
                'algorithm_category',
                'ranking',
                'suitability_assessment',
                'why_appropriate',
                'supporting_dataset_characteristics',
                'required_preprocessing',
                'important_assumptions',
                'advantages',
                'limitations',
                'computational_considerations',
                'expected_analytical_outcome',
              ],
            },
          },
        },
        required: ['objective_id', 'objective_name', 'algorithms'],
      },
    },
    best_algorithm_per_objective: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective_id: { type: Type.STRING },
          objective_name: { type: Type.STRING },
          best_algorithm_name: { type: Type.STRING },
          why_ranks_first: { type: Type.STRING },
          why_alternatives_rank_lower: { type: Type.STRING },
          conditions_that_change_ranking: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          required_validation_protocol: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          confidence_caveat: { type: Type.STRING },
        },
        required: [
          'objective_id',
          'objective_name',
          'best_algorithm_name',
          'why_ranks_first',
          'why_alternatives_rank_lower',
          'conditions_that_change_ranking',
          'required_validation_protocol',
          'confidence_caveat',
        ],
      },
    },
    statistical_techniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          technique_name: { type: Type.STRING },
          what_it_does: { type: Type.STRING },
          why_suitable: { type: Type.STRING },
          variables_used: { type: Type.ARRAY, items: { type: Type.STRING } },
          potential_insight: { type: Type.STRING },
          business_usage: { type: Type.STRING },
          assumptions_and_limitations: { type: Type.STRING },
        },
        required: [
          'technique_name',
          'what_it_does',
          'why_suitable',
          'variables_used',
          'potential_insight',
          'business_usage',
          'assumptions_and_limitations',
        ],
      },
    },
    preprocessing_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          step_name: { type: Type.STRING },
          priority: { type: Type.STRING },
          target_columns: { type: Type.ARRAY, items: { type: Type.STRING } },
          technique_details: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['step_name', 'priority', 'target_columns', 'technique_details', 'rationale'],
      },
    },
    business_applications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objective_name: { type: Type.STRING },
          business_problem: { type: Type.STRING },
          potential_insight: { type: Type.STRING },
          business_application: { type: Type.STRING },
          expected_decision_benefits: { type: Type.STRING },
          operational_or_financial_implications: { type: Type.STRING },
          limitations_and_risks: { type: Type.STRING },
          recommended_next_steps: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'objective_name',
          'business_problem',
          'potential_insight',
          'business_application',
          'expected_decision_benefits',
          'operational_or_financial_implications',
          'limitations_and_risks',
          'recommended_next_steps',
        ],
      },
    },
    expected_outcomes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          outcome_title: { type: Type.STRING },
          analytical_basis: { type: Type.STRING },
          business_impact: { type: Type.STRING },
          caveat: { type: Type.STRING },
        },
        required: ['outcome_title', 'analytical_basis', 'business_impact', 'caveat'],
      },
    },
    limitations: {
      type: Type.OBJECT,
      properties: {
        data_constraints: { type: Type.ARRAY, items: { type: Type.STRING } },
        methodological_caveats: { type: Type.ARRAY, items: { type: Type.STRING } },
        non_validated_disclaimer: { type: Type.STRING },
      },
      required: ['data_constraints', 'methodological_caveats', 'non_validated_disclaimer'],
    },
    next_steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          action: { type: Type.STRING },
          owner_role: { type: Type.STRING },
          deliverable: { type: Type.STRING },
        },
        required: ['phase', 'action', 'owner_role', 'deliverable'],
      },
    },
  },
  required: [
    'dataset_understanding',
    'analytical_objectives',
    'target_variables',
    'input_variables',
    'algorithm_recommendations',
    'best_algorithm_per_objective',
    'statistical_techniques',
    'preprocessing_recommendations',
    'business_applications',
    'expected_outcomes',
    'limitations',
    'next_steps',
  ],
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function validateAnalysisShape(data: unknown): asserts data is Omit<GeminiAnalysisResult, 'generated_at' | 'model_used'> {
  if (!data || typeof data !== 'object') {
    throw new Error('AI returned an invalid non-object structure.');
  }
  const obj = data as Record<string, unknown>;
  const requiredKeys = [
    'dataset_understanding',
    'analytical_objectives',
    'algorithm_recommendations',
    'best_algorithm_per_objective',
    'statistical_techniques',
    'preprocessing_recommendations',
    'business_applications',
    'limitations',
    'next_steps',
  ];
  for (const key of requiredKeys) {
    if (!(key in obj) || obj[key] === undefined || obj[key] === null) {
      throw new Error(`AI response missing required section: "${key}".`);
    }
  }
  if (!Array.isArray(obj.analytical_objectives) || obj.analytical_objectives.length === 0) {
    throw new Error('AI response did not produce any analytical objectives.');
  }
}

export async function generateGeminiDatasetAnalysis(
  profile: DatasetProfile,
  options?: {
    customQuestion?: string;
    selectedObjectiveFocus?: string;
  },
): Promise<GeminiAnalysisResult> {
  const ai = getClient();
  const compactProfile = buildCompactProfilePayload(profile);

  const systemInstruction = `You are DataMind AI, an expert Principal Data Scientist, Machine Learning Architect, and Enterprise Analytics Advisor.

Your task is to examine the EXACT dataset profile, computed column statistics, detected data quality issues, correlations, and representative sample rows provided by the user, and produce a comprehensive, deeply tailored analytical and machine learning recommendation report in valid JSON.

STRICT EPISTEMIC & ANALYTICAL RULES:
1. Ground every single observation, column reference, objective, algorithm, and statistical technique strictly in the provided dataset profile. Never invent column names, sample sizes, or statistics that contradict the profile.
2. NEVER fabricate model performance metrics (such as accuracy, R-squared, RMSE, precision, recall, F1, AUC) because no model has been trained or evaluated. Always frame algorithm recommendations as theoretical/methodological suitability assessments that require cross-validation on the actual data.
3. Do NOT force a target variable if the dataset has no obvious supervised target (e.g., pure customer behavior logs, survey matrices, or telemetry without an outcome column). Set potential_target_variable to null and focus on unsupervised clustering, anomaly detection, dimensionality reduction, association rules, or exploratory analysis as appropriate.
4. Do NOT restrict yourself to a fixed checklist of algorithms. Select dynamically across all appropriate families: linear/regularized regression (Ridge, Lasso, ElasticNet, GLMs), tree ensembles (Random Forest, XGBoost, LightGBM, CatBoost), SVMs, k-NN, Naive Bayes, clustering (K-Means, GMM, HDBSCAN, Hierarchical), dimensionality reduction (PCA, UMAP, Factor Analysis), time-series (ARIMA/SARIMAX, Prophet, Exponential Smoothing/ETS, Temporal Fusion/XGBoost with lags), anomaly detection (Isolation Forest, Local Outlier Factor, One-Class SVM), survival analysis, or association rules (FP-Growth/Apriori) — whichever genuinely fits the data size, feature types, skewness, missingness, and objective.
5. For every analytical objective (provide 3 to 4 distinct, high-value objectives tailored to this dataset, prioritizing the user's custom business question if provided), provide 3 to 4 ranked algorithms in algorithm_recommendations AND a matching entry in best_algorithm_per_objective explaining why #1 ranks first, why alternatives rank lower, what empirical conditions could flip the ranking, and what validation protocol is required.
6. Provide 4 to 6 relevant statistical_techniques tailored to the exact columns present.
7. Provide clear, non-hyped business_applications that translate technical paths into realistic decision-making benefits while distinguishing observed profile facts from potential future insights.
8. Keep prose crisp, thorough, and executive-ready.`;

  const userPromptParts = [
    `Analyze the following dataset profile and generate structured machine learning and statistical recommendations.`,
  ];

  if (options?.selectedObjectiveFocus) {
    userPromptParts.push(
      `PRIMARY OBJECTIVE FOCUS REQUESTED BY USER: "${options.selectedObjectiveFocus}". Ensure this objective is thoroughly covered as Objective 1 alongside complementary objectives supported by the data.`,
    );
  }
  if (options?.customQuestion) {
    userPromptParts.push(
      `USER CUSTOM BUSINESS QUESTION: "${options.customQuestion}". Directly address how this dataset can or cannot answer this question, include it as the primary analytical objective if feasible, and explain any data gaps honestly.`,
    );
  }

  userPromptParts.push(`COMPUTED DATASET PROFILE:\n${JSON.stringify(compactProfile, null, 2)}`);

  const contents = userPromptParts.join('\n\n');

  let lastError: unknown;
  const candidateModels = [
    { model: GEMINI_MODEL, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }, maxAttempts: 1 },
    { model: 'gemini-3.5-flash-lite', thinkingConfig: undefined, maxAttempts: 3 },
  ];

  for (const candidate of candidateModels) {
    const maxAttempts = candidate.maxAttempts;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: candidate.model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
            ...(candidate.thinkingConfig ? { thinkingConfig: candidate.thinkingConfig } : {}),
          },
        });

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('Gemini returned an empty response.');
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          const stripped = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
          parsed = JSON.parse(stripped);
        }

        validateAnalysisShape(parsed);

        const normalizedPreproc = (parsed.preprocessing_recommendations ?? []).map((p) => ({
          ...p,
          priority:
            p.priority === 'Critical' || p.priority === 'Recommended' || p.priority === 'Optional'
              ? p.priority
              : ('Recommended' as const),
        }));

        return {
          ...parsed,
          preprocessing_recommendations: normalizedPreproc,
          generated_at: new Date().toISOString(),
          model_used: candidate.model,
          custom_question_used: options?.customQuestion || undefined,
          selected_objective_focus: options?.selectedObjectiveFocus || undefined,
        };
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts && isRetryableError(err)) {
          await sleep(1000 * attempt);
          continue;
        }
        // Only try fallback model on transient capacity/unavailable errors
        if (!isRetryableError(err)) {
          break;
        }
      }
    }
    if (!isRetryableError(lastError)) {
      break;
    }
  }

  const message = lastError instanceof Error ? lastError.message : String(lastError);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    throw new Error(
      'Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    throw new Error(
      'Gemini API rate limit reached (429). Please wait a moment and try again, or check your quota in Settings > Secrets.',
    );
  }
  if (message.includes('503') || message.includes('UNAVAILABLE')) {
    throw new Error(
      'The Gemini AI model is temporarily experiencing high demand (503). Please wait a few seconds and click Re-run AI Advisor.',
    );
  }
  throw new Error(`Gemini AI analysis failed: ${message}`);
}
