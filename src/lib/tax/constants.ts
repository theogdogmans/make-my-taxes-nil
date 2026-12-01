/** Tax Year 2025 constants (IRS published / inflation-adjusted). Educational model. */

export const TAX_YEAR = 2025;

export const STANDARD_DEDUCTION: Record<string, number> = {
  single: 15750,
  mfs: 15750,
  mfj: 31500,
  hoh: 23625,
};

/** Ordinary income brackets: [upTo, rate] */
export const FEDERAL_BRACKETS: Record<string, [number, number][]> = {
  single: [
    [11925, 0.1],
    [48475, 0.12],
    [103350, 0.22],
    [197300, 0.24],
    [250525, 0.32],
    [626350, 0.35],
    [Infinity, 0.37],
  ],
  mfs: [
    [11925, 0.1],
    [48475, 0.12],
    [103350, 0.22],
    [197300, 0.24],
    [250525, 0.32],
    [375800, 0.35],
    [Infinity, 0.37],
  ],
  mfj: [
    [23850, 0.1],
    [96950, 0.12],
    [206700, 0.22],
    [394600, 0.24],
    [501050, 0.32],
    [751600, 0.35],
    [Infinity, 0.37],
  ],
  hoh: [
    [17000, 0.1],
    [64850, 0.12],
    [103350, 0.22],
    [197300, 0.24],
    [250500, 0.32],
    [626350, 0.35],
    [Infinity, 0.37],
  ],
};

export const SE_SOCIAL_SECURITY_RATE = 0.124;
export const SE_MEDICARE_RATE = 0.029;
export const SE_COMBINED_RATE = 0.153;
export const SE_TAXABLE_PERCENT = 0.9235;
export const SS_WAGE_BASE_2025 = 176100;

export const FICA_EMPLOYEE_RATE = 0.0765;
export const FICA_EMPLOYER_RATE = 0.0765;
export const ADDITIONAL_MEDICARE_RATE = 0.009;

export const ADDITIONAL_MEDICARE_THRESHOLD: Record<string, number> = {
  single: 200000,
  mfs: 125000,
  mfj: 250000,
  hoh: 200000,
};

export const CORP_TAX_RATE = 0.21;

/** Qualified dividend / LTCG brackets (taxable income thresholds) */
export const QD_BRACKETS: Record<string, [number, number][]> = {
  single: [
    [48350, 0],
    [533400, 0.15],
    [Infinity, 0.2],
  ],
  mfj: [
    [96700, 0],
    [600050, 0.15],
    [Infinity, 0.2],
  ],
  mfs: [
    [48350, 0],
    [300000, 0.15],
    [Infinity, 0.2],
  ],
  hoh: [
    [64750, 0],
    [566700, 0.15],
    [Infinity, 0.2],
  ],
};

export const NIIT_RATE = 0.038;
export const NIIT_THRESHOLD: Record<string, number> = {
  single: 200000,
  mfs: 125000,
  mfj: 250000,
  hoh: 200000,
};

export const QBI_THRESHOLD: Record<string, number> = {
  single: 197300,
  mfs: 197300,
  mfj: 394600,
  hoh: 197300,
};

export const SECTION_179_LIMIT_2025 = 1250000;
export const SECTION_179_PHASEOUT_2025 = 3130000;
export const BONUS_DEPRECIATION_RATE_2025 = 0.4; // 40% for property placed in service in 2025

/** Approximate half-year MACRS rates (year index 0 = year 1) for common personal property */
export const MACRS_HALF_YEAR: Record<number, number[]> = {
  5: [0.2, 0.32, 0.192, 0.1152, 0.1152, 0.0576],
  7: [0.1429, 0.2449, 0.1749, 0.1249, 0.0893, 0.0892, 0.0893, 0.0446],
  15: [
    0.05, 0.095, 0.0855, 0.077, 0.0693, 0.0623, 0.059, 0.059, 0.0591, 0.059,
    0.0591, 0.059, 0.0591, 0.059, 0.0591, 0.0295,
  ],
  39: Array.from({ length: 40 }, (_, i) =>
    i === 0 ? 0.01391 : i === 39 ? 0.01391 : 0.02564,
  ),
};

export const ENTITY_LABELS: Record<string, string> = {
  sole_prop: "Sole Proprietorship",
  llc_disregarded: "Single-Member LLC",
  s_corp: "S Corporation",
  c_corp: "C Corporation",
};
