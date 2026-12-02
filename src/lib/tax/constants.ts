/**
 * Constants that do not change by tax year in this model.
 * Year-specific values (brackets, standard deduction, §179, §199A, wage base,
 * capital gains thresholds) live in tax-years.ts.
 * These are the built-in values. NIL-Tax-Logic.xlsx can replace them on the desktop app.
 * Educational model: not tax advice.
 */
import { currentTaxOverrides } from "./tax-overrides";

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

/** Every rate and threshold the calculation engine reads from this file. */
export interface TaxConstants {
  seSocialSecurityRate: number;
  seMedicareRate: number;
  seCombinedRate: number;
  seTaxablePercent: number;
  ficaEmployeeRate: number;
  ficaEmployerRate: number;
  additionalMedicareRate: number;
  additionalMedicareThreshold: Record<string, number>;
  corpTaxRate: number;
  niitRate: number;
  niitThreshold: Record<string, number>;
  /** §199A deduction percent (20%). */
  qbiRate: number;
  /** MACRS recovery-period tables keyed by class life (5, 7, 15, 39). */
  macrs: Record<number, number[]>;
}

export const BUILT_IN_TAX_CONSTANTS: TaxConstants = {
  seSocialSecurityRate: SE_SOCIAL_SECURITY_RATE,
  seMedicareRate: SE_MEDICARE_RATE,
  seCombinedRate: SE_COMBINED_RATE,
  seTaxablePercent: SE_TAXABLE_PERCENT,
  ficaEmployeeRate: FICA_EMPLOYEE_RATE,
  ficaEmployerRate: FICA_EMPLOYER_RATE,
  additionalMedicareRate: ADDITIONAL_MEDICARE_RATE,
  additionalMedicareThreshold: ADDITIONAL_MEDICARE_THRESHOLD,
  corpTaxRate: CORP_TAX_RATE,
  niitRate: NIIT_RATE,
  niitThreshold: NIIT_THRESHOLD,
  qbiRate: 0.2,
  macrs: MACRS_HALF_YEAR,
};

/** Active constants: the workbook values when loaded, otherwise the built-in values. */
export function getTaxConstants(): TaxConstants {
  return currentTaxOverrides().constants ?? BUILT_IN_TAX_CONSTANTS;
}
