export type FilingStatus = "single" | "mfj" | "hoh" | "mfs";

export type EntityType = "sole_prop" | "llc_disregarded" | "s_corp" | "c_corp";

export type ViewMode = "advisor" | "athlete";

export type DepreciationMethod = "section179" | "bonus" | "macrs" | "none";

export interface IncomeLine {
  id: string;
  label: string;
  amount: number;
  isNonCash?: boolean;
}

export interface ExpenseLine {
  id: string;
  label: string;
  amount: number;
}

export interface AssetLine {
  id: string;
  label: string;
  cost: number;
  /** MACRS recovery period in years (e.g. 5, 7, 15, 39) */
  recoveryYears: number;
  placedInServiceYear: number;
}

export interface AthleteProfile {
  name: string;
  sport: string;
  age: number;
  school: string;
  homeState: string;
  schoolState: string;
  /** State used for individual income tax */
  taxResidencyState: string;
  filingStatus: FilingStatus;
  spouseWages: number;
  otherWages: number;
  taxYear: number;
  incomes: IncomeLine[];
  expenses: ExpenseLine[];
  assets: AssetLine[];
  depreciationMethod: DepreciationMethod;
  /** Fraction of after-corp-tax earnings taken as dividends/distributions (0-1) */
  distributionRate: number;
  /** Reasonable salary as % of gross NIL income when incorporating */
  salaryPercentOfGross: number;
  /** Optional override salary % by entity */
  salaryPercentByEntity?: Partial<Record<"s_corp" | "c_corp", number>>;
  /** Short- and long-term goals used to rank entities. Defaults: 1-year, balanced. */
  goals?: GoalProfile;
  /** NIL-specific tax rules (SSTB treatment, out-of-state appearances). */
  nilRules?: NilRules;
  notes?: string;
  scenarioId?: string;
  scenarioVariant?: string;
}

export type GoalPriority = "cash_now" | "long_term" | "balanced";

export interface GoalProfile {
  /** Cash the athlete needs to keep in year 1, after all taxes */
  shortTermCashNeed: number;
  /** Planning horizon in years (1-5). Later years reuse the same deal flow. */
  horizonYears: number;
  /** cash_now = year-1 cash; long_term = cumulative over horizon; balanced = blend */
  priority: GoalPriority;
}

/**
 * How the athlete earned the away-state dollars. Used for sourcing tips and to
 * decide whether nonresident income tax is modeled.
 */
export type NilIncomeActivity =
  | "appearance"
  | "social_ads"
  | "licensing"
  | "merchandise";

export interface OutOfStateAppearance {
  id: string;
  /** Two-letter state code where the appearance or deal income is sourced */
  state: string;
  /** Gross NIL income sourced to that state */
  amount: number;
  /** Defaults to appearance when omitted (older saved plans). */
  activity?: NilIncomeActivity;
}

/** Destination-state merchandise sales for educational sales-tax nexus flags. */
export interface MerchStateSales {
  id: string;
  state: string;
  /** Gross merch sales shipped/sold into that state */
  sales: number;
  /** Number of separate transactions into that state */
  transactions: number;
}

export interface NilRules {
  /** Athletics is a listed SSTB under §199A, so QBI phases out at higher income. */
  athleteSstb: boolean;
  outOfStateAppearances: OutOfStateAppearance[];
  /** Optional merch sales by customer state (sales-tax nexus checklist, not income tax). */
  merchSalesByState?: MerchStateSales[];
}

export interface ProjectionYear {
  year: number;
  afterTaxCash: Record<EntityType, number>;
  retainedEarnings: Record<EntityType, number>;
  usesProxyTables: boolean;
}

export interface GoalFit {
  cashNeed: number;
  yearOneCoverage: Record<EntityType, number>;
  entitiesMeetingNeed: EntityType[];
}

export interface EntityResult {
  entity: EntityType;
  label: string;
  grossIncome: number;
  businessDeductions: number;
  depreciation: number;
  netBusinessIncome: number;
  reasonableSalary: number;
  employerPayrollTax: number;
  employeePayrollTax: number;
  selfEmploymentTax: number;
  deductibleHalfSETax: number;
  passThroughIncome: number;
  corporateTaxableIncome: number;
  corporateTax: number;
  /** State corporate income tax included in corporateTax (resident state only) */
  stateCorporateTax: number;
  dividends: number;
  /** Profit kept in the business after entity-level tax (not cash to the athlete) */
  retainedEarnings: number;
  qbiDeduction: number;
  adjustedGrossIncome: number;
  taxableIncome: number;
  federalIncomeTax: number;
  additionalMedicareTax: number;
  niit: number;
  stateIncomeTax: number;
  totalTax: number;
  afterTaxCash: number;
  effectiveRate: number;
  forms: string[];
  highlights: string[];
}

export interface ComparisonResult {
  profile: AthleteProfile;
  results: EntityResult[];
  recommended: EntityType;
  recommendationReasons: string[];
  planningTips: string[];
  warnings: string[];
  goals: GoalProfile;
  nilRules: NilRules;
  projection: ProjectionYear[];
  cumulativeAfterTaxCash: Record<EntityType, number>;
  /** Cumulative cash plus retained earnings over the horizon */
  cumulativeWealth: Record<EntityType, number>;
  goalFit: GoalFit;
}

export interface ScenarioPreset {
  id: string;
  athleteName: string;
  sport: string;
  tagline: string;
  variants: {
    id: string;
    label: string;
    description: string;
    profile: AthleteProfile;
  }[];
}
