/**
 * Simplified state individual income tax model for NIL planning.
 * Rates are approximate flat-equivalent / top-bracket estimates for education.
 * No-tax states return 0. Corporate franchise taxes are noted separately.
 */

export interface StateTaxInfo {
  code: string;
  name: string;
  individualRate: number;
  notes: string;
  hasIncomeTax: boolean;
}

const STATES: Record<string, StateTaxInfo> = {
  AL: {
    code: "AL",
    name: "Alabama",
    individualRate: 0.0475,
    notes:
      "Graduated individual income tax; top rate ~4.75% (simplified flat).",
    hasIncomeTax: true,
  },
  AK: {
    code: "AK",
    name: "Alaska",
    individualRate: 0,
    notes: "No state individual income tax.",
    hasIncomeTax: false,
  },
  AZ: {
    code: "AZ",
    name: "Arizona",
    individualRate: 0.025,
    notes: "Flat individual income tax ~2.5%.",
    hasIncomeTax: true,
  },
  AR: {
    code: "AR",
    name: "Arkansas",
    individualRate: 0.039,
    notes: "Graduated; simplified ~3.9%.",
    hasIncomeTax: true,
  },
  CA: {
    code: "CA",
    name: "California",
    individualRate: 0.093,
    notes: "High progressive rates; simplified effective ~9.3% planning rate.",
    hasIncomeTax: true,
  },
  CO: {
    code: "CO",
    name: "Colorado",
    individualRate: 0.044,
    notes: "Flat ~4.4%.",
    hasIncomeTax: true,
  },
  CT: {
    code: "CT",
    name: "Connecticut",
    individualRate: 0.0699,
    notes: "Graduated; simplified top-ish ~6.99%.",
    hasIncomeTax: true,
  },
  FL: {
    code: "FL",
    name: "Florida",
    individualRate: 0,
    notes: "No state individual income tax. Favorable for NIL cash retention.",
    hasIncomeTax: false,
  },
  GA: {
    code: "GA",
    name: "Georgia",
    individualRate: 0.0539,
    notes: "Flat ~5.39%.",
    hasIncomeTax: true,
  },
  HI: {
    code: "HI",
    name: "Hawaii",
    individualRate: 0.08,
    notes: "Progressive; simplified ~8%.",
    hasIncomeTax: true,
  },
  ID: {
    code: "ID",
    name: "Idaho",
    individualRate: 0.058,
    notes: "Flat-ish ~5.8%.",
    hasIncomeTax: true,
  },
  IL: {
    code: "IL",
    name: "Illinois",
    individualRate: 0.0495,
    notes: "Flat 4.95%.",
    hasIncomeTax: true,
  },
  IN: {
    code: "IN",
    name: "Indiana",
    individualRate: 0.03,
    notes: "Flat ~3% (+ local).",
    hasIncomeTax: true,
  },
  IA: {
    code: "IA",
    name: "Iowa",
    individualRate: 0.038,
    notes: "Flattening schedule; simplified ~3.8%.",
    hasIncomeTax: true,
  },
  KS: {
    code: "KS",
    name: "Kansas",
    individualRate: 0.057,
    notes: "Graduated; simplified ~5.7%.",
    hasIncomeTax: true,
  },
  KY: {
    code: "KY",
    name: "Kentucky",
    individualRate: 0.04,
    notes: "Flat 4%.",
    hasIncomeTax: true,
  },
  LA: {
    code: "LA",
    name: "Louisiana",
    individualRate: 0.0425,
    notes: "Simplified ~4.25%.",
    hasIncomeTax: true,
  },
  ME: {
    code: "ME",
    name: "Maine",
    individualRate: 0.0715,
    notes: "Progressive; simplified ~7.15%.",
    hasIncomeTax: true,
  },
  MD: {
    code: "MD",
    name: "Maryland",
    individualRate: 0.0575,
    notes: "State + local common; simplified ~5.75% state.",
    hasIncomeTax: true,
  },
  MA: {
    code: "MA",
    name: "Massachusetts",
    individualRate: 0.05,
    notes: "5% base (+ surtax on high incomes omitted).",
    hasIncomeTax: true,
  },
  MI: {
    code: "MI",
    name: "Michigan",
    individualRate: 0.0425,
    notes: "Flat ~4.25%.",
    hasIncomeTax: true,
  },
  MN: {
    code: "MN",
    name: "Minnesota",
    individualRate: 0.0785,
    notes: "Progressive; simplified ~7.85%.",
    hasIncomeTax: true,
  },
  MS: {
    code: "MS",
    name: "Mississippi",
    individualRate: 0.044,
    notes: "Simplified ~4.4%.",
    hasIncomeTax: true,
  },
  MO: {
    code: "MO",
    name: "Missouri",
    individualRate: 0.048,
    notes: "Simplified ~4.8%.",
    hasIncomeTax: true,
  },
  MT: {
    code: "MT",
    name: "Montana",
    individualRate: 0.059,
    notes: "Simplified ~5.9%.",
    hasIncomeTax: true,
  },
  NE: {
    code: "NE",
    name: "Nebraska",
    individualRate: 0.0584,
    notes: "Simplified ~5.84%.",
    hasIncomeTax: true,
  },
  NV: {
    code: "NV",
    name: "Nevada",
    individualRate: 0,
    notes: "No state individual income tax.",
    hasIncomeTax: false,
  },
  NH: {
    code: "NH",
    name: "New Hampshire",
    individualRate: 0,
    notes: "No wage income tax (interest/dividends rules aside).",
    hasIncomeTax: false,
  },
  NJ: {
    code: "NJ",
    name: "New Jersey",
    individualRate: 0.0897,
    notes: "Progressive; simplified top ~8.97%.",
    hasIncomeTax: true,
  },
  NM: {
    code: "NM",
    name: "New Mexico",
    individualRate: 0.059,
    notes: "Simplified ~5.9%.",
    hasIncomeTax: true,
  },
  NY: {
    code: "NY",
    name: "New York",
    individualRate: 0.0685,
    notes: "State progressive (+ NYC local omitted); ~6.85% planning.",
    hasIncomeTax: true,
  },
  NC: {
    code: "NC",
    name: "North Carolina",
    individualRate: 0.0425,
    notes: "Flat ~4.25%.",
    hasIncomeTax: true,
  },
  ND: {
    code: "ND",
    name: "North Dakota",
    individualRate: 0.025,
    notes: "Low progressive; simplified ~2.5%.",
    hasIncomeTax: true,
  },
  OH: {
    code: "OH",
    name: "Ohio",
    individualRate: 0.035,
    notes: "State + possible local; simplified ~3.5% state.",
    hasIncomeTax: true,
  },
  OK: {
    code: "OK",
    name: "Oklahoma",
    individualRate: 0.0475,
    notes: "Graduated top ~4.75% - relevant for Rob Benson (OSU).",
    hasIncomeTax: true,
  },
  OR: {
    code: "OR",
    name: "Oregon",
    individualRate: 0.099,
    notes: "High progressive; simplified ~9.9%.",
    hasIncomeTax: true,
  },
  PA: {
    code: "PA",
    name: "Pennsylvania",
    individualRate: 0.0307,
    notes: "Flat 3.07% (+ local).",
    hasIncomeTax: true,
  },
  RI: {
    code: "RI",
    name: "Rhode Island",
    individualRate: 0.0599,
    notes: "Simplified ~5.99%.",
    hasIncomeTax: true,
  },
  SC: {
    code: "SC",
    name: "South Carolina",
    individualRate: 0.062,
    notes: "Simplified ~6.2%.",
    hasIncomeTax: true,
  },
  SD: {
    code: "SD",
    name: "South Dakota",
    individualRate: 0,
    notes: "No state individual income tax.",
    hasIncomeTax: false,
  },
  TN: {
    code: "TN",
    name: "Tennessee",
    individualRate: 0,
    notes: "No state individual income tax on wages.",
    hasIncomeTax: false,
  },
  TX: {
    code: "TX",
    name: "Texas",
    individualRate: 0,
    notes:
      "No state individual income tax. Starr at UT benefits if TX resident.",
    hasIncomeTax: false,
  },
  UT: {
    code: "UT",
    name: "Utah",
    individualRate: 0.0465,
    notes: "Flat ~4.65%.",
    hasIncomeTax: true,
  },
  VT: {
    code: "VT",
    name: "Vermont",
    individualRate: 0.0875,
    notes: "Simplified ~8.75%.",
    hasIncomeTax: true,
  },
  VA: {
    code: "VA",
    name: "Virginia",
    individualRate: 0.0575,
    notes: "Simplified ~5.75%.",
    hasIncomeTax: true,
  },
  WA: {
    code: "WA",
    name: "Washington",
    individualRate: 0,
    notes: "No general wage income tax (capital gains excise aside).",
    hasIncomeTax: false,
  },
  WV: {
    code: "WV",
    name: "West Virginia",
    individualRate: 0.0512,
    notes: "Simplified ~5.12%.",
    hasIncomeTax: true,
  },
  WI: {
    code: "WI",
    name: "Wisconsin",
    individualRate: 0.0765,
    notes: "Simplified ~7.65%.",
    hasIncomeTax: true,
  },
  WY: {
    code: "WY",
    name: "Wyoming",
    individualRate: 0,
    notes: "No state individual income tax.",
    hasIncomeTax: false,
  },
  DC: {
    code: "DC",
    name: "District of Columbia",
    individualRate: 0.085,
    notes: "Simplified ~8.5%.",
    hasIncomeTax: true,
  },
};

export function getState(code: string): StateTaxInfo {
  const key = code.toUpperCase();
  return (
    STATES[key] ?? {
      code: key,
      name: key,
      individualRate: 0.05,
      notes: "Unknown state - using 5% placeholder. Update residency.",
      hasIncomeTax: true,
    }
  );
}

export function listStates(): StateTaxInfo[] {
  return Object.values(STATES).sort((a, b) => a.name.localeCompare(b.name));
}

export function estimateStateIncomeTax(
  stateCode: string,
  taxableIncomeProxy: number,
): number {
  const state = getState(stateCode);
  if (!state.hasIncomeTax || taxableIncomeProxy <= 0) return 0;
  return taxableIncomeProxy * state.individualRate;
}
