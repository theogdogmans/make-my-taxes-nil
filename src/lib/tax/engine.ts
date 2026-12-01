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
import type {
  AthleteProfile,
  ComparisonResult,
  EntityResult,
  EntityType,
} from "../types";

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

function baseBusiness(profile: AthleteProfile) {
  const grossIncome = sum(profile.incomes.map((i) => i.amount));
  const cashExpenses = sum(profile.expenses.map((e) => e.amount));
  const { total: depreciation } = computeDepreciation(
    profile.assets,
    profile.depreciationMethod,
    profile.taxYear,
  );
  const businessDeductions = cashExpenses + depreciation;
  const netBusinessIncome = grossIncome - businessDeductions;
  return {
    grossIncome,
    cashExpenses,
    depreciation,
    businessDeductions,
    netBusinessIncome,
  };
}

function calcPassThrough(
  profile: AthleteProfile,
  entity: "sole_prop" | "llc_disregarded",
): EntityResult {
  const base = baseBusiness(profile);
  const otherWages = profile.otherWages + profile.spouseWages;
  const se = selfEmploymentTax(Math.max(0, base.netBusinessIncome), otherWages);
  const halfSE = se.total / 2;

  const agiBefore = Math.max(0, base.netBusinessIncome - halfSE + otherWages);
  const std = standardDeduction(profile.filingStatus);
  const taxableBeforeQbi = Math.max(0, agiBefore - std);
  const qbi = qbiDeduction({
    qbi: Math.max(0, base.netBusinessIncome - halfSE),
    taxableIncomeBeforeQbi: taxableBeforeQbi,
    filingStatus: profile.filingStatus,
    isSstb: true,
  });
  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi);
  const federalIncomeTax = federalOrdinaryTax(
    taxableIncome,
    profile.filingStatus,
  );
  const addMed = additionalMedicareTax(
    otherWages + Math.max(0, base.netBusinessIncome) * 0.9235,
    profile.filingStatus,
  );
  const stateIncomeTax = estimateStateIncomeTax(
    profile.taxResidencyState,
    taxableIncome,
  );
  const totalTax = federalIncomeTax + se.total + addMed + stateIncomeTax;
  const afterTaxBusiness = base.netBusinessIncome - totalTax + otherWages * 0;
  // Cash from business after all taxes attributable to business:
  // Allocate other wages' ordinary tax roughly - keep model focused on NIL cash.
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
      "Eligible for QBI deduction subject to taxable-income / SSTB limits.",
      entity === "llc_disregarded"
        ? "LLC adds liability shield; taxed like a sole prop by default."
        : "Simplest setup - no separate corporate return.",
    ],
  };
}

function calcSCorp(profile: AthleteProfile): EntityResult {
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
  const std = standardDeduction(profile.filingStatus);
  const taxableBeforeQbi = Math.max(0, agiCorrect - std);
  const qbi = qbiDeduction({
    qbi: Math.max(0, passThrough),
    taxableIncomeBeforeQbi: taxableBeforeQbi,
    filingStatus: profile.filingStatus,
    isSstb: true,
  });
  const taxableIncome = Math.max(0, taxableBeforeQbi - qbi);
  const federalIncomeTax = federalOrdinaryTax(
    taxableIncome,
    profile.filingStatus,
  );
  const addMed = additionalMedicareTax(
    salary + profile.otherWages + profile.spouseWages,
    profile.filingStatus,
  );
  const stateIncomeTax = estimateStateIncomeTax(
    profile.taxResidencyState,
    taxableIncome,
  );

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
    qbiDeduction: qbi,
    adjustedGrossIncome: agiCorrect,
    taxableIncome,
    federalIncomeTax,
    additionalMedicareTax: addMed,
    niit: 0,
    stateIncomeTax,
    totalTax: totalTaxOnNil,
    afterTaxCash,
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
  const std = standardDeduction(profile.filingStatus);
  // Taxable income excluding dividends first for bracket stacking
  const taxableOrdinary = Math.max(0, ordinaryAgi - std);
  const taxableWithDiv = taxableOrdinary + dividends;

  const ordinaryTax = federalOrdinaryTax(taxableOrdinary, profile.filingStatus);
  const divTax = qualifiedDividendTax(
    dividends,
    taxableWithDiv,
    profile.filingStatus,
  );
  const federalIncomeTax = ordinaryTax + divTax;

  const addMed = additionalMedicareTax(
    salary + profile.otherWages + profile.spouseWages,
    profile.filingStatus,
  );
  const niit = niitTax(
    dividends,
    ordinaryAgi + dividends,
    profile.filingStatus,
  );
  const stateIncomeTax = estimateStateIncomeTax(
    profile.taxResidencyState,
    taxableOrdinary + dividends,
  );

  const nilOrdinaryIncome = salary;
  const totalOrdinary = ordinaryAgi || 1;
  const ordinaryTaxShare =
    (ordinaryTax +
      stateIncomeTax * (taxableOrdinary / (taxableOrdinary + dividends || 1)) +
      addMed) *
    (nilOrdinaryIncome / totalOrdinary);

  // Simpler NIL-focused tax stack:
  const fitOnSalaryShare =
    ordinaryAgi > 0 ? ordinaryTax * (salary / ordinaryAgi) : 0;
  const stateOnNil =
    estimateStateIncomeTax(profile.taxResidencyState, salary + dividends) -
    estimateStateIncomeTax(
      profile.taxResidencyState,
      profile.otherWages + profile.spouseWages,
    );

  const totalTaxOnNil =
    corporateTax +
    employerPayrollTax +
    employeePayrollTax +
    fitOnSalaryShare +
    divTax +
    addMed *
      (salary / (salary + profile.otherWages + profile.spouseWages || 1)) +
    niit +
    Math.max(0, stateOnNil);

  const afterTaxCash =
    salary -
    employeePayrollTax -
    fitOnSalaryShare -
    addMed *
      (salary / (salary + profile.otherWages + profile.spouseWages || 1)) -
    Math.max(
      0,
      estimateStateIncomeTax(profile.taxResidencyState, salary) -
        estimateStateIncomeTax(profile.taxResidencyState, 0) * 0,
    ) +
    dividends -
    divTax -
    niit -
    estimateStateIncomeTax(profile.taxResidencyState, dividends);

  // Cleaner cash model:
  const salaryState = estimateStateIncomeTax(profile.taxResidencyState, salary);
  const divState = estimateStateIncomeTax(profile.taxResidencyState, dividends);
  const addMedNil =
    additionalMedicareTax(
      salary + profile.otherWages + profile.spouseWages,
      profile.filingStatus,
    ) -
    additionalMedicareTax(
      profile.otherWages + profile.spouseWages,
      profile.filingStatus,
    );

  const cleanAfterTax =
    salary -
    employeePayrollTax -
    fitOnSalaryShare -
    salaryState -
    addMedNil +
    dividends -
    divTax -
    niit -
    divState;

  const cleanTotalTax =
    corporateTax +
    employerPayrollTax +
    employeePayrollTax +
    fitOnSalaryShare +
    salaryState +
    addMedNil +
    divTax +
    niit +
    divState;

  void afterTaxCash;
  void totalTaxOnNil;
  void ordinaryTaxShare;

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
    qbiDeduction: 0,
    adjustedGrossIncome: ordinaryAgi + dividends,
    taxableIncome: taxableWithDiv,
    federalIncomeTax,
    additionalMedicareTax: addMedNil,
    niit,
    stateIncomeTax: salaryState + divState,
    totalTax: cleanTotalTax,
    afterTaxCash: cleanAfterTax,
    effectiveRate:
      base.netBusinessIncome > 0 ? cleanTotalTax / base.netBusinessIncome : 0,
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
): { recommended: EntityType; reasons: string[]; warnings: string[] } {
  const ranked = [...results].sort((a, b) => b.afterTaxCash - a.afterTaxCash);
  const best = ranked[0];
  const reasons: string[] = [];
  const warnings: string[] = [];

  reasons.push(
    `${best.label} produces the highest modeled after-tax cash (${formatMoney(best.afterTaxCash)}).`,
  );

  const s = results.find((r) => r.entity === "s_corp")!;
  const sole = results.find((r) => r.entity === "sole_prop")!;
  const c = results.find((r) => r.entity === "c_corp")!;

  if (s.afterTaxCash > sole.afterTaxCash) {
    reasons.push(
      `S-corp payroll-tax savings on distributions beat sole-prop SE tax by ${formatMoney(s.afterTaxCash - sole.afterTaxCash)}.`,
    );
  }
  if (c.afterTaxCash < s.afterTaxCash) {
    reasons.push(
      "C-corp double tax on distributed earnings usually loses for athletes who need cash now.",
    );
  }
  if (
    profile.distributionRate <= 0.55 &&
    c.afterTaxCash > sole.afterTaxCash * 0.95
  ) {
    reasons.push(
      "Lower distribution rate softens C-corp double tax via earnings retention.",
    );
  }

  const llc = results.find((r) => r.entity === "llc_disregarded")!;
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
    llc.afterTaxCash >= sole.afterTaxCash - 1
  ) {
    recommended = "llc_disregarded";
    reasons.push(
      "Preferring LLC over bare sole prop for liability protection at the same tax result.",
    );
  }

  return { recommended, reasons, warnings };
}

export function runComparison(profile: AthleteProfile): ComparisonResult {
  const results: EntityResult[] = [
    calcPassThrough(profile, "sole_prop"),
    calcPassThrough(profile, "llc_disregarded"),
    calcSCorp(profile),
    calcCCorp(profile),
  ];
  const { recommended, reasons, warnings } = recommend(profile, results);
  return {
    profile,
    results,
    recommended,
    recommendationReasons: reasons,
    planningTips: buildTips(profile, results),
    warnings,
  };
}

export { formatMoney };
