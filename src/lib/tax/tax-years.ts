import type { FilingStatus } from "../types";
import { currentTaxOverrides } from "./tax-overrides";

/**
 * Year-specific federal parameters.
 * Sources:
 *  - TY2025: IRS inflation adjustments and OBBBA (P.L. 119-21) amendments.
 *  - TY2026: Rev. Proc. 2025-32 (IRS, Oct 2025).
 * Brackets are [upper bound of taxable income, marginal rate].
 * Educational model: confirm current figures before relying on them.
 */

export type SupportedTaxYear = 2025 | 2026;

export interface TaxYearParams {
  year: SupportedTaxYear;
  brackets: Record<FilingStatus, [number, number][]>;
  standardDeduction: Record<FilingStatus, number>;
  /** Qualified dividend / LTCG brackets: [taxable income ceiling, rate] */
  qualifiedDividendBrackets: Record<FilingStatus, [number, number][]>;
  /** §199A threshold where SSTB phase-out begins */
  qbiThreshold: Record<FilingStatus, number>;
  /** §199A phase-in range width above the threshold */
  qbiPhaseInRange: Record<FilingStatus, number>;
  socialSecurityWageBase: number;
  section179Limit: number;
  section179Phaseout: number;
  /** Special depreciation allowance for property acquired after Jan 19, 2025 */
  bonusDepreciationRate: number;
}

const TY2025: TaxYearParams = {
  year: 2025,
  brackets: {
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
  },
  standardDeduction: { single: 15750, mfs: 15750, mfj: 31500, hoh: 23625 },
  qualifiedDividendBrackets: {
    single: [
      [48350, 0],
      [533400, 0.15],
      [Infinity, 0.2],
    ],
    mfs: [
      [48350, 0],
      [300000, 0.15],
      [Infinity, 0.2],
    ],
    mfj: [
      [96700, 0],
      [600050, 0.15],
      [Infinity, 0.2],
    ],
    hoh: [
      [64750, 0],
      [566700, 0.15],
      [Infinity, 0.2],
    ],
  },
  qbiThreshold: { single: 197300, mfs: 197300, mfj: 394600, hoh: 197300 },
  qbiPhaseInRange: { single: 50000, mfs: 50000, mfj: 100000, hoh: 50000 },
  socialSecurityWageBase: 176100,
  // OBBBA: §179 limit $2.5M, phase-out starts at $4.0M of property placed in service
  section179Limit: 2500000,
  section179Phaseout: 4000000,
  bonusDepreciationRate: 1,
};

const TY2026: TaxYearParams = {
  year: 2026,
  brackets: {
    single: [
      [12400, 0.1],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [640600, 0.35],
      [Infinity, 0.37],
    ],
    mfs: [
      [12400, 0.1],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [384350, 0.35],
      [Infinity, 0.37],
    ],
    mfj: [
      [24800, 0.1],
      [100800, 0.12],
      [211400, 0.22],
      [403550, 0.24],
      [512450, 0.32],
      [768700, 0.35],
      [Infinity, 0.37],
    ],
    hoh: [
      [17700, 0.1],
      [67450, 0.12],
      [105700, 0.22],
      [201750, 0.24],
      [256200, 0.32],
      [640600, 0.35],
      [Infinity, 0.37],
    ],
  },
  standardDeduction: { single: 16100, mfs: 16100, mfj: 32200, hoh: 24150 },
  qualifiedDividendBrackets: {
    single: [
      [49450, 0],
      [545500, 0.15],
      [Infinity, 0.2],
    ],
    mfs: [
      [49450, 0],
      [306850, 0.15],
      [Infinity, 0.2],
    ],
    mfj: [
      [98900, 0],
      [613700, 0.15],
      [Infinity, 0.2],
    ],
    hoh: [
      [66200, 0],
      [579600, 0.15],
      [Infinity, 0.2],
    ],
  },
  qbiThreshold: { single: 201750, mfs: 201775, mfj: 403500, hoh: 201750 },
  qbiPhaseInRange: { single: 75000, mfs: 75000, mfj: 150000, hoh: 75000 },
  socialSecurityWageBase: 184500,
  section179Limit: 2560000,
  section179Phaseout: 4090000,
  bonusDepreciationRate: 1,
};

/** Built-in tables. NIL-Tax-Logic.xlsx overrides these on the desktop app. */
export const BUILT_IN_TAX_YEARS: Record<SupportedTaxYear, TaxYearParams> = {
  2025: TY2025,
  2026: TY2026,
};

export const SUPPORTED_TAX_YEARS: SupportedTaxYear[] = [2025, 2026];

/**
 * Returns parameters for a tax year. Years outside the table are clamped to the
 * nearest supported year and flagged so the UI can warn the user.
 */
export function getTaxYearParams(taxYear: number): {
  params: TaxYearParams;
  isProxy: boolean;
  note?: string;
} {
  const tables = currentTaxOverrides().years ?? BUILT_IN_TAX_YEARS;
  if (taxYear in tables) {
    return { params: tables[taxYear as SupportedTaxYear], isProxy: false };
  }
  const clamped: SupportedTaxYear = taxYear > 2026 ? 2026 : 2025;
  return {
    params: tables[clamped],
    isProxy: true,
    note: `No tax tables for ${taxYear}; using ${clamped} figures as a proxy.`,
  };
}
