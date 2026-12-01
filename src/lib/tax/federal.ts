import {
  ADDITIONAL_MEDICARE_RATE,
  ADDITIONAL_MEDICARE_THRESHOLD,
  FEDERAL_BRACKETS,
  NIIT_RATE,
  NIIT_THRESHOLD,
  QD_BRACKETS,
  QBI_THRESHOLD,
  SE_COMBINED_RATE,
  SE_MEDICARE_RATE,
  SE_SOCIAL_SECURITY_RATE,
  SE_TAXABLE_PERCENT,
  SS_WAGE_BASE_2025,
  STANDARD_DEDUCTION,
} from "./constants";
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
): number {
  return progressiveTax(taxableIncome, FEDERAL_BRACKETS[filingStatus]);
}

export function qualifiedDividendTax(
  dividends: number,
  taxableIncomeIncludingDividends: number,
  filingStatus: FilingStatus,
): number {
  if (dividends <= 0) return 0;
  const ordinaryPortion = Math.max(
    0,
    taxableIncomeIncludingDividends - dividends,
  );
  const brackets = QD_BRACKETS[filingStatus];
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
  otherWagesSubjectToSS = 0,
): { total: number; ss: number; medicare: number } {
  if (netSEIncome <= 0) return { total: 0, ss: 0, medicare: 0 };
  const seBase = netSEIncome * SE_TAXABLE_PERCENT;
  const ssRoom = Math.max(0, SS_WAGE_BASE_2025 - otherWagesSubjectToSS);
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

export function standardDeduction(filingStatus: FilingStatus): number {
  return STANDARD_DEDUCTION[filingStatus];
}

/**
 * QBI §199A - simplified model:
 * - Full 20% below threshold
 * - Linear phase-out over $50k ($100k MFJ) for SSTB / wage-limit simplification
 * - NIL influencer / appearance income treated as SSTB-like above threshold
 */
export function qbiDeduction(opts: {
  qbi: number;
  taxableIncomeBeforeQbi: number;
  filingStatus: FilingStatus;
  isSstb?: boolean;
}): number {
  const { qbi, taxableIncomeBeforeQbi, filingStatus, isSstb = true } = opts;
  if (qbi <= 0 || taxableIncomeBeforeQbi <= 0) return 0;

  const tentative = Math.min(qbi * 0.2, taxableIncomeBeforeQbi * 0.2);
  const threshold = QBI_THRESHOLD[filingStatus];
  const phaseRange = filingStatus === "mfj" ? 100000 : 50000;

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
