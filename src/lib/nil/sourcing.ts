import type { MerchStateSales, NilIncomeActivity } from "@/lib/types";

/** Common educational thresholds used for sales-tax economic nexus flags (not law). */
export const COMMON_NEXUS_SALES = 100_000;
export const COMMON_NEXUS_TRANSACTIONS = 200;

export const NIL_INCOME_ACTIVITIES: readonly NilIncomeActivity[] = [
  "appearance",
  "social_ads",
  "licensing",
  "merchandise",
] as const;

export const ACTIVITY_LABEL: Record<NilIncomeActivity, string> = {
  appearance: "Appearance / event / shoot",
  social_ads: "Social media or ads",
  licensing: "Licensing (name / likeness only)",
  merchandise: "Merchandise sales",
};

/**
 * Short sourcing notes for the planner. These are educational rules of thumb;
 * states differ and a CPA should confirm.
 */
export const ACTIVITY_SOURCING_NOTE: Record<NilIncomeActivity, string> = {
  appearance:
    "Usually sourced to the state where you physically appeared, signed, or filmed.",
  social_ads:
    "Often sourced to where you created or filmed the content. Pure posting from your room usually follows that state’s (or your residence) rules—confirm the contract.",
  licensing:
    "Many states treat pure NIL licensing as following your residence (mobilia sequuntur personam). We do not add nonresident income tax for this type.",
  merchandise:
    "Business profit is usually taxed in your resident state. Selling into other states can create sales-tax economic nexus (collection duty)—tracked separately below.",
};

/** Activities that this model treats as service income that can drive nonresident income tax. */
export function activityGetsNonresidentIncomeTax(
  activity: NilIncomeActivity | undefined,
): boolean {
  const a = activity ?? "appearance";
  return a === "appearance" || a === "social_ads";
}

export interface MerchNexusFlag {
  state: string;
  sales: number;
  transactions: number;
  overSales: boolean;
  overTransactions: boolean;
  flagged: boolean;
}

/** Flags states that may have sales-tax economic nexus under common educational thresholds. */
export function flagMerchNexus(rows: MerchStateSales[]): MerchNexusFlag[] {
  return rows
    .filter((r) => r.state && (r.sales > 0 || r.transactions > 0))
    .map((r) => {
      const overSales = r.sales >= COMMON_NEXUS_SALES;
      const overTransactions = r.transactions >= COMMON_NEXUS_TRANSACTIONS;
      return {
        state: r.state,
        sales: r.sales,
        transactions: r.transactions,
        overSales,
        overTransactions,
        flagged: overSales || overTransactions,
      };
    });
}
