import type { MerchStateSales } from "@/lib/types";
import { COMMON_NEXUS_SALES, COMMON_NEXUS_TRANSACTIONS } from "./sourcing";

/**
 * Population-weighted combined state + average local retail sales tax rates
 * as of January 1, 2026 (Tax Foundation). Educational averages — not a
 * city-level lookup. Source:
 * https://taxfoundation.org/data/all/state/sales-tax-rates/
 */
export const SALES_TAX_RATES_AS_OF = "January 1, 2026";

/** Combined rate as a decimal (e.g. 0.0946 = 9.46%). */
export const COMBINED_SALES_TAX_RATE: Record<string, number> = {
  AL: 0.0946,
  AK: 0.0182,
  AZ: 0.0852,
  AR: 0.0946,
  CA: 0.0899,
  CO: 0.0789,
  CT: 0.0635,
  DE: 0,
  DC: 0.06,
  FL: 0.0698,
  GA: 0.0749,
  HI: 0.045,
  ID: 0.0603,
  IL: 0.0896,
  IN: 0.07,
  IA: 0.0694,
  KS: 0.0869,
  KY: 0.06,
  LA: 0.1011,
  ME: 0.055,
  MD: 0.06,
  MA: 0.0625,
  MI: 0.06,
  MN: 0.0814,
  MS: 0.0706,
  MO: 0.0844,
  MT: 0,
  NE: 0.0698,
  NV: 0.0824,
  NH: 0,
  NJ: 0.066,
  NM: 0.0767,
  NY: 0.0854,
  NC: 0.07,
  ND: 0.0709,
  OH: 0.0729,
  OK: 0.0906,
  OR: 0,
  PA: 0.0634,
  RI: 0.07,
  SC: 0.0749,
  SD: 0.0611,
  TN: 0.0961,
  TX: 0.082,
  UT: 0.0742,
  VT: 0.0639,
  VA: 0.0577,
  WA: 0.0951,
  WV: 0.0659,
  WI: 0.0572,
  WY: 0.0556,
};

export function combinedSalesTaxRate(state: string): number {
  return COMBINED_SALES_TAX_RATE[state] ?? 0;
}

export interface MerchSalesTaxRow {
  state: string;
  sales: number;
  transactions: number;
  rate: number;
  /** sales × combined average rate */
  estimatedTax: number;
  overSales: boolean;
  overTransactions: boolean;
  flagged: boolean;
  /** Has a statewide/average sales tax in this table */
  hasSalesTax: boolean;
}

export interface MerchSalesTaxSummary {
  rows: MerchSalesTaxRow[];
  /** Est. tax on all entered destination sales (if you collected everywhere). */
  estimatedTaxAll: number;
  /** Est. tax only in states that trip the educational nexus flags. */
  estimatedTaxIfNexus: number;
  flaggedCount: number;
}

/** Educational merch sales-tax estimate + nexus flags for each destination state. */
export function estimateMerchSalesTax(
  rows: MerchStateSales[],
): MerchSalesTaxSummary {
  const computed: MerchSalesTaxRow[] = rows
    .filter((r) => r.state && (r.sales > 0 || r.transactions > 0))
    .map((r) => {
      const rate = combinedSalesTaxRate(r.state);
      const overSales = r.sales >= COMMON_NEXUS_SALES;
      const overTransactions = r.transactions >= COMMON_NEXUS_TRANSACTIONS;
      const flagged = overSales || overTransactions;
      return {
        state: r.state,
        sales: r.sales,
        transactions: r.transactions,
        rate,
        estimatedTax: Math.round(r.sales * rate),
        overSales,
        overTransactions,
        flagged,
        hasSalesTax: rate > 0,
      };
    });

  const estimatedTaxAll = computed.reduce((s, r) => s + r.estimatedTax, 0);
  const estimatedTaxIfNexus = computed
    .filter((r) => r.flagged)
    .reduce((s, r) => s + r.estimatedTax, 0);

  return {
    rows: computed,
    estimatedTaxAll,
    estimatedTaxIfNexus,
    flaggedCount: computed.filter((r) => r.flagged).length,
  };
}
