import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DatasetProfile, GeminiAnalysisResult } from '../types/datamind';

function safeSlug(name: string): string {
  return name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_').toLowerCase();
}

export function exportProfilingCsv(profile: DatasetProfile): void {
  const headers = [
    'Column Name',
    'Detected Type',
    'Non-Null Count',
    'Missing Count',
    'Missing %',
    'Unique Count',
    'Mean',
    'Median',
    'Std Dev',
    'Min',
    'Max',
    'Q1',
    'Q3',
    'Outliers',
    'Flags',
  ];

  const rows = profile.columns.map((c) => {
    const flags: string[] = [];
    if (c.isConstant) flags.push('Constant');
    if (c.isPotentialId) flags.push('Potential ID');
    if (c.isHighCardinality) flags.push('High Cardinality');
    if (c.isMixedType) flags.push('Mixed Type');
    return [
      c.name,
      c.detectedType,
      c.nonNullCount,
      c.missingCount,
      `${c.missingPercentage}%`,
      c.uniqueCount,
      c.numericStats ? c.numericStats.mean : '',
      c.numericStats ? c.numericStats.median : '',
      c.numericStats ? c.numericStats.stdDev : '',
      c.numericStats ? c.numericStats.min : '',
      c.numericStats ? c.numericStats.max : '',
      c.numericStats ? c.numericStats.q1 : '',
      c.numericStats ? c.numericStats.q3 : '',
      c.numericStats ? c.numericStats.outlierCount : '',
      flags.join('; '),
    ];
  });

  downloadCsv(`${safeSlug(profile.overview.datasetName)}_profiling.csv`, [headers, ...rows]);
}

export function exportAlgorithmsCsv(
  profile: DatasetProfile,
  aiResult: GeminiAnalysisResult,
): void {
  const headers = [
    'Objective',
    'Rank',
    'Algorithm',
    'Category',
    'Suitability',
    'Why Appropriate',
    'Required Preprocessing',
    'Key Assumptions',
    'Limitations',
    'Expected Outcome',
  ];

  const rows: (string | number)[][] = [];
  for (const group of aiResult.algorithm_recommendations) {
    for (const alg of group.algorithms) {
      rows.push([
        group.objective_name,
        alg.ranking,
        alg.algorithm_name,
        alg.algorithm_category,
        alg.suitability_assessment,
        alg.why_appropriate,
        alg.required_preprocessing.join('; '),
        alg.important_assumptions.join('; '),
        alg.limitations.join('; '),
        alg.expected_analytical_outcome,
      ]);
    }
  }

  downloadCsv(`${safeSlug(profile.overview.datasetName)}_algorithm_recommendations.csv`, [
    headers,
    ...rows,
  ]);
}

export function exportQualityCsv(profile: DatasetProfile): void {
  const headers = [
    'Severity',
    'Category',
    'Issue',
    'Affected Columns',
    'Address Before Modeling',
    'Why It Matters',
    'Recommended Preprocessing',
  ];
  const rows = profile.qualityIssues.map((q) => [
    q.severity.toUpperCase(),
    q.category,
    q.title,
    q.affectedColumns.join('; '),
    q.addressBeforeModeling ? 'Yes' : 'Review Recommended',
    q.whyItMatters,
    q.recommendedPreprocessing,
  ]);
  downloadCsv(`${safeSlug(profile.overview.datasetName)}_data_quality.csv`, [headers, ...rows]);
}

function downloadCsv(filename: string, matrix: (string | number | boolean)[][]): void {
  const csv = matrix
    .map((row) =>
      row
        .map((cell) => {
          const str = String(cell ?? '');
          if (/[",\n\r]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(','),
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFullPdfReport(
  profile: DatasetProfile,
  aiResult: GeminiAnalysisResult | null,
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const maxTextW = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    const pageH = doc.internal.pageSize.getHeight();
    if (y + needed > pageH - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (text: string, boldPrefix?: string) => {
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const full = boldPrefix ? `${boldPrefix}: ${text}` : text;
    const lines = doc.splitTextToSize(full, maxTextW) as string[];
    ensureSpace(lines.length * 13 + 6);
    doc.setFont('helvetica', 'normal');
    doc.text(lines, margin, y);
    y += lines.length * 13 + 6;
  };

  // Cover / Title Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(248, 250, 252);
  doc.text('DataMind AI — Analytical & ML Advisory Report', margin, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Dataset: ${profile.overview.datasetName}  |  Generated: ${new Date().toLocaleString()}`,
    margin,
    66,
  );
  doc.text(
    `Rows: ${profile.overview.totalRows.toLocaleString()}  |  Columns: ${profile.overview.totalColumns}  |  Completeness: ${profile.overview.completenessRate}%`,
    margin,
    84,
  );

  y = 132;

  // 1. Executive Summary
  addSectionTitle('1. Executive Summary');
  if (aiResult) {
    addParagraph(aiResult.dataset_understanding.domain_context, 'Domain Context');
    addParagraph(aiResult.dataset_understanding.observation_summary, 'Summary');
    addParagraph(aiResult.dataset_understanding.data_readiness_assessment, 'Readiness Assessment');
  } else {
    addParagraph(
      `Automated profiling completed for "${profile.overview.datasetName}" (${profile.overview.totalRows} rows, ${profile.overview.totalColumns} columns, ${profile.overview.completenessRate}% completeness). Run the AI Analytics Advisor to populate dynamic ML objectives and algorithm rankings.`,
    );
  }

  // 2. Dataset Overview & 3. Characteristics
  addSectionTitle('2. Dataset Overview & 3. Dataset Characteristics');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Dataset Name', profile.overview.datasetName, 'File Format', profile.overview.fileType.toUpperCase()],
      ['Total Rows', String(profile.overview.totalRows), 'Total Columns', String(profile.overview.totalColumns)],
      ['Numerical Columns', String(profile.overview.numericalColumns), 'Categorical Columns', String(profile.overview.categoricalColumns)],
      ['Date/Time Columns', String(profile.overview.datetimeColumns), 'Boolean / Text / Mixed', `${profile.overview.booleanColumns} / ${profile.overview.textColumns} / ${profile.overview.mixedColumns}`],
      ['Duplicate Rows', String(profile.overview.duplicateRowCount), 'Missing Cells', `${profile.overview.totalMissingCells} (${profile.overview.overallMissingPercentage}%)`],
    ],
    styles: { fontSize: 8.5, cellPadding: 4 },
    headStyles: { fillColor: [30, 41, 59] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 4. Data Profiling Results
  addSectionTitle('4. Data Profiling Results');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Column', 'Type', 'Missing', 'Unique', 'Summary Stats']],
    body: profile.columns.map((c) => [
      c.name,
      c.detectedType,
      `${c.missingCount} (${c.missingPercentage}%)`,
      String(c.uniqueCount),
      c.numericStats
        ? `mean=${c.numericStats.mean}, med=${c.numericStats.median}, sd=${c.numericStats.stdDev}, range=[${c.numericStats.min}, ${c.numericStats.max}]`
        : c.datetimeStats
          ? `${c.datetimeStats.minDate} to ${c.datetimeStats.maxDate}`
          : c.categoricalStats?.topValues[0]
            ? `top="${c.categoricalStats.topValues[0].value}" (${c.categoricalStats.topValues[0].percentage}%)`
            : c.exampleValues.slice(0, 2).join(', '),
    ]),
    styles: { fontSize: 7.5, cellPadding: 3.5 },
    headStyles: { fillColor: [30, 41, 59] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 5. Data Quality Assessment
  addSectionTitle('5. Data Quality Assessment');
  if (profile.qualityIssues.length === 0) {
    addParagraph('No structural data quality issues detected in automated inspection.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Severity', 'Category', 'Finding', 'Affected Columns', 'Action Before Modeling']],
      body: profile.qualityIssues.map((q) => [
        q.severity.toUpperCase(),
        q.category,
        q.title,
        q.affectedColumns.join(', '),
        q.recommendedPreprocessing,
      ]),
      styles: { fontSize: 7.5, cellPadding: 3.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  if (aiResult) {
    // 6. Preprocessing Recommendations
    addSectionTitle('6. Preprocessing Recommendations');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Step', 'Target Columns', 'Technique & Rationale']],
      body: aiResult.preprocessing_recommendations.map((p) => [
        p.priority,
        p.step_name,
        p.target_columns.join(', '),
        `${p.technique_details} — ${p.rationale}`,
      ]),
      styles: { fontSize: 7.5, cellPadding: 3.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

    // 7. Identified Analytical Objectives
    addSectionTitle('7. Identified Analytical Objectives');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Objective', 'Problem Type', 'Target', 'Business Question']],
      body: aiResult.analytical_objectives.map((o) => [
        o.objective_name,
        o.analytical_problem_type,
        o.potential_target_variable ?? 'Unsupervised / None',
        o.business_question,
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

    // 8. Potential Target and Input Variables
    addSectionTitle('8. Potential Target & Input Variables');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Variable', 'Role', 'Assessment / Problem Type', 'Rationale']],
      body: [
        ...aiResult.target_variables.map((t) => [
          t.column_name,
          'Potential Target',
          `${t.role_assessment} (${t.problem_type})`,
          t.rationale,
        ]),
        ...aiResult.input_variables.slice(0, 12).map((inp) => [
          inp.column_name,
          `Input (${inp.role_type})`,
          inp.predictive_relevance,
          inp.rationale,
        ]),
      ],
      styles: { fontSize: 7.5, cellPadding: 3.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

    // 9. Ranked Algorithm Recommendations
    addSectionTitle('9. Ranked Machine Learning Algorithm Recommendations');
    for (const group of aiResult.algorithm_recommendations) {
      addParagraph(group.objective_name, 'Objective');
      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Rank', 'Algorithm', 'Category', 'Suitability', 'Justification & Outcome']],
        body: group.algorithms.map((a) => [
          `#${a.ranking}`,
          a.algorithm_name,
          a.algorithm_category,
          a.suitability_assessment,
          `${a.why_appropriate} Expected: ${a.expected_analytical_outcome}`,
        ]),
        styles: { fontSize: 7.5, cellPadding: 3.5 },
        headStyles: { fillColor: [30, 41, 59] },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 14;
    }

    // 10. Best-Suited Algorithm for Each Objective
    addSectionTitle('10. Best-Suited Algorithm Selection & Validation Protocol');
    for (const best of aiResult.best_algorithm_per_objective) {
      addParagraph(`${best.best_algorithm_name} — ${best.why_ranks_first}`, best.objective_name);
      addParagraph(best.why_alternatives_rank_lower, 'Why Alternatives Rank Lower');
      addParagraph(best.required_validation_protocol.join(' | '), 'Required Validation');
    }

    // 11. Statistical and Analytical Techniques
    addSectionTitle('11. Statistical & Analytical Techniques');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Technique', 'Variables', 'Insight & Business Usage']],
      body: aiResult.statistical_techniques.map((s) => [
        s.technique_name,
        s.variables_used.join(', '),
        `${s.potential_insight} Business use: ${s.business_usage}`,
      ]),
      styles: { fontSize: 7.5, cellPadding: 3.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

    // 12. Business Applications & 13. Expected Outcomes
    addSectionTitle('12. Business Applications & 13. Expected Outcomes');
    for (const app of aiResult.business_applications) {
      addParagraph(app.business_application, `${app.objective_name} Application`);
      addParagraph(app.expected_decision_benefits, 'Expected Decision Benefits');
    }
    for (const out of aiResult.expected_outcomes) {
      addParagraph(`${out.business_impact} (Caveat: ${out.caveat})`, out.outcome_title);
    }

    // 14. Limitations and Assumptions
    addSectionTitle('14. Limitations, Assumptions & Epistemic Disclaimer');
    addParagraph(aiResult.limitations.non_validated_disclaimer, 'Important Notice');
    for (const dc of aiResult.limitations.data_constraints) {
      addParagraph(`• ${dc}`);
    }
    for (const mc of aiResult.limitations.methodological_caveats) {
      addParagraph(`• ${mc}`);
    }

    // 15. Recommended Next Steps
    addSectionTitle('15. Recommended Next Steps');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Phase', 'Recommended Action', 'Owner', 'Deliverable']],
      body: aiResult.next_steps.map((n) => [n.phase, n.action, n.owner_role, n.deliverable]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  }

  doc.save(`${safeSlug(profile.overview.datasetName)}_datamind_report.pdf`);
}
