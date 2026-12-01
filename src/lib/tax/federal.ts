import {
  ADDITIONAL_MEDICARE_RATE,
  ADDITIONAL_MEDICARE_THRESHOLD,
  NIIT_RATE,
  NIIT_THRESHOLD,
  SE_COMBINED_RATE,
  SE_MEDICARE_RATE,
  SE_SOCIAL_SECURITY_RATE,
  SE_TAXABLE_PERCENT,
} from "./constants";
import type { TaxYearParams } from "./tax-years";
import type { FilingStatus } from "../types";

export function progressiveTax(
  taxableIncome: number,
  brackets: [number, number][],
): number {
  if (taxableIncome <= 0) return 0;
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    const slice = Math.min(taxableIncome, cap) - prev;
    if (slice > 0) tax += slice * rate;
    if (taxableIncome <= cap) break;
    prev = cap;
  }
  return tax;
}

export function federalOrdinaryTax(
  taxableIncome: number,
  filingStatus: FilingStatus,
  tp: TaxYearParams,
): number {
  return progressiveTax(taxableIncome, tp.brackets[filingStatus]);
}

export function qualifiedDividendTax(
  dividends: number,
  taxableIncomeIncludingDividends: number,
  filingStatus: FilingStatus,
  tp: TaxYearParams,
): number {
  if (dividends <= 0) return 0;
  const ordinaryPortion = Math.max(
    0,
    taxableIncomeIncludingDividends - dividends,
  );
  const brackets = tp.qualifiedDividendBrackets[filingStatus];
  let remaining = dividends;
  let taxedAt = ordinaryPortion;
  let tax = 0;

  for (const [cap, rate] of brackets) {
    if (remaining <= 0) break;
    const room = Math.max(0, cap - taxedAt);
    const take = Math.min(remaining, room);
    tax += take * rate;
    remaining -= take;
    taxedAt += take;
  }
  return tax;
}

export function selfEmploymentTax(
  netSEIncome: number,
  otherWagesSubjectToSS: number,
  tp: TaxYearParams,
): { total: number; ss: number; medicare: number } {
  if (netSEIncome <= 0) return { total: 0, ss: 0, medicare: 0 };
  const seBase = netSEIncome * SE_TAXABLE_PERCENT;
  const ssRoom = Math.max(0, tp.socialSecurityWageBase - otherWagesSubjectToSS);
  const ss = Math.min(seBase, ssRoom) * SE_SOCIAL_SECURITY_RATE;
  const medicare = seBase * SE_MEDICARE_RATE;
  return { total: ss + medicare, ss, medicare };
}

/** Approximate using combined 15.3% when wage interaction is irrelevant */
export function simpleSETax(netSEIncome: number): number {
  if (netSEIncome <= 0) return 0;
  return netSEIncome * SE_TAXABLE_PERCENT * SE_COMBINED_RATE;
}

export function additionalMedicareTax(
  wagesAndSE: number,
  filingStatus: FilingStatus,
): number {
  const threshold = ADDITIONAL_MEDICARE_THRESHOLD[filingStatus];
  return Math.max(0, wagesAndSE - threshold) * ADDITIONAL_MEDICARE_RATE;
}

export function niitTax(
  netInvestmentIncome: number,
  magi: number,
  filingStatus: FilingStatus,
): number {
  const threshold = NIIT_THRESHOLD[filingStatus];
  const base = Math.min(
    Math.max(0, netInvestmentIncome),
    Math.max(0, magi - threshold),
  );
  return base * NIIT_RATE;
}

export function standardDeduction(
  filingStatus: FilingStatus,
  tp: TaxYearParams,
): number {
  return tp.standardDeduction[filingStatus];
}

/**
 * QBI §199A - simplified model:
 * - Full 20% below the threshold.
 * - SSTB (athletics is a listed SSTB field): deduction phases out linearly
 *   across the phase-in range above the threshold, then goes to zero.
 * - Non-SSTB: 50% haircut in the phase-out range (wage/UBIA limits omitted).
 */
export function qbiDeduction(opts: {
  qbi: number;
  taxableIncomeBeforeQbi: number;
  filingStatus: FilingStatus;
  tp: TaxYearParams;
  isSstb?: boolean;
}): number {
  const {
    qbi,
    taxableIncomeBeforeQbi,
    filingStatus,
    tp,
    isSstb = true,
  } = opts;
  if (qbi <= 0 || taxableIncomeBeforeQbi <= 0) return 0;

  const tentative = Math.min(qbi * 0.2, taxableIncomeBeforeQbi * 0.2);
  const threshold = tp.qbiThreshold[filingStatus];
  const phaseRange = tp.qbiPhaseInRange[filingStatus];

  if (taxableIncomeBeforeQbi <= threshold) {
    return tentative;
  }

  if (!isSstb) {
    // Wage/UBIA limits omitted - conservative haircut in phase-out range
    const excess = taxableIncomeBeforeQbi - threshold;
    if (excess >= phaseRange) return tentative * 0.5;
    const pct = 1 - excess / phaseRange;
    return tentative * (0.5 + 0.5 * pct);
  }

  // SSTB: fully phased out above threshold + range
  const excess = taxableIncomeBeforeQbi - threshold;
  if (excess >= phaseRange) return 0;
  return tentative * (1 - excess / phaseRange);
}
