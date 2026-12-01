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
  notes?: string;
  scenarioId?: string;
  scenarioVariant?: string;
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
  dividends: number;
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
