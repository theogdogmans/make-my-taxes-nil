/**
 * Constants that do not change by tax year in this model.
 * Year-specific values (brackets, standard deduction, §179, §199A, wage base,
 * capital gains thresholds) live in tax-years.ts.
 * Educational model: not tax advice.
 */

export const SE_SOCIAL_SECURITY_RATE = 0.124;
export const SE_MEDICARE_RATE = 0.029;
export const SE_COMBINED_RATE = 0.153;
export const SE_TAXABLE_PERCENT = 0.9235;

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

export const NIIT_RATE = 0.038;
export const NIIT_THRESHOLD: Record<string, number> = {
  single: 200000,
  mfs: 125000,
  mfj: 250000,
  hoh: 200000,
};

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
