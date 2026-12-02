import {
  STATE_TAX_2026,
  type Bracket,
  type IndividualStructure,
  type StateTaxRecord,
} from "./data/state-tax-2026";
import type { FilingStatus } from "../types";
import { currentTaxOverrides } from "./tax-overrides";

/**
 * State income tax model for NIL planning.
 *
 * Individual rates and corporate rates are Tax Foundation's 2026 tables (as of
 * January 1, 2026). These numbers are also used for TY2025 and are not updated
 * for 2025 changes. Credits, phase-outs, payroll taxes, and gross-receipts taxes
 * are not modeled (see the notes on each state).
 */

export const STATE_DATA_AS_OF = "January 1, 2026";
export const STATE_INDIVIDUAL_SOURCE_URL =
  "https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/";
export const STATE_CORPORATE_SOURCE_URL =
  "https://taxfoundation.org/data/all/state/state-corporate-income-tax-rates-brackets/";

export interface StateTaxInfo {
  code: string;
  name: string;
  /** Top individual marginal rate (0 when there is no wage income tax). */
  individualRate: number;
  notes: string;
  hasIncomeTax: boolean;
  structure: IndividualStructure;
  structureLabel: string;
  deductionSingle: number;
  deductionMarried: number;
  localAvgPctOfAgi: number;
  /** Top corporate rate (0 if none). */
  corporateTopRate: number;
  corporateNote?: string;
  entityTaxNote?: string;
  sourceUrl: string;
  asOf: string;
  /** Nonresident athletes pay tax on income sourced to this state (no income tax = no tax). */
  taxesNonresidentIncome: boolean;
}

const STRUCTURE_LABELS: Record<IndividualStructure, string> = {
  none: "No individual income tax",
  flat: "Flat rate",
  graduated: "Graduated brackets",
  capital_gains_only: "Capital gains tax only",
};

/** Active state records: the workbook values when loaded, otherwise the built-in table. */
function activeStateRecords(): readonly StateTaxRecord[] {
  return currentTaxOverrides().states ?? STATE_TAX_2026;
}

let indexedFrom: readonly StateTaxRecord[] | undefined;
let recordsByCode = new Map<string, StateTaxRecord>();

function stateIndex(): Map<string, StateTaxRecord> {
  const records = activeStateRecords();
  if (records !== indexedFrom) {
    indexedFrom = records;
    recordsByCode = new Map(records.map((r) => [r.code, r]));
  }
  return recordsByCode;
}

const UNKNOWN_RECORD: StateTaxRecord = {
  code: "??",
  name: "Unknown state",
  structure: "flat",
  single: [[0, 0.05]],
  deductionSingle: 0,
  deductionMarried: 0,
  corporate: [],
  notes: "Unknown state - using a 5% flat placeholder. Update residency.",
};

function recordFor(code: string): StateTaxRecord {
  return stateIndex().get(code.toUpperCase()) ?? UNKNOWN_RECORD;
}

function toInfo(r: StateTaxRecord): StateTaxInfo {
  const top = r.single.length ? r.single[r.single.length - 1][1] : 0;
  const corpTop = r.corporate.length ? r.corporate[r.corporate.length - 1][1] : 0;
  const hasIncomeTax = r.single.length > 0;
  return {
    code: r.code,
    name: r.name,
    individualRate: top,
    notes: r.notes,
    hasIncomeTax,
    structure: r.structure,
    structureLabel: STRUCTURE_LABELS[r.structure],
    deductionSingle: r.deductionSingle,
    deductionMarried: r.deductionMarried,
    localAvgPctOfAgi: r.localAvgPctOfAgi ?? 0,
    corporateTopRate: corpTop,
    corporateNote: r.corporateNote,
    entityTaxNote: r.entityTaxNote,
    sourceUrl: STATE_INDIVIDUAL_SOURCE_URL,
    asOf: STATE_DATA_AS_OF,
    taxesNonresidentIncome: hasIncomeTax,
  };
}

export function getState(code: string): StateTaxInfo {
  return toInfo(recordFor(code));
}

export function listStates(): StateTaxInfo[] {
  return activeStateRecords().map(toInfo).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

/** Progressive tax on taxable income. Brackets are [threshold, rate] ascending by threshold. */
export function progressiveTax(
  taxableIncome: number,
  brackets: readonly Bracket[],
): number {
  if (taxableIncome <= 0 || brackets.length === 0) return 0;
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const [floor, rate] = brackets[i];
    if (taxableIncome <= floor) break;
    const ceiling = i + 1 < brackets.length ? brackets[i + 1][0] : Infinity;
    tax += (Math.min(taxableIncome, ceiling) - floor) * rate;
  }
  return tax;
}

function scheduleFor(r: StateTaxRecord, filingStatus: FilingStatus) {
  return filingStatus === "mfj" ? (r.married ?? r.single) : r.single;
}

function deductionFor(r: StateTaxRecord, filingStatus: FilingStatus) {
  return filingStatus === "mfj" ? r.deductionMarried : r.deductionSingle;
}

/** Resident individual income tax on household AGI (state deduction applied). Excludes local tax. */
export function stateIncomeTax(
  stateCode: string,
  filingStatus: FilingStatus,
  agi: number,
): number {
  const r = recordFor(stateCode);
  const taxable = Math.max(0, agi - deductionFor(r, filingStatus));
  return progressiveTax(taxable, scheduleFor(r, filingStatus));
}

/** Average local income tax for residents (% of AGI). Zero where no local tax is averaged. */
export function localIncomeTax(stateCode: string, agi: number): number {
  const r = recordFor(stateCode);
  return Math.max(0, agi) * ((r.localAvgPctOfAgi ?? 0) / 100);
}

/**
 * Nonresident tax on income sourced to a state. `share` is that state's portion of the
 * athlete's total NIL income; the standard deduction is prorated by the same share.
 */
export function nonresidentIncomeTax(
  stateCode: string,
  filingStatus: FilingStatus,
  sourcedIncome: number,
  share: number,
): number {
  const r = recordFor(stateCode);
  if (r.single.length === 0 || sourcedIncome <= 0) return 0;
  const taxable = Math.max(
    0,
    sourcedIncome - deductionFor(r, filingStatus) * Math.min(1, Math.max(0, share)),
  );
  return progressiveTax(taxable, scheduleFor(r, filingStatus));
}

/** Entity-level state corporate income tax on the entity's taxable income. */
export function stateCorporateTax(stateCode: string, taxableIncome: number): number {
  const r = recordFor(stateCode);
  return progressiveTax(taxableIncome, r.corporate);
}
