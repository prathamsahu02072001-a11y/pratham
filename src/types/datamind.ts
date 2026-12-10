export type ColumnDataType =
  | 'numerical'
  | 'categorical'
  | 'datetime'
  | 'boolean'
  | 'text'
  | 'mixed';

export interface HistogramBin {
  binStart: number;
  binEnd: number;
  count: number;
}

export interface NumericStats {
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
  skewness: number | null;
  outlierCount: number;
  histogram: HistogramBin[];
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface CategoricalStats {
  uniqueCount: number;
  topValues: CategoryFrequency[];
  imbalanceRatio: number;
  inconsistentCaseGroups: string[][];
}

export interface DateTimeStats {
  validCount: number;
  invalidCount: number;
  minDate: string;
  maxDate: string;
  spanDays: number;
  medianIntervalDays: number | null;
  isTimeSeriesCandidate: boolean;
}

export interface ColumnProfile {
  name: string;
  detectedType: ColumnDataType;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  exampleValues: string[];
  isConstant: boolean;
  isHighCardinality: boolean;
  isPotentialId: boolean;
  isMixedType: boolean;
  mixedBreakdown?: Record<string, number>;
  numericStats?: NumericStats;
  categoricalStats?: CategoricalStats;
  datetimeStats?: DateTimeStats;
}

export type IssueSeverity = 'high' | 'medium' | 'low';

export interface QualityIssue {
  id: string;
  severity: IssueSeverity;
  category: string;
  title: string;
  affectedColumns: string[];
  description: string;
  whyItMatters: string;
  recommendedPreprocessing: string;
  addressBeforeModeling: boolean;
  affectedCount?: number;
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: number[][];
}

export interface DatasetOverview {
  datasetName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetName?: string;
  availableSheets?: string[];
  totalRows: number;
  totalColumns: number;
  numericalColumns: number;
  categoricalColumns: number;
  datetimeColumns: number;
  booleanColumns: number;
  textColumns: number;
  mixedColumns: number;
  duplicateRowCount: number;
  duplicateColumns: string[][];
  totalMissingCells: number;
  overallMissingPercentage: number;
  completenessRate: number;
  uploadedAt: string;
}

export interface DatasetProfile {
  id: string;
  overview: DatasetOverview;
  columns: ColumnProfile[];
  qualityIssues: QualityIssue[];
  correlationMatrix: CorrelationMatrix;
  previewRows: Record<string, unknown>[];
  sampledRows: Record<string, unknown>[];
  warnings: string[];
}

export interface AnalyticalObjective {
  id: string;
  objective_name: string;
  business_question: string;
  potential_target_variable: string | null;
  relevant_input_variables: string[];
  analytical_problem_type: string;
  why_suitable: string;
  required_assumptions: string[];
  data_limitations: string[];
}

export interface TargetVariableAssessment {
  column_name: string;
  role_assessment: string;
  problem_type: string;
  rationale: string;
  caveats: string;
}

export interface InputVariableAssessment {
  column_name: string;
  predictive_relevance: string;
  role_type: string;
  rationale: string;
}

export interface AlgorithmRecommendation {
  algorithm_name: string;
  algorithm_category: string;
  ranking: number;
  suitability_assessment: string;
  why_appropriate: string;
  supporting_dataset_characteristics: string[];
  required_preprocessing: string[];
  important_assumptions: string[];
  advantages: string[];
  limitations: string[];
  computational_considerations: string;
  expected_analytical_outcome: string;
}

export interface ObjectiveAlgorithmSet {
  objective_id: string;
  objective_name: string;
  algorithms: AlgorithmRecommendation[];
}

export interface BestAlgorithmSelection {
  objective_id: string;
  objective_name: string;
  best_algorithm_name: string;
  why_ranks_first: string;
  why_alternatives_rank_lower: string;
  conditions_that_change_ranking: string[];
  required_validation_protocol: string[];
  confidence_caveat: string;
}

export interface StatisticalTechniqueRecommendation {
  technique_name: string;
  what_it_does: string;
  why_suitable: string;
  variables_used: string[];
  potential_insight: string;
  business_usage: string;
  assumptions_and_limitations: string;
}

export interface PreprocessingRecommendation {
  step_name: string;
  priority: 'Critical' | 'Recommended' | 'Optional';
  target_columns: string[];
  technique_details: string;
  rationale: string;
}

export interface BusinessApplicationItem {
  objective_name: string;
  business_problem: string;
  potential_insight: string;
  business_application: string;
  expected_decision_benefits: string;
  operational_or_financial_implications: string;
  limitations_and_risks: string;
  recommended_next_steps: string[];
}

export interface ExpectedOutcomeItem {
  outcome_title: string;
  analytical_basis: string;
  business_impact: string;
  caveat: string;
}

export interface NextStepItem {
  phase: string;
  action: string;
  owner_role: string;
  deliverable: string;
}

export interface GeminiAnalysisResult {
  generated_at: string;
  model_used: string;
  custom_question_used?: string;
  selected_objective_focus?: string;
  dataset_understanding: {
    domain_context: string;
    entity_granularity: string;
    observation_summary: string;
    data_readiness_assessment: string;
    suitability_notes: string;
  };
  analytical_objectives: AnalyticalObjective[];
  target_variables: TargetVariableAssessment[];
  input_variables: InputVariableAssessment[];
  algorithm_recommendations: ObjectiveAlgorithmSet[];
  best_algorithm_per_objective: BestAlgorithmSelection[];
  statistical_techniques: StatisticalTechniqueRecommendation[];
  preprocessing_recommendations: PreprocessingRecommendation[];
  business_applications: BusinessApplicationItem[];
  expected_outcomes: ExpectedOutcomeItem[];
  limitations: {
    data_constraints: string[];
    methodological_caveats: string[];
    non_validated_disclaimer: string;
  };
  next_steps: NextStepItem[];
}

export interface AnalysisHistoryEntry {
  id: string;
  datasetName: string;
  fileType: 'csv' | 'xlsx' | 'xls';
  totalRows: number;
  totalColumns: number;
  completenessRate: number;
  qualityIssuesCount: number;
  objectivesCount: number;
  bestAlgorithmSummary: string;
  analyzedAt: string;
  profile: DatasetProfile;
  aiResult: GeminiAnalysisResult | null;
}

export interface SampleDatasetMeta {
  id: string;
  name: string;
  filename: string;
  domain: string;
  description: string;
  rowsHint: number;
  columnsHint: number;
}

export type NavigationSection =
  | 'overview'
  | 'upload'
  | 'explorer'
  | 'profiling'
  | 'quality'
  | 'advisor'
  | 'algorithms'
  | 'statistics'
  | 'insights'
  | 'reports'
  | 'settings';
