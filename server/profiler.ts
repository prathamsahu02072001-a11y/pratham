import crypto from 'node:crypto';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CategoricalStats,
  ColumnDataType,
  ColumnProfile,
  CorrelationMatrix,
  DatasetOverview,
  DatasetProfile,
  DateTimeStats,
  HistogramBin,
  NumericStats,
  QualityIssue,
} from '../src/types/datamind.ts';

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_PREVIEW_ROWS = 100;
const MAX_SAMPLED_ROWS = 300;

interface ParsedTable {
  headers: string[];
  rows: Record<string, unknown>[];
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetName?: string;
  availableSheets?: string[];
  warnings: string[];
}

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return (
      trimmed === '' ||
      trimmed === 'null' ||
      trimmed === 'na' ||
      trimmed === 'n/a' ||
      trimmed === 'nan' ||
      trimmed === 'none' ||
      trimmed === 'undefined' ||
      trimmed === '-'
    );
  }
  return false;
}

function parseNumericCandidate(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  // Support currency symbols, commas, and trailing percent signs safely
  const cleaned = trimmed.replace(/^[$€£¥₹]\s*/, '').replace(/,/g, '').replace(/%$/, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseBooleanCandidate(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    if (lower === 'true' || lower === 'yes') return true;
    if (lower === 'false' || lower === 'no') return false;
  }
  return null;
}

function parseDateCandidate(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === 'number') {
    // Do not treat arbitrary numbers as dates
    return null;
  }
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length < 6 || trimmed.length > 40) return null;
  // Avoid plain numbers or pure words being parsed as dates
  if (/^\d+$/.test(trimmed)) return null;
  // Must contain a separator typical of dates (-, /, or month name / T)
  const hasDatePattern =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(trimmed) ||
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4}/.test(trimmed) ||
    /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}/.test(trimmed);
  if (!hasDatePattern) return null;

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2150) return null;
  return d;
}

function deduplicateHeaders(rawHeaders: string[]): { headers: string[]; duplicateHeaderWarnings: string[] } {
  const seen = new Map<string, number>();
  const headers: string[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < rawHeaders.length; i++) {
    const base = (rawHeaders[i] ?? '').toString().trim() || `Column_${i + 1}`;
    const count = seen.get(base) ?? 0;
    if (count === 0) {
      seen.set(base, 1);
      headers.push(base);
    } else {
      seen.set(base, count + 1);
      const renamed = `${base}_${count + 1}`;
      headers.push(renamed);
      warnings.push(`Duplicate column header "${base}" was disambiguated to "${renamed}" for profiling.`);
    }
  }
  return { headers, duplicateHeaderWarnings: warnings };
}

export function parseUploadedDataset(
  buffer: Buffer,
  originalFilename: string,
  requestedSheet?: string,
): ParsedTable {
  const lower = originalFilename.toLowerCase();
  const warnings: string[] = [];

  if (buffer.length === 0) {
    throw new Error('The uploaded file is empty (0 bytes). Please upload a valid CSV or Excel file.');
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File size (${(buffer.length / (1024 * 1024)).toFixed(2)} MB) exceeds the 15 MB limit.`,
    );
  }

  if (lower.endsWith('.csv')) {
    let text: string;
    // Detect UTF-16LE BOM (0xFF 0xFE)
    if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
      text = buffer.subarray(2).toString('utf16le');
    } else {
      text = buffer.toString('utf8');
      if (text.charCodeAt(0) === 0xfeff) {
        text = text.slice(1);
      }
    }
    text = text.replace(/\u0000/g, '');
    if (!text.trim()) {
      throw new Error('The CSV file contains no readable data.');
    }

    const parsed = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
    }

    const rawMatrix = parsed.data.filter(
      (row) => Array.isArray(row) && row.some((c) => c !== undefined && String(c).trim() !== ''),
    );
    if (rawMatrix.length < 2) {
      throw new Error('The dataset must contain a header row and at least one data row.');
    }

    const rawHeaders = rawMatrix[0].map((h) => (h ?? '').toString());
    const { headers, duplicateHeaderWarnings } = deduplicateHeaders(rawHeaders);
    warnings.push(...duplicateHeaderWarnings);

    const rows: Record<string, unknown>[] = [];
    for (let r = 1; r < rawMatrix.length; r++) {
      const cells = rawMatrix[r];
      const obj: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        obj[headers[c]] = cells[c] ?? '';
      }
      rows.push(obj);
    }

    if (parsed.errors.length > 0) {
      warnings.push(`${parsed.errors.length} CSV formatting notice(s) encountered; affected rows were normalized.`);
    }

    return {
      headers,
      rows,
      fileType: 'csv',
      warnings,
    };
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const fileType = lower.endsWith('.xlsx') ? 'xlsx' : 'xls';
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse workbook.';
      throw new Error(`Could not read Excel file (${msg}). Ensure the file is not encrypted or corrupted.`);
    }

    const availableSheets = workbook.SheetNames ?? [];
    if (availableSheets.length === 0) {
      throw new Error('The Excel workbook contains no worksheets.');
    }

    const targetSheet =
      requestedSheet && availableSheets.includes(requestedSheet)
        ? requestedSheet
        : availableSheets[0];

    const worksheet = workbook.Sheets[targetSheet];
    if (!worksheet) {
      throw new Error(`Worksheet "${targetSheet}" could not be read.`);
    }

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      raw: true,
      defval: null,
      blankrows: false,
    });

    if (matrix.length < 2) {
      throw new Error(`Worksheet "${targetSheet}" must contain a header row and at least one data row.`);
    }

    // Skip obvious single-cell report title rows if a multi-column header follows shortly
    let headerIdx = 0;
    const nonEmptyCount = (row: unknown[]) =>
      row.filter((cell) => !isMissingValue(cell)).length;

    if (nonEmptyCount(matrix[0] ?? []) <= 1) {
      for (let idx = 1; idx < Math.min(5, matrix.length - 1); idx++) {
        if (nonEmptyCount(matrix[idx] ?? []) >= 2) {
          headerIdx = idx;
          warnings.push(`Skipped ${idx} leading title/banner row(s) in "${targetSheet}" to locate table headers.`);
          break;
        }
      }
    }

    const rawHeaders = (matrix[headerIdx] ?? []).map((h) => (h ?? '').toString());
    const { headers, duplicateHeaderWarnings } = deduplicateHeaders(rawHeaders);
    warnings.push(...duplicateHeaderWarnings);

    const rows: Record<string, unknown>[] = [];
    for (let r = headerIdx + 1; r < matrix.length; r++) {
      const cells = matrix[r] ?? [];
      const allEmpty = headers.every((_, idx) => isMissingValue(cells[idx]));
      if (allEmpty) continue;

      const obj: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        const cell = cells[c];
        if (cell instanceof Date) {
          obj[headers[c]] = Number.isNaN(cell.getTime())
            ? null
            : cell.toISOString().split('T')[0];
        } else {
          obj[headers[c]] = cell ?? null;
        }
      }
      rows.push(obj);
    }

    if (rows.length === 0) {
      throw new Error(`Worksheet "${targetSheet}" has headers but no non-empty data rows.`);
    }

    return {
      headers,
      rows,
      fileType,
      sheetName: targetSheet,
      availableSheets,
      warnings,
    };
  }

  throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function computeHistogram(values: number[], min: number, max: number): HistogramBin[] {
  if (values.length === 0) return [];
  if (min === max) {
    return [{ binStart: min, binEnd: max, count: values.length }];
  }
  const binCount = Math.min(12, Math.max(5, Math.ceil(Math.sqrt(values.length))));
  const width = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, i) => ({
    binStart: Number((min + i * width).toFixed(4)),
    binEnd: Number((min + (i + 1) * width).toFixed(4)),
    count: 0,
  }));

  for (const v of values) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  }
  return bins;
}

function computeNumericStats(values: number[]): NumericStats {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantile(sorted, 0.5);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const min = sorted[0];
  const max = sorted[n - 1];

  const variance =
    n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);

  let skewness: number | null = null;
  if (n >= 3 && stdDev > 0) {
    const m3 = sorted.reduce((acc, v) => acc + ((v - mean) / stdDev) ** 3, 0) / n;
    skewness = Number(m3.toFixed(3));
  }

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outlierCount =
    iqr > 0 ? sorted.filter((v) => v < lowerFence || v > upperFence).length : 0;

  return {
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    stdDev: Number(stdDev.toFixed(4)),
    min: Number(min.toFixed(4)),
    max: Number(max.toFixed(4)),
    q1: Number(q1.toFixed(4)),
    q3: Number(q3.toFixed(4)),
    iqr: Number(iqr.toFixed(4)),
    skewness,
    outlierCount,
    histogram: computeHistogram(sorted, min, max),
  };
}

function computeCategoricalStats(values: string[]): CategoricalStats {
  const counts = new Map<string, number>();
  const caseMap = new Map<string, Set<string>>();

  for (const raw of values) {
    const trimmed = raw.trim();
    counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
    const key = trimmed.toLowerCase().replace(/\s+/g, ' ');
    if (!caseMap.has(key)) caseMap.set(key, new Set());
    caseMap.get(key)!.add(trimmed);
  }

  const total = values.length;
  const sortedEntries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const topValues = sortedEntries.slice(0, 10).map(([value, count]) => ({
    value,
    count,
    percentage: Number(((count / total) * 100).toFixed(2)),
  }));

  const maxCount = sortedEntries[0]?.[1] ?? 1;
  const minCount = sortedEntries[sortedEntries.length - 1]?.[1] ?? 1;
  const imbalanceRatio = minCount > 0 ? Number((maxCount / minCount).toFixed(2)) : maxCount;

  const inconsistentCaseGroups: string[][] = [];
  for (const variants of caseMap.values()) {
    if (variants.size > 1) {
      inconsistentCaseGroups.push([...variants]);
    }
  }

  return {
    uniqueCount: counts.size,
    topValues,
    imbalanceRatio,
    inconsistentCaseGroups: inconsistentCaseGroups.slice(0, 8),
  };
}

function computeDateTimeStats(dates: Date[], invalidCount: number): DateTimeStats {
  const sortedTimes = [...dates].map((d) => d.getTime()).sort((a, b) => a - b);
  const minDate = new Date(sortedTimes[0]).toISOString().split('T')[0];
  const maxDate = new Date(sortedTimes[sortedTimes.length - 1]).toISOString().split('T')[0];
  const spanDays = Number(
    ((sortedTimes[sortedTimes.length - 1] - sortedTimes[0]) / (1000 * 60 * 60 * 24)).toFixed(1),
  );

  const uniqueSorted = [...new Set(sortedTimes)];
  let medianIntervalDays: number | null = null;
  if (uniqueSorted.length >= 3) {
    const diffs: number[] = [];
    for (let i = 1; i < uniqueSorted.length; i++) {
      diffs.push((uniqueSorted[i] - uniqueSorted[i - 1]) / (1000 * 60 * 60 * 24));
    }
    diffs.sort((a, b) => a - b);
    medianIntervalDays = Number(quantile(diffs, 0.5).toFixed(2));
  }

  return {
    validCount: dates.length,
    invalidCount,
    minDate,
    maxDate,
    spanDays,
    medianIntervalDays,
    isTimeSeriesCandidate: uniqueSorted.length >= 6 && spanDays > 0,
  };
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  return Number((num / denom).toFixed(3));
}

function sampleRowsEvenly(rows: Record<string, unknown>[], maxRows: number): Record<string, unknown>[] {
  if (rows.length <= maxRows) return rows;
  const step = rows.length / maxRows;
  const sampled: Record<string, unknown>[] = [];
  for (let i = 0; i < maxRows; i++) {
    sampled.push(rows[Math.floor(i * step)]);
  }
  return sampled;
}

export function profileDataset(
  buffer: Buffer,
  originalFilename: string,
  requestedSheet?: string,
): DatasetProfile {
  const parsed = parseUploadedDataset(buffer, originalFilename, requestedSheet);
  const { headers, rows, fileType, sheetName, availableSheets, warnings } = parsed;
  const totalRows = rows.length;
  const totalColumns = headers.length;

  // Detect duplicate rows
  const seenRows = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const signature = headers.map((h) => (isMissingValue(row[h]) ? '∅' : String(row[h]).trim())).join('\u0001');
    if (seenRows.has(signature)) {
      duplicateRowCount += 1;
    } else {
      seenRows.add(signature);
    }
  }

  // Detect duplicate columns (identical values across all rows)
  const colSignatures = new Map<string, string[]>();
  for (const h of headers) {
    const sig = rows.map((r) => (isMissingValue(r[h]) ? '∅' : String(r[h]).trim())).join('\u0002');
    if (!colSignatures.has(sig)) colSignatures.set(sig, []);
    colSignatures.get(sig)!.push(h);
  }
  const duplicateColumns: string[][] = [];
  for (const group of colSignatures.values()) {
    if (group.length > 1) {
      duplicateColumns.push(group);
    }
  }

  const columns: ColumnProfile[] = [];
  const numericVectorMap = new Map<string, (number | null)[]>();
  let totalMissingCells = 0;

  for (const colName of headers) {
    let missingCount = 0;
    const rawNonNull: unknown[] = [];
    const stringValues: string[] = [];
    const numericValues: number[] = [];
    const booleanValues: boolean[] = [];
    const dateValues: Date[] = [];
    const numericAligned: (number | null)[] = [];

    for (const row of rows) {
      const val = row[colName];
      if (isMissingValue(val)) {
        missingCount += 1;
        numericAligned.push(null);
        continue;
      }
      rawNonNull.push(val);
      const strVal = val instanceof Date ? val.toISOString().split('T')[0] : String(val).trim();
      stringValues.push(strVal);

      const num = parseNumericCandidate(val);
      if (num !== null) {
        numericValues.push(num);
        numericAligned.push(num);
      } else {
        numericAligned.push(null);
      }

      const bool = parseBooleanCandidate(val);
      if (bool !== null) {
        booleanValues.push(bool);
      }

      const dt = parseDateCandidate(val);
      if (dt !== null) {
        dateValues.push(dt);
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = totalRows - missingCount;
    const missingPercentage = totalRows > 0 ? Number(((missingCount / totalRows) * 100).toFixed(2)) : 0;
    const uniqueSet = new Set(stringValues);
    const uniqueCount = uniqueSet.size;
    const exampleValues = [...uniqueSet].slice(0, 5);

    const numRatio = nonNullCount > 0 ? numericValues.length / nonNullCount : 0;
    const boolRatio = nonNullCount > 0 ? booleanValues.length / nonNullCount : 0;
    const dateRatio = nonNullCount > 0 ? dateValues.length / nonNullCount : 0;

    // Also check 0/1 binary columns as numerical vs boolean
    const isBinaryNumeric =
      numRatio === 1 && uniqueCount <= 2 && numericValues.every((n) => n === 0 || n === 1);

    let detectedType: ColumnDataType = 'text';
    let isMixedType = false;
    let mixedBreakdown: Record<string, number> | undefined;

    if (nonNullCount === 0) {
      detectedType = 'text';
    } else if (boolRatio >= 0.9) {
      detectedType = 'boolean';
      if (boolRatio < 1) isMixedType = true;
    } else if (dateRatio >= 0.85) {
      detectedType = 'datetime';
      if (dateRatio < 1) isMixedType = true;
    } else if (numRatio >= 0.9) {
      detectedType = 'numerical';
      if (numRatio < 1) isMixedType = true;
    } else if (numRatio >= 0.25 && numRatio < 0.9) {
      detectedType = 'mixed';
      isMixedType = true;
      mixedBreakdown = {
        numeric: numericValues.length,
        text_or_other: nonNullCount - numericValues.length,
      };
    } else if (dateRatio >= 0.25 && dateRatio < 0.85) {
      detectedType = 'mixed';
      isMixedType = true;
      mixedBreakdown = {
        datetime: dateValues.length,
        other: nonNullCount - dateValues.length,
      };
    } else {
      const avgLength =
        stringValues.reduce((acc, s) => acc + s.length, 0) / Math.max(1, stringValues.length);
      const uniqueRatio = uniqueCount / Math.max(1, nonNullCount);
      if (avgLength > 45 && uniqueRatio > 0.65) {
        detectedType = 'text';
      } else if (uniqueCount <= Math.min(50, Math.max(15, totalRows * 0.35))) {
        detectedType = 'categorical';
      } else if (avgLength <= 28 && uniqueRatio < 0.95) {
        detectedType = 'categorical';
      } else {
        detectedType = 'text';
      }
    }

    const isConstant = nonNullCount > 0 && uniqueCount <= 1;
    const isHighCardinality =
      (detectedType === 'categorical' || detectedType === 'text') &&
      nonNullCount >= 20 &&
      uniqueCount / nonNullCount > 0.7 &&
      uniqueCount > 25;

    const lowerName = colName.toLowerCase();
    const nameLooksLikeId =
      /(^id$|_id$|^id_|uuid|guid|account_no|record_id|transaction_id|order_id|customer_id|emp_id|employee_id)/.test(
        lowerName,
      );
    const isMonotonicId =
      nonNullCount >= 10 &&
      uniqueCount === nonNullCount &&
      (detectedType === 'numerical' || detectedType === 'text' || detectedType === 'categorical') &&
      (nameLooksLikeId || (detectedType === 'numerical' && Number.isInteger(numericValues[0]) && isBinaryNumeric === false && numericValues.every((v, idx) => idx === 0 || v === numericValues[idx - 1] + 1)));

    const isPotentialId =
      (nonNullCount >= 8 && uniqueCount === nonNullCount && nameLooksLikeId) ||
      isMonotonicId;

    const colProfile: ColumnProfile = {
      name: colName,
      detectedType,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      exampleValues,
      isConstant,
      isHighCardinality,
      isPotentialId,
      isMixedType,
      mixedBreakdown,
    };

    if (detectedType === 'numerical' && numericValues.length > 0) {
      colProfile.numericStats = computeNumericStats(numericValues);
      numericVectorMap.set(colName, numericAligned);
    } else if (detectedType === 'categorical' && stringValues.length > 0) {
      colProfile.categoricalStats = computeCategoricalStats(stringValues);
    } else if (detectedType === 'datetime' && dateValues.length > 0) {
      colProfile.datetimeStats = computeDateTimeStats(
        dateValues,
        nonNullCount - dateValues.length,
      );
    } else if (detectedType === 'boolean' && stringValues.length > 0) {
      colProfile.categoricalStats = computeCategoricalStats(stringValues);
    } else if (detectedType === 'mixed' && numericValues.length >= 2) {
      colProfile.numericStats = computeNumericStats(numericValues);
    }

    columns.push(colProfile);
  }

  // Correlation matrix for numerical columns (up to 12 columns for clarity)
  const numericCols = columns
    .filter((c) => c.detectedType === 'numerical' && !c.isConstant && !c.isPotentialId)
    .slice(0, 12)
    .map((c) => c.name);

  const matrix: number[][] = numericCols.map(() => numericCols.map(() => 0));
  for (let i = 0; i < numericCols.length; i++) {
    matrix[i][i] = 1;
    const vecA = numericVectorMap.get(numericCols[i]) ?? [];
    for (let j = i + 1; j < numericCols.length; j++) {
      const vecB = numericVectorMap.get(numericCols[j]) ?? [];
      const xs: number[] = [];
      const ys: number[] = [];
      for (let r = 0; r < totalRows; r++) {
        const a = vecA[r];
        const b = vecB[r];
        if (a !== null && b !== null) {
          xs.push(a);
          ys.push(b);
        }
      }
      const rVal = pearsonCorrelation(xs, ys);
      matrix[i][j] = rVal;
      matrix[j][i] = rVal;
    }
  }

  const correlationMatrix: CorrelationMatrix = {
    columns: numericCols,
    matrix,
  };

  // Quality diagnostics
  const qualityIssues: QualityIssue[] = [];

  // 1. Missing values
  const colsWithMissing = columns.filter((c) => c.missingCount > 0);
  if (colsWithMissing.length > 0) {
    const highMissing = colsWithMissing.filter((c) => c.missingPercentage >= 20);
    if (highMissing.length > 0) {
      qualityIssues.push({
        id: 'missing-high',
        severity: 'high',
        category: 'Missing Values',
        title: `Substantial missing data (>= 20%) in ${highMissing.length} column(s)`,
        affectedColumns: highMissing.map((c) => c.name),
        description: `${highMissing
          .map((c) => `${c.name} (${c.missingPercentage}%)`)
          .join(', ')} have high proportions of missing entries.`,
        whyItMatters:
          'High missingness reduces statistical power, introduces selection bias, and breaks algorithms that do not natively handle null values.',
        recommendedPreprocessing:
          'Evaluate whether missingness is informative (add missingness indicator flags), apply multivariate/model-based imputation, or drop columns exceeding ~60% sparsity if unrecoverable.',
        addressBeforeModeling: true,
        affectedCount: highMissing.reduce((acc, c) => acc + c.missingCount, 0),
      });
    }
    const lowMedMissing = colsWithMissing.filter((c) => c.missingPercentage < 20);
    if (lowMedMissing.length > 0) {
      qualityIssues.push({
        id: 'missing-moderate',
        severity: 'medium',
        category: 'Missing Values',
        title: `Partial missing values (< 20%) in ${lowMedMissing.length} column(s)`,
        affectedColumns: lowMedMissing.map((c) => c.name),
        description: `${lowMedMissing
          .map((c) => `${c.name} (${c.missingCount} rows, ${c.missingPercentage}%)`)
          .join(', ')} contain missing values.`,
        whyItMatters:
          'Most parametric, distance-based, and linear models fail or drop rows silently when nulls remain unaddressed.',
        recommendedPreprocessing:
          'Impute numerical columns with median (skewed) or mean (symmetric), categorical columns with mode or an explicit "Missing" category, and fit imputers inside cross-validation folds.',
        addressBeforeModeling: true,
        affectedCount: lowMedMissing.reduce((acc, c) => acc + c.missingCount, 0),
      });
    }
  }

  // 2. Duplicate rows
  if (duplicateRowCount > 0) {
    qualityIssues.push({
      id: 'duplicate-rows',
      severity: duplicateRowCount / totalRows > 0.05 ? 'high' : 'medium',
      category: 'Duplicate Records',
      title: `${duplicateRowCount} exact duplicate row(s) detected`,
      affectedColumns: ['All columns'],
      description: `${duplicateRowCount} out of ${totalRows} rows (${((duplicateRowCount / totalRows) * 100).toFixed(2)}%) are exact duplicates across all fields.`,
      whyItMatters:
        'Duplicate records inflate training weights, bias summary statistics, and cause train/test data leakage if identical rows appear in both splits.',
      recommendedPreprocessing:
        'Verify with domain owners whether repeated records represent valid repeated events or ingestion duplicates; deduplicate before splitting into train/test sets.',
      addressBeforeModeling: true,
      affectedCount: duplicateRowCount,
    });
  }

  // 3. Duplicate columns
  if (duplicateColumns.length > 0) {
    qualityIssues.push({
      id: 'duplicate-columns',
      severity: 'medium',
      category: 'Redundant Features',
      title: `${duplicateColumns.length} group(s) of identical columns`,
      affectedColumns: duplicateColumns.flat(),
      description: `Identical column value distributions found across: ${duplicateColumns.map((g) => g.join(' = ')).join('; ')}.`,
      whyItMatters:
        'Exact redundant columns introduce perfect multicollinearity in regression models and distort feature importance scores.',
      recommendedPreprocessing:
        'Retain one canonical column per identical group and drop redundant copies prior to modeling.',
      addressBeforeModeling: true,
    });
  }

  // 4. Mixed data types
  const mixedCols = columns.filter((c) => c.isMixedType);
  if (mixedCols.length > 0) {
    qualityIssues.push({
      id: 'mixed-types',
      severity: 'high',
      category: 'Type Inconsistency',
      title: `Mixed or inconsistent data types in ${mixedCols.length} column(s)`,
      affectedColumns: mixedCols.map((c) => c.name),
      description: `${mixedCols.map((c) => c.name).join(', ')} contain heterogeneous values (e.g., numbers mixed with non-numeric strings or unparseable dates).`,
      whyItMatters:
        'Mixed types prevent reliable numeric computation and force pipelines to treat numeric fields as arbitrary text categories.',
      recommendedPreprocessing:
        'Standardize formatting (strip units/symbols, parse malformed entries), coerce to canonical types, and route unparseable values to explicit missing flags.',
      addressBeforeModeling: true,
    });
  }

  // 5. Invalid date values
  const invalidDateCols = columns.filter((c) => c.datetimeStats && c.datetimeStats.invalidCount > 0);
  if (invalidDateCols.length > 0) {
    qualityIssues.push({
      id: 'invalid-dates',
      severity: 'medium',
      category: 'Date Integrity',
      title: `Unparseable date entries in ${invalidDateCols.length} date column(s)`,
      affectedColumns: invalidDateCols.map((c) => c.name),
      description: `${invalidDateCols.map((c) => `${c.name} (${c.datetimeStats!.invalidCount} invalid)`).join(', ')} contain non-standard or invalid date strings.`,
      whyItMatters:
        'Invalid dates break chronological ordering, lag generation, and interval calculations.',
      recommendedPreprocessing:
        'Normalize date formats (ISO-8601) and inspect invalid strings before extracting calendar features or ordering time-series splits.',
      addressBeforeModeling: true,
    });
  }

  // 6. Potential outliers
  const outlierCols = columns.filter((c) => c.numericStats && c.numericStats.outlierCount > 0);
  if (outlierCols.length > 0) {
    const totalOutliers = outlierCols.reduce((a, c) => a + (c.numericStats?.outlierCount ?? 0), 0);
    qualityIssues.push({
      id: 'outliers',
      severity: 'medium',
      category: 'Outliers & Skew',
      title: `IQR outliers detected across ${outlierCols.length} numerical column(s)`,
      affectedColumns: outlierCols.map((c) => c.name),
      description: `${outlierCols.map((c) => `${c.name} (${c.numericStats!.outlierCount})`).join(', ')} contain values beyond 1.5 × IQR.`,
      whyItMatters:
        'Extreme values disproportionately distort linear regression coefficients, k-means centroids, and variance-sensitive scaling.',
      recommendedPreprocessing:
        'Inspect whether outliers represent true high-value phenomena or data errors; consider RobustScaler, log/power transforms, winsorization, or tree-based/anomaly methods.',
      addressBeforeModeling: false,
      affectedCount: totalOutliers,
    });
  }

  // 7. Inconsistent category labels
  const inconsistentCatCols = columns.filter(
    (c) => c.categoricalStats && c.categoricalStats.inconsistentCaseGroups.length > 0,
  );
  if (inconsistentCatCols.length > 0) {
    qualityIssues.push({
      id: 'inconsistent-categories',
      severity: 'medium',
      category: 'Category Consistency',
      title: `Inconsistent casing or spacing in ${inconsistentCatCols.length} categorical column(s)`,
      affectedColumns: inconsistentCatCols.map((c) => c.name),
      description: `Variants such as ${inconsistentCatCols
        .slice(0, 2)
        .map((c) => `${c.name}: [${c.categoricalStats!.inconsistentCaseGroups[0].join(' / ')}]`)
        .join('; ')} were detected.`,
      whyItMatters:
        'Unnormalized labels split identical categories across separate dummy variables, inflating dimensionality and weakening group counts.',
      recommendedPreprocessing:
        'Normalize whitespace and letter casing (e.g., trim and title-case/lowercase canonical mapping) before encoding categorical features.',
      addressBeforeModeling: true,
    });
  }

  // 8. Constant columns
  const constantCols = columns.filter((c) => c.isConstant);
  if (constantCols.length > 0) {
    qualityIssues.push({
      id: 'constant-columns',
      severity: 'low',
      category: 'Zero-Variance Features',
      title: `${constantCols.length} constant column(s) with zero variance`,
      affectedColumns: constantCols.map((c) => c.name),
      description: `${constantCols.map((c) => c.name).join(', ')} contain only a single unique non-null value across all rows.`,
      whyItMatters:
        'Zero-variance columns provide zero discriminative signal and cause division-by-zero errors during standardization.',
      recommendedPreprocessing:
        'Exclude constant columns from model feature sets.',
      addressBeforeModeling: true,
    });
  }

  // 9. High-cardinality columns & Potential IDs
  const idCols = columns.filter((c) => c.isPotentialId);
  if (idCols.length > 0) {
    qualityIssues.push({
      id: 'identifier-columns',
      severity: 'medium',
      category: 'Identifiers & Leakage Risk',
      title: `${idCols.length} potential identifier column(s) detected`,
      affectedColumns: idCols.map((c) => c.name),
      description: `${idCols.map((c) => c.name).join(', ')} appear to be unique record identifiers.`,
      whyItMatters:
        'Feeding unique IDs into predictive models causes severe overfitting and spurious memorization.',
      recommendedPreprocessing:
        'Retain identifier columns for record traceability and joins, but exclude them from model training features.',
      addressBeforeModeling: true,
    });
  }

  const highCardCols = columns.filter((c) => c.isHighCardinality && !c.isPotentialId);
  if (highCardCols.length > 0) {
    qualityIssues.push({
      id: 'high-cardinality',
      severity: 'low',
      category: 'High Cardinality',
      title: `High-cardinality text/categorical values in ${highCardCols.length} column(s)`,
      affectedColumns: highCardCols.map((c) => c.name),
      description: `${highCardCols.map((c) => `${c.name} (${c.uniqueCount} unique)`).join(', ')} have very high unique-value ratios.`,
      whyItMatters:
        'Standard one-hot encoding on high-cardinality columns explodes feature dimensionality and increases overfitting.',
      recommendedPreprocessing:
        'Use target encoding (out-of-fold), frequency encoding, rare-category grouping, or NLP/embedding extraction if free-text.',
      addressBeforeModeling: true,
    });
  }

  // 10. Strong collinearity alert
  const highCorrPairs: string[] = [];
  for (let i = 0; i < numericCols.length; i++) {
    for (let j = i + 1; j < numericCols.length; j++) {
      const r = matrix[i][j];
      if (Math.abs(r) >= 0.92) {
        highCorrPairs.push(`${numericCols[i]} & ${numericCols[j]} (r=${r})`);
      }
    }
  }
  if (highCorrPairs.length > 0) {
    qualityIssues.push({
      id: 'collinearity',
      severity: 'low',
      category: 'Multicollinearity / Potential Leakage',
      title: `Very high linear correlation detected (${highCorrPairs.length} pair(s))`,
      affectedColumns: numericCols,
      description: `Strongly correlated pairs: ${highCorrPairs.slice(0, 4).join('; ')}.`,
      whyItMatters:
        'Near-collinear predictors destabilize linear coefficient estimates and may indicate derived or leakage columns.',
      recommendedPreprocessing:
        'Check whether one variable is derived from the target or another feature (VIF inspection / feature selection).',
      addressBeforeModeling: false,
    });
  }

  const totalCells = totalRows * totalColumns;
  const overallMissingPercentage =
    totalCells > 0 ? Number(((totalMissingCells / totalCells) * 100).toFixed(2)) : 0;
  const completenessRate = Number((100 - overallMissingPercentage).toFixed(2));

  const overview: DatasetOverview = {
    datasetName: originalFilename,
    fileSizeBytes: buffer.length,
    fileType,
    sheetName,
    availableSheets,
    totalRows,
    totalColumns,
    numericalColumns: columns.filter((c) => c.detectedType === 'numerical').length,
    categoricalColumns: columns.filter((c) => c.detectedType === 'categorical').length,
    datetimeColumns: columns.filter((c) => c.detectedType === 'datetime').length,
    booleanColumns: columns.filter((c) => c.detectedType === 'boolean').length,
    textColumns: columns.filter((c) => c.detectedType === 'text').length,
    mixedColumns: columns.filter((c) => c.detectedType === 'mixed').length,
    duplicateRowCount,
    duplicateColumns,
    totalMissingCells,
    overallMissingPercentage,
    completenessRate,
    uploadedAt: new Date().toISOString(),
  };

  return {
    id: crypto.randomUUID(),
    overview,
    columns,
    qualityIssues,
    correlationMatrix,
    previewRows: rows.slice(0, MAX_PREVIEW_ROWS),
    sampledRows: sampleRowsEvenly(rows, MAX_SAMPLED_ROWS),
    warnings,
  };
}
