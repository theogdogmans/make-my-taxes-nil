import type { AthleteProfile, ScenarioPreset } from "../types";

function starrBase(overrides: Partial<AthleteProfile> = {}): AthleteProfile {
  return {
    name: "Starr Jackson",
    sport: "Softball",
    age: 18,
    school: "University of Texas",
    homeState: "FL",
    schoolState: "TX",
    taxResidencyState: "FL",
    filingStatus: "single",
    spouseWages: 0,
    otherWages: 0,
    taxYear: 2025,
    incomes: [
      {
        id: "wear",
        label: "Athletic wear brand (product FMV)",
        amount: 7500,
        isNonCash: true,
      },
      {
        id: "shades-cash",
        label: "Sunglasses posts (5 × $250)",
        amount: 1250,
      },
      {
        id: "shades-fmv",
        label: "Sunglasses product FMV",
        amount: 300,
        isNonCash: true,
      },
      {
        id: "protein",
        label: "Protein bar posts (10 × $1,000)",
        amount: 10000,
      },
      {
        id: "smoothie",
        label: "Smoothie posts (5 × $750)",
        amount: 3750,
      },
      {
        id: "shyatt",
        label: "Shyatt Hotels sponsorship",
        amount: 500000,
      },
    ],
    expenses: [
      { id: "phone", label: "Cell phone", amount: 1000 },
      { id: "app", label: "Editing app (annual)", amount: 50 },
      { id: "light", label: "Lighting equipment", amount: 300 },
    ],
    assets: [],
    depreciationMethod: "none",
    distributionRate: 0.5,
    salaryPercentOfGross: 0.4,
    notes:
      "High social reach; mostly sponsorship/contractor income including non-cash FMV. FL/TX both have no individual income tax.",
    scenarioId: "starr",
    ...overrides,
  };
}

function robBase(overrides: Partial<AthleteProfile> = {}): AthleteProfile {
  // Camp: 1,000 × $150 = $150,000
  // Shirts: 1,000 × $10 = $10,000 revenue; COGS $7,000 → net shirt profit in income/expense
  // Contractors: 10 × $25 × 4hrs × 4days × 12wks = $48,000
  return {
    name: "Rob Benson",
    sport: "Basketball (camp / gym)",
    age: 28,
    school: "Oklahoma State University",
    homeState: "OK",
    schoolState: "OK",
    taxResidencyState: "OK",
    filingStatus: "mfj",
    spouseWages: 150000,
    otherWages: 0,
    taxYear: 2025,
    incomes: [
      { id: "camp", label: "Camp tuition (1,000 × $150)", amount: 150000 },
      { id: "shirts", label: "T-shirt sales (1,000 × $10)", amount: 10000 },
    ],
    expenses: [
      { id: "cogs", label: "T-shirt COGS (1,000 × $7)", amount: 7000 },
      {
        id: "contractors",
        label: "Independent contractors (10 coaches)",
        amount: 48000,
      },
      {
        id: "misc",
        label: "Advertising, water, trophies, misc.",
        amount: 30000,
      },
    ],
    assets: [
      {
        id: "gym",
        label: "Gym building",
        cost: 100000,
        recoveryYears: 39,
        placedInServiceYear: 2025,
      },
      {
        id: "equip",
        label: "Gym equipment",
        cost: 100000,
        recoveryYears: 7,
        placedInServiceYear: 2025,
      },
    ],
    depreciationMethod: "section179",
    distributionRate: 1,
    salaryPercentOfGross: 0.4,
    notes:
      "Married filing jointly; spouse earns $150k. Maximize depreciation (§179). Year 2: same ops, no new assets.",
    scenarioId: "rob",
    ...overrides,
  };
}

function alexBase(overrides: Partial<AthleteProfile> = {}): AthleteProfile {
  return {
    name: "Alex Carroll",
    sport: "Football",
    age: 18,
    school: "Auburn University",
    homeState: "FL",
    schoolState: "AL",
    taxResidencyState: "AL",
    filingStatus: "single",
    spouseWages: 0,
    otherWages: 0,
    taxYear: 2025,
    incomes: [
      {
        id: "wet",
        label: "War Eagle Trust NIL / appearances",
        amount: 800000,
      },
    ],
    expenses: [],
    assets: [],
    depreciationMethod: "none",
    distributionRate: 1,
    salaryPercentOfGross: 0.4,
    notes:
      "Large collective deal. Residency FL vs AL is a planning lever (AL taxes wages; FL does not).",
    scenarioId: "alex",
    ...overrides,
  };
}

export const SCENARIOS: ScenarioPreset[] = [
  {
    id: "starr",
    athleteName: "Starr Jackson",
    sport: "Softball · Texas",
    tagline: "Influencer NIL + mega hotel deal",
    variants: [
      {
        id: "starr-50",
        label: "50% Distribution",
        description: "Withdraw half of earnings immediately.",
        profile: starrBase({
          distributionRate: 0.5,
          scenarioVariant: "starr-50",
        }),
      },
      {
        id: "starr-100",
        label: "Full Distribution",
        description: "Immediate access to all earnings.",
        profile: starrBase({
          distributionRate: 1,
          scenarioVariant: "starr-100",
        }),
      },
    ],
  },
  {
    id: "rob",
    athleteName: "Rob Benson",
    sport: "Basketball camp · Oklahoma State",
    tagline: "Gym + summer camp with heavy depreciation",
    variants: [
      {
        id: "rob-y1",
        label: "Year 1",
        description:
          "§179 on gym + equipment, capped at business income; take all excess as distributions.",
        profile: robBase({
          taxYear: 2025,
          depreciationMethod: "section179",
          scenarioVariant: "rob-y1",
        }),
      },
      {
        id: "rob-y2",
        label: "Year 2",
        description:
          "Same income/expenses; no new equipment (prior §179 exhausted).",
        profile: robBase({
          taxYear: 2026,
          depreciationMethod: "section179",
          assets: [
            {
              id: "gym",
              label: "Gym building",
              cost: 100000,
              recoveryYears: 39,
              placedInServiceYear: 2025,
            },
            {
              id: "equip",
              label: "Gym equipment",
              cost: 100000,
              recoveryYears: 7,
              placedInServiceYear: 2025,
            },
          ],
          scenarioVariant: "rob-y2",
        }),
      },
    ],
  },
  {
    id: "alex",
    athleteName: "Alex Carroll",
    sport: "Football · Auburn",
    tagline: "$800k collective appearances",
    variants: [
      {
        id: "alex-40",
        label: "40% Salary (all entities)",
        description: "Reasonable salary = 40% of gross whether S or C.",
        profile: alexBase({
          salaryPercentOfGross: 0.4,
          scenarioVariant: "alex-40",
        }),
      },
      {
        id: "alex-split",
        label: "50% C / 30% S Salary",
        description: "C-corp salary 50% of gross; S-corp salary 30% of gross.",
        profile: alexBase({
          salaryPercentOfGross: 0.4,
          salaryPercentByEntity: { c_corp: 0.5, s_corp: 0.3 },
          scenarioVariant: "alex-split",
        }),
      },
    ],
  },
];

export function blankProfile(): AthleteProfile {
  return {
    name: "Custom Athlete",
    sport: "",
    age: 20,
    school: "",
    homeState: "TX",
    schoolState: "TX",
    taxResidencyState: "TX",
    filingStatus: "single",
    spouseWages: 0,
    otherWages: 0,
    taxYear: 2025,
    incomes: [{ id: "nil1", label: "NIL deal / sponsorship", amount: 0 }],
    expenses: [{ id: "exp1", label: "Business expense", amount: 0 }],
    assets: [],
    depreciationMethod: "none",
    distributionRate: 1,
    salaryPercentOfGross: 0.4,
    notes: "",
    scenarioId: "custom",
    scenarioVariant: "custom",
  };
}

export function findVariant(variantId: string): AthleteProfile | null {
  for (const s of SCENARIOS) {
    for (const v of s.variants) {
      if (v.id === variantId) return structuredClone(v.profile);
    }
  }
  return null;
}
