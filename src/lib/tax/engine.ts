import {
  CORP_TAX_RATE,
  ENTITY_LABELS,
  FICA_EMPLOYEE_RATE,
  FICA_EMPLOYER_RATE,
} from "./constants";
import { computeDepreciation } from "./depreciation";
import {
  additionalMedicareTax,
  federalOrdinaryTax,
  niitTax,
  qbiDeduction,
  qualifiedDividendTax,
  selfEmploymentTax,
  standardDeduction,
} from "./federal";
import { estimateStateIncomeTax, getState } from "./state";
import { getTaxYearParams } from "./tax-years";
import type {
  AthleteProfile,
  ComparisonResult,
  EntityResult,
  EntityType,
  GoalProfile,
  NilRules,
  ProjectionYear,
} from "../types";

export const DEFAULT_GOALS: GoalProfile = {
  shortTermCashNeed: 0,
  horizonYears: 1,
  priority: "balanced",
};

export const DEFAULT_NIL_RULES: NilRules = {
  athleteSstb: true,
  outOfStateAppearances: [],
};

const MAX_HORIZON_YEARS = 5;

const ENTITIES: EntityType[] = [
  "sole_prop",
  "llc_disregarded",
  "s_corp",
  "c_corp",
];

function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

function salaryPercent(
  profile: AthleteProfile,
  entity: "s_corp" | "c_corp",
): number {
  return (
    profile.salaryPercentByEntity?.[entity] ?? profile.salaryPercentOfGross
  );
}

function resolveGoals(profile: AthleteProfile): GoalProfile {
  const g = profile.goals ?? DEFAULT_GOALS;
  return {
    shortTermCashNeed: Math.max(0, g.shortTermCashNeed),
    horizonYears: Math.min(
      MAX_HORIZON_YEARS,
      Math.max(1, Math.round(g.horizonYears)),
    ),
    priority: g.priority,
  };
}

function resolveNilRules(profile: AthleteProfile): NilRules {
  return { ...DEFAULT_NIL_RULES, ...profile.nilRules };
}

/**
 * Nonresident state tax on NIL income earned at appearances in other states.
 * Apportioned by each state's share of gross NIL income, applied to net business
 * income. The resident state's credit for taxes paid elsewhere is not modeled.
 */
function nonResidentStateTax(profile: AthleteProfile, netIncome: number): number {
  const rules = resolveNilRules(profile);
  const gross = sum(profile.incomes.map((i) => i.amount));
  if (gross <= 0 || netIncome <= 0) return 0;
  return sum(
    rules.outOfStateAppearances
      .filter((a) => a.state && a.state !== profile.taxResidencyState)
      .map((a) =>
        estimateStateIncomeTax(
          a.state,
          netIncome * Math.min(1, Math.max(0, a.amount) / gross),
        ),
      ),
  );
}

function baseBusiness(profile: AthleteProfile) {
  const grossIncome = sum(profile.incomes.map((i) => i.amount));
  const cashExpenses = sum(profile.expenses.map((e) => e.amount));
  const dep = computeDepreciation(
    profile.assets,
    profile.depreciationMethod,
    profile.taxYear,
    grossIncome - cashExpenses,
  );
  const depreciation = dep.total;
  const businessDeductions = cashExpenses + depreciation;
  const netBusinessIncome = grossIncome - businessDeductions;
  return {
    grossIncome,
    cashExpenses,
    depreciation,
    depreciationWarnings: dep.warnings,
    businessDeductions,
    netBusinessIncome,
  };
}

function calcPassThrough(
  profile: AthleteProfile,
  entity: "sole_prop" | "llc_disregarded",
): EntityResult {
  const { params: tp } = getTaxYearParams(profile.taxYear);
  const rules = resolveNilRules(profile);
  const base = baseBusiness(profile);
  const otherWages = profile.otherWages + profile.spouseWages;
  const se = selfEmploymentTax(
    Math.max(0, base.netBusinessIncome),
    otherWages,
    tp,
  );
  const halfSE = se.total / 2;

  const agiBefore = Math.max(0, base.netBusinessIncome - halfSE + otherWages);
  const std = standardDeduction(profile.filingStatus, tp);
  const taxableBeforeQbi = Math.max(0, agiBefore - std);
  const qbi = qbiDeduction({
    qbi: Math.max(0, base.netBusinessIncome - halfSE),
    taxableIncomeBeforeQbi: taxableBeforeQbi,
    filingStatus: profile.filingStatus,
    tp,
    isSstb: rules.athleteSstb,
  });
  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi);
  const federalIncomeTax = federalOrdinaryTax(
    taxableIncome,
    profile.filingStatus,
    tp,
  );
  const addMed = additionalMedicareTax(
    otherWages + Math.max(0, base.netBusinessIncome) * 0.9235,
    profile.filingStatus,
  );
  const residentStateTax = estimateStateIncomeTax(
    profile.taxResidencyState,
    taxableIncome,
  );
  const nonResState = nonResidentStateTax(
    profile,
    Math.max(0, base.netBusinessIncome),
  );
  const stateIncomeTax = residentStateTax + nonResState;

  // Share of federal/state/Medicare tax attributable to NIL profit (vs. other wages)
  const nilShareOfAgi =
    agiBefore > 0
      ? Math.max(0, base.netBusinessIncome - halfSE) / agiBefore
      : 1;
  const incomeTaxOnNil =
    (federalIncomeTax + stateIncomeTax + addMed) * nilShareOfAgi + se.total;
  const afterTaxCash =
    base.netBusinessIncome * profile.distributionRate - incomeTaxOnNil;

  const forms =
    entity === "sole_prop"
      ? ["Form 1040", "Schedule C", "Schedule SE", "State return (if any)"]
      : [
          "Form 1040",
          "Schedule C (disregarded LLC)",
          "Schedule SE",
          "State return / LLC filings",
        ];

  return {
    entity,
    label: ENTITY_LABELS[entity],
    grossIncome: base.grossIncome,
    businessDeductions: base.businessDeductions,
    depreciation: base.depreciation,
    netBusinessIncome: base.netBusinessIncome,
    reasonableSalary: 0,
    employerPayrollTax: 0,
    employeePayrollTax: 0,
    selfEmploymentTax: se.total,
    deductibleHalfSETax: halfSE,
    passThroughIncome: base.netBusinessIncome,
    corporateTaxableIncome: 0,
    corporateTax: 0,
    dividends: 0,
    retainedEarnings: Math.max(0, base.netBusinessIncome) * (1 - profile.distributionRate),
    qbiDeduction: qbi,
    adjustedGrossIncome: agiBefore,
    taxableIncome,
    federalIncomeTax,
    additionalMedicareTax: addMed,
    niit: 0,
    stateIncomeTax,
    totalTax: incomeTaxOnNil,
    afterTaxCash,
    effectiveRate:
      base.netBusinessIncome > 0 ? incomeTaxOnNil / base.netBusinessIncome : 0,
    forms,
    highlights: [
      "All net profit subject to self-employment tax (Social Security + Medicare).",
      rules.athleteSstb
        ? "QBI deduction subject to taxable-income limits; athletics is an SSTB, so it phases out at higher income."
        : "QBI deduction subject to taxable-income limits (SSTB treatment turned off in NIL rules).",
      entity === "llc_disregarded"
        ? "LLC adds liability shield; taxed like a sole prop by default."
        : "Simplest setup - no separate corporate return.",
    ],
  };
}

function calcSCorp(profile: AthleteProfile): EntityResult {
  const { params: tp } = getTaxYearParams(profile.taxYear);
  const rules = resolveNilRules(profile);
  const base = baseBusiness(profile);
  const pct = salaryPercent(profile, "s_corp");
  const salary = Math.min(
    Math.max(0, base.grossIncome * pct),
    Math.max(0, base.netBusinessIncome),
  );
  const employerPayrollTax = salary * FICA_EMPLOYER_RATE;
  const employeePayrollTax = salary * FICA_EMPLOYEE_RATE;
  const passThrough = base.netBusinessIncome - salary - employerPayrollTax;

  const agiCorrect = Math.max(
    0,
    salary +
      Math.max(passThrough, 0) +
      profile.otherWages +
      profile.spouseWages,
  );
  const std = standardDeduction(profile.filingStatus, tp);
  const taxableBeforeQbi = Math.max(0, agiCorrect - std);
  const qbi = qbiDeduction({
    qbi: Math.max(0, passThrough),
    taxableIncomeBeforeQbi: taxableBeforeQbi,
    filingStatus: profile.filingStatus,
    tp,
    isSstb: rules.athleteSstb,
  });
  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi);
  const federalIncomeTax = federalOrdinaryTax(
    taxableIncome,
    profile.filingStatus,
    tp,
  );
  const addMed = additionalMedicareTax(
    salary + profile.otherWages + profile.spouseWages,
    profile.filingStatus,
  );
  const residentStateTax = estimateStateIncomeTax(
    profile.taxResidencyState,
    taxableIncome,
  );
  const nonResState = nonResidentStateTax(profile, Math.max(0, passThrough));
  const stateIncomeTax = residentStateTax + nonResState;

  const distributions = Math.max(0, passThrough) * profile.distributionRate;
  const nilOrdinary = salary + Math.max(passThrough, 0);
  const nilShare = agiCorrect > 0 ? nilOrdinary / agiCorrect : 1;
  const nilPersonalTax =
    (federalIncomeTax + stateIncomeTax + addMed) * nilShare +
    employeePayrollTax;
  const afterTaxCash =
    salary -
    employeePayrollTax +
    distributions -
    (federalIncomeTax + stateIncomeTax + addMed) * nilShare;

  const totalTaxOnNil = nilPersonalTax + employerPayrollTax;

  return {
    entity: "s_corp",
    label: ENTITY_LABELS.s_corp,
    grossIncome: base.grossIncome,
    businessDeductions: base.businessDeductions + salary + employerPayrollTax,
    depreciation: base.depreciation,
    netBusinessIncome: base.netBusinessIncome,
    reasonableSalary: salary,
    employerPayrollTax,
    employeePayrollTax,
    selfEmploymentTax: 0,
    deductibleHalfSETax: 0,
    passThroughIncome: passThrough,
    corporateTaxableIncome: 0,
    corporateTax: 0,
    dividends: distributions,
    retainedEarnings: Math.max(0, passThrough) * (1 - profile.distributionRate),
    qbiDeduction: qbi,
    adjustedGrossIncome: agiCorrect,
    taxableIncome,
    federalIncomeTax,
    additionalMedicareTax: addMed,
    niit: 0,
    stateIncomeTax,
    totalTax: totalTaxOnNil,
    afterTaxCash: afterTaxCash - nonResState,
    effectiveRate:
      base.netBusinessIncome > 0 ? totalTaxOnNil / base.netBusinessIncome : 0,
    forms: [
      "Form 1120-S",
      "Schedule K-1",
      "Form W-2 (reasonable salary)",
      "Form 1040",
      "Payroll filings (941 / state)",
    ],
    highlights: [
      "Payroll taxes only on reasonable salary - distributions avoid SE tax.",
      "Must pay reasonable compensation (IRS scrutiny risk if salary too low).",
      "Pass-through income may qualify for QBI; wages do not.",
    ],
  };
}

function calcCCorp(profile: AthleteProfile): EntityResult {
  const { params: tp } = getTaxYearParams(profile.taxYear);
  const base = baseBusiness(profile);
  const pct = salaryPercent(profile, "c_corp");
  const salary = Math.min(
    Math.max(0, base.grossIncome * pct),
    Math.max(0, base.netBusinessIncome),
  );
  const employerPayrollTax = salary * FICA_EMPLOYER_RATE;
  const employeePayrollTax = salary * FICA_EMPLOYEE_RATE;

  const corporateTaxableIncome = Math.max(
    0,
    base.netBusinessIncome - salary - employerPayrollTax,
  );
  const corporateTax = corporateTaxableIncome * CORP_TAX_RATE;
  const afterCorpEarnings = corporateTaxableIncome - corporateTax;
  const dividends = afterCorpEarnings * profile.distributionRate;

  const ordinaryAgi = salary + profile.otherWages + profile.spouseWages;
  const std = standardDeduction(profile.filingStatus, tp);
  // Taxable income excluding dividends first for bracket stacking
  const taxableOrdinary = Math.max(0, ordinaryAgi - std);
  const taxableWithDiv = taxableOrdinary + dividends;

  const ordinaryTax = federalOrdinaryTax(
    taxableOrdinary,
    profile.filingStatus,
    tp,
  );
  const divTax = qualifiedDividendTax(
    dividends,
    taxableWithDiv,
    profile.filingStatus,
    tp,
  );
  const federalIncomeTax = ordinaryTax + divTax;

  const niit = niitTax(
    dividends,
    ordinaryAgi + dividends,
    profile.filingStatus,
  );

  // Share of ordinary tax attributable to salary (vs. other household wages)
  const fitOnSalaryShare =
    ordinaryAgi > 0 ? ordinaryTax * (salary / ordinaryAgi) : 0;
  const salaryState = estimateStateIncomeTax(profile.taxResidencyState, salary);
  const divState = estimateStateIncomeTax(profile.taxResidencyState, dividends);
  const nonResState = nonResidentStateTax(profile, salary);
  const addMedNil =
    additionalMedicareTax(
      salary + profile.otherWages + profile.spouseWages,
      profile.filingStatus,
    ) -
    additionalMedicareTax(
      profile.otherWages + profile.spouseWages,
      profile.filingStatus,
    );

  const afterTaxCash =
    salary -
    employeePayrollTax -
    fitOnSalaryShare -
    salaryState -
    addMedNil +
    dividends -
    divTax -
    niit -
    divState -
    nonResState;

  const totalTaxOnNil =
    corporateTax +
    employerPayrollTax +
    employeePayrollTax +
    fitOnSalaryShare +
    salaryState +
    nonResState +
    addMedNil +
    divTax +
    niit +
    divState;

  return {
    entity: "c_corp",
    label: ENTITY_LABELS.c_corp,
    grossIncome: base.grossIncome,
    businessDeductions: base.businessDeductions + salary + employerPayrollTax,
    depreciation: base.depreciation,
    netBusinessIncome: base.netBusinessIncome,
    reasonableSalary: salary,
    employerPayrollTax,
    employeePayrollTax,
    selfEmploymentTax: 0,
    deductibleHalfSETax: 0,
    passThroughIncome: 0,
    corporateTaxableIncome,
    corporateTax,
    dividends,
    retainedEarnings: afterCorpEarnings - dividends,
    qbiDeduction: 0,
    adjustedGrossIncome: ordinaryAgi + dividends,
    taxableIncome: taxableWithDiv,
    federalIncomeTax,
    additionalMedicareTax: addMedNil,
    niit,
    stateIncomeTax: salaryState + divState + nonResState,
    totalTax: totalTaxOnNil,
    afterTaxCash,
    effectiveRate:
      base.netBusinessIncome > 0 ? totalTaxOnNil / base.netBusinessIncome : 0,
    forms: [
      "Form 1120",
      "Form W-2",
      "Form 1099-DIV",
      "Form 1040 (wages + qualified dividends)",
      "Payroll filings",
    ],
    highlights: [
      "21% flat corporate tax, then tax again on dividends (double taxation).",
      "No QBI deduction at the shareholder level for C-corp earnings.",
      "Can retain earnings inside the corp (lower distribution rate) for long-term planning.",
    ],
  };
}

function calcAllEntities(profile: AthleteProfile): EntityResult[] {
  return [
    calcPassThrough(profile, "sole_prop"),
    calcPassThrough(profile, "llc_disregarded"),
    calcSCorp(profile),
    calcCCorp(profile),
  ];
}

function buildTips(profile: AthleteProfile, results: EntityResult[]): string[] {
  const tips: string[] = [];
  const state = getState(profile.taxResidencyState);
  if (!state.hasIncomeTax) {
    tips.push(
      `${state.name} has no individual income tax - residency planning can materially improve after-tax NIL cash.`,
    );
  } else {
    tips.push(
      `${state.name} individual tax modeled at ~${(state.individualRate * 100).toFixed(2)}%. Confirm domicile vs. school-state sourcing rules.`,
    );
  }

  const rules = resolveNilRules(profile);
  const nonResidentStates = [
    ...new Set(
      rules.outOfStateAppearances
        .filter((a) => a.state && a.state !== profile.taxResidencyState)
        .map((a) => a.state),
    ),
  ];
  if (nonResidentStates.length > 0) {
    tips.push(
      `Out-of-state appearances in ${nonResidentStates.join(", ")} are taxed as nonresident income. Check each state's rules and whether your resident state gives a credit.`,
    );
  }

  const best = [...results].sort((a, b) => b.afterTaxCash - a.afterTaxCash)[0];
  tips.push(
    `Under current inputs, ${best.label} maximizes estimated after-tax cash at ${formatMoney(best.afterTaxCash)}.`,
  );

  if (profile.distributionRate < 1) {
    tips.push(
      "Partial distributions / retained earnings change the C-corp math - useful if the athlete can leave cash in the business.",
    );
  }
  if (profile.assets.length > 0) {
    tips.push(
      `Depreciation method: ${profile.depreciationMethod}. §179 / bonus front-loads deductions (great in Year 1, thinner later).`,
    );
  }
  tips.push(
    "Quarterly estimated taxes: NIL contractors rarely have withholding - calendar reminders prevent underpayment penalties.",
  );
  tips.push(
    "Track non-cash NIL (product, lodging, gear) at FMV - it is still taxable income.",
  );
  tips.push(
    "Retirement: Solo 401(k) / SEP IRA can cut taxable income once entity + cash-flow allow contributions.",
  );
  return tips;
}

function formatMoney(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function recommend(
  profile: AthleteProfile,
  results: EntityResult[],
  score: Record<EntityType, number>,
  goals: GoalProfile,
): { recommended: EntityType; reasons: string[]; warnings: string[] } {
  const distributionRate = profile.distributionRate;
  const ranked = [...results].sort((a, b) => score[b.entity] - score[a.entity]);
  const best = ranked[0];
  const reasons: string[] = [];
  const warnings: string[] = [];

  const basis =
    goals.priority === "cash_now"
      ? "year-1 after-tax cash"
      : goals.priority === "long_term"
        ? `cumulative after-tax cash plus retained earnings over ${goals.horizonYears} years`
        : `blend of year-1 after-tax cash and average annual wealth (cash plus retained earnings)`;
  reasons.push(
    `${best.label} produces the highest modeled ${basis} (${formatMoney(score[best.entity])}).`,
  );

  const s = results.find((r) => r.entity === "s_corp")!;
  const sole = results.find((r) => r.entity === "sole_prop")!;
  const c = results.find((r) => r.entity === "c_corp")!;
  const llc = results.find((r) => r.entity === "llc_disregarded")!;

  if (s.afterTaxCash > sole.afterTaxCash) {
    reasons.push(
      `S-corp payroll-tax savings on distributions beat sole-prop SE tax by ${formatMoney(s.afterTaxCash - sole.afterTaxCash)} in year 1.`,
    );
  }
  if (c.afterTaxCash < s.afterTaxCash) {
    reasons.push(
      "C-corp double tax on distributed earnings usually loses for athletes who need cash now.",
    );
  }
  if (
    distributionRate <= 0.55 &&
    c.afterTaxCash > sole.afterTaxCash * 0.95
  ) {
    reasons.push(
      "Lower distribution rate softens C-corp double tax via earnings retention.",
    );
  }
  if (Math.abs(llc.afterTaxCash - sole.afterTaxCash) < 1) {
    reasons.push(
      "Single-member LLC mirrors sole-prop tax - choose LLC when liability protection matters (camps, appearances, product).",
    );
  }

  warnings.push(
    "Educational estimate only - not tax, legal, or accounting advice. Confirm with a CPA/EA before filing.",
  );
  warnings.push(
    "Reasonable compensation, SSTB QBI limits, multi-state sourcing, and collective structuring can change results.",
  );
  if (best.entity === "s_corp") {
    warnings.push(
      "S-corp requires payroll, a separate return, and a defensible salary - compliance cost matters for smaller deals.",
    );
  }

  // Prefer LLC over identical sole prop when recommending for liability
  let recommended = best.entity;
  if (
    recommended === "sole_prop" &&
    score.llc_disregarded >= score.sole_prop - 1
  ) {
    recommended = "llc_disregarded";
    reasons.push(
      "Preferring LLC over bare sole prop for liability protection at the same tax result.",
    );
  }

  return { recommended, reasons, warnings };
}

export function runComparison(profile: AthleteProfile): ComparisonResult {
  const goals = resolveGoals(profile);
  const results = calcAllEntities(profile);

  // Multi-year projection: same deal flow each year, depreciation recalculated per year.
  const projection: ProjectionYear[] = [];
  const cumulative = Object.fromEntries(ENTITIES.map((e) => [e, 0])) as Record<
    EntityType,
    number
  >;
  const cumulativeWealth = Object.fromEntries(
    ENTITIES.map((e) => [e, 0]),
  ) as Record<EntityType, number>;
  for (let k = 0; k < goals.horizonYears; k++) {
    const year = profile.taxYear + k;
    const yearResults = k === 0 ? results : calcAllEntities({ ...profile, taxYear: year });
    const afterTaxCash = Object.fromEntries(
      yearResults.map((r) => [r.entity, r.afterTaxCash]),
    ) as Record<EntityType, number>;
    const retainedEarnings = Object.fromEntries(
      yearResults.map((r) => [r.entity, r.retainedEarnings]),
    ) as Record<EntityType, number>;
    for (const e of ENTITIES) {
      cumulative[e] += afterTaxCash[e];
      cumulativeWealth[e] += afterTaxCash[e] + retainedEarnings[e];
    }
    projection.push({
      year,
      afterTaxCash,
      retainedEarnings,
      usesProxyTables: getTaxYearParams(year).isProxy,
    });
  }

  const yearOne = Object.fromEntries(
    results.map((r) => [r.entity, r.afterTaxCash]),
  ) as Record<EntityType, number>;
  const averageWealth = Object.fromEntries(
    ENTITIES.map((e) => [e, cumulativeWealth[e] / goals.horizonYears]),
  ) as Record<EntityType, number>;

  // cash_now: year-1 cash to the athlete.
  // long_term: cumulative cash + retained earnings over the horizon.
  // balanced: average of year-1 cash and average annual wealth.
  const score = Object.fromEntries(
    ENTITIES.map((e) => {
      const value =
        goals.priority === "long_term"
          ? cumulativeWealth[e]
          : goals.priority === "cash_now"
            ? yearOne[e]
            : (yearOne[e] + averageWealth[e]) / 2;
      return [e, value];
    }),
  ) as Record<EntityType, number>;

  const { recommended, reasons, warnings } = recommend(
    profile,
    results,
    score,
    goals,
  );

  // Goal fit: does each entity cover the athlete's year-1 cash need?
  const cashNeed = goals.shortTermCashNeed;
  const yearOneCoverage = Object.fromEntries(
    ENTITIES.map((e) => [e, yearOne[e] - cashNeed]),
  ) as Record<EntityType, number>;
  const entitiesMeetingNeed = ENTITIES.filter((e) => yearOneCoverage[e] >= 0);
  if (cashNeed > 0) {
    if (entitiesMeetingNeed.length === 0) {
      warnings.push(
        `No entity covers the ${formatMoney(cashNeed)} year-1 cash need. Raise distributions, lower salary, or reduce expenses.`,
      );
    } else if (!entitiesMeetingNeed.includes(recommended)) {
      warnings.push(
        `${ENTITY_LABELS[recommended]} is the best long-run pick but does not cover the ${formatMoney(cashNeed)} year-1 need. Consider a bridge plan.`,
      );
    } else {
      reasons.push(
        `${ENTITY_LABELS[recommended]} covers the ${formatMoney(cashNeed)} year-1 cash need with ${formatMoney(yearOneCoverage[recommended])} to spare.`,
      );
    }
  }

  if (goals.horizonYears > 1) {
    warnings.push(
      `Projection assumes the same income and expenses each year. Year-by-year depreciation is recalculated; §179 carryforwards are not modeled.`,
    );
  }
  for (const y of projection) {
    if (y.usesProxyTables) {
      warnings.push(
        `${y.year} uses ${y.year > 2026 ? "2026" : "2025"} tax tables as a proxy. Update tax-years.ts when IRS figures are published.`,
      );
    }
  }
  for (const w of baseBusiness(profile).depreciationWarnings) {
    if (!warnings.includes(w)) warnings.push(w);
  }

  return {
    profile,
    results,
    recommended,
    recommendationReasons: reasons,
    planningTips: buildTips(profile, results),
    warnings,
    goals,
    nilRules: resolveNilRules(profile),
    projection,
    cumulativeAfterTaxCash: cumulative,
    cumulativeWealth,
    goalFit: {
      cashNeed,
      yearOneCoverage,
      entitiesMeetingNeed,
    },
  };
}

export { formatMoney };
