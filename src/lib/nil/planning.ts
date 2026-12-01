import { blankProfile } from "@/lib/scenarios";
import { DEFAULT_NIL_RULES, runComparison } from "@/lib/tax/engine";
import { listStates, type StateTaxInfo } from "@/lib/tax/state";
import type {
  AthleteProfile,
  ComparisonResult,
  EntityResult,
  EntityType,
  FilingStatus,
  MerchStateSales,
  OutOfStateAppearance,
} from "@/lib/types";
import { D1_SCHOOLS, type D1School } from "./d1-schools";
import { getStateNilLaw, type StateNilLaw } from "./state-nil-laws";

/** The planner's tax tables are for this year. */
export const PLANNING_TAX_YEAR = 2026;

/** Every state plus DC, sorted by name. Alaska has no NCAA Division I schools. */
export const PLANNING_STATES: readonly StateTaxInfo[] = listStates();

export function schoolsInState(code: string): readonly D1School[] {
  return D1_SCHOOLS.filter((s) => s.state === code);
}

export function nilLawFor(code: string): StateNilLaw | undefined {
  return getStateNilLaw(code);
}

export interface SampleDealInput {
  nilIncome: number;
  filingStatus: FilingStatus;
  /** State used as both residency and school state for the sample. */
  state: string;
  appearances?: OutOfStateAppearance[];
  merchSalesByState?: MerchStateSales[];
}

/**
 * A sample deal for comparing states. Same income, same filing status, and no other
 * wages or expenses, so only the state changes between results.
 */
export function sampleProfile(input: SampleDealInput): AthleteProfile {
  const base = blankProfile();
  return {
    ...base,
    name: "Sample deal",
    sport: "",
    homeState: input.state,
    schoolState: input.state,
    taxResidencyState: input.state,
    filingStatus: input.filingStatus,
    taxYear: PLANNING_TAX_YEAR,
    incomes: [{ id: "nil1", label: "Sample NIL deal", amount: Math.max(0, input.nilIncome) }],
    expenses: [],
    assets: [],
    depreciationMethod: "none",
    distributionRate: 1,
    salaryPercentOfGross: 0.4,
    nilRules: {
      ...DEFAULT_NIL_RULES,
      outOfStateAppearances: input.appearances ?? [],
      merchSalesByState: input.merchSalesByState ?? [],
    },
    notes: "",
  };
}

export interface StateRanking {
  code: string;
  name: string;
  comparison: ComparisonResult;
  /** Structure with the highest year-1 after-tax cash. */
  bestEntity: EntityType;
  bestLabel: string;
  bestCash: number;
  bestResult: EntityResult;
  /** Planner's recommendation, which can differ when goals are weighted. */
  plannerRecommended: EntityType;
  stateInfo: StateTaxInfo;
  nilLaw: StateNilLaw | undefined;
}

/** Runs the sample deal through one state and returns the best structure. */
export function rankState(input: SampleDealInput): StateRanking {
  const comparison = runComparison(sampleProfile(input));
  const bestResult = comparison.results.reduce((best, r) =>
    r.afterTaxCash > best.afterTaxCash ? r : best,
  );
  const stateInfo = PLANNING_STATES.find((s) => s.code === input.state)!;
  return {
    code: input.state,
    name: stateInfo.name,
    comparison,
    bestEntity: bestResult.entity,
    bestLabel: bestResult.label,
    bestCash: bestResult.afterTaxCash,
    bestResult,
    plannerRecommended: comparison.recommended,
    stateInfo,
    nilLaw: nilLawFor(input.state),
  };
}

/** Human-readable label for a state's NIL law status, used in tables. */
export function nilStatusShort(law: StateNilLaw | undefined): string {
  if (!law) return "Not listed";
  switch (law.status) {
    case "in_force":
      return "NIL law in force";
    case "agent_only":
      return "Agent and records law only";
    case "no_law":
      return "No state NIL law";
    case "expired":
      return "Law expired";
    case "disputed":
      return "Disputed";
  }
}
