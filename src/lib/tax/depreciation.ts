import { getTaxConstants } from "./constants";
import { getTaxYearParams } from "./tax-years";
import type { AssetLine, DepreciationMethod } from "../types";

export function computeDepreciation(
  assets: AssetLine[],
  method: DepreciationMethod,
  taxYear: number,
  /**
   * §179 cannot exceed taxable business income from the trade or business
   * (IRC §179(b)(3)). Pass gross income less cash expenses, before depreciation.
   */
  businessIncomeLimit?: number,
): {
  total: number;
  detail: { assetId: string; amount: number; note: string }[];
  warnings: string[];
} {
  const warnings: string[] = [];
  if (method === "none" || assets.length === 0) {
    return { total: 0, detail: [], warnings };
  }

  const { params: tp, note: yearNote } = getTaxYearParams(taxYear);
  if (yearNote) warnings.push(yearNote);

  const placed = assets.filter((a) => a.placedInServiceYear <= taxYear);
  const detail: { assetId: string; amount: number; note: string }[] = [];

  if (method === "section179") {
    const totalCost = placed.reduce((s, a) => s + a.cost, 0);
    let limit = tp.section179Limit;
    if (totalCost > tp.section179Phaseout) {
      limit = Math.max(0, limit - (totalCost - tp.section179Phaseout));
    }
    if (businessIncomeLimit !== undefined && businessIncomeLimit < limit) {
      limit = Math.max(0, businessIncomeLimit);
    }
    let remaining = limit;
    for (const asset of placed) {
      // Only expense in placed-in-service year
      if (asset.placedInServiceYear !== taxYear) {
        detail.push({
          assetId: asset.id,
          amount: 0,
          note: "§179 already taken in a prior year (model assumes full expensing at acquisition).",
        });
        continue;
      }
      const take = Math.min(asset.cost, remaining);
      remaining -= take;
      detail.push({
        assetId: asset.id,
        amount: take,
        note:
          take === asset.cost
            ? "Fully expensed under §179."
            : `Partial §179 (limit remaining).`,
      });
    }
    const thisYearCost = placed
      .filter((a) => a.placedInServiceYear === taxYear)
      .reduce((s, a) => s + a.cost, 0);
    const deducted = detail.reduce((s, d) => s + d.amount, 0);
    if (thisYearCost - deducted > 0.5) {
      warnings.push(
        `$${Math.round(thisYearCost - deducted).toLocaleString("en-US")} of §179 cost is not deducted this year. Carryforward to later years is not modeled, so later years may be understated.`,
      );
    }
    return {
      total: deducted,
      detail,
      warnings,
    };
  }

  const bonusRate = tp.bonusDepreciationRate;

  if (method === "bonus") {
    for (const asset of placed) {
      if (asset.placedInServiceYear !== taxYear) {
        // Remaining basis after prior bonus - approximate MACRS on leftover
        const priorBonus = asset.cost * bonusRate;
        const basis = asset.cost - priorBonus;
        const yearIndex = taxYear - asset.placedInServiceYear;
        const rates =
          getTaxConstants().macrs[asset.recoveryYears] ?? getTaxConstants().macrs[7];
        const rate = rates[yearIndex] ?? 0;
        const amount = basis * rate;
        detail.push({
          assetId: asset.id,
          amount,
          note: `MACRS on post-bonus basis (year ${yearIndex + 1}).`,
        });
        continue;
      }
      const bonus = asset.cost * bonusRate;
      const rates = getTaxConstants().macrs[asset.recoveryYears] ?? getTaxConstants().macrs[7];
      const macrs = (asset.cost - bonus) * (rates[0] ?? 0);
      detail.push({
        assetId: asset.id,
        amount: bonus + macrs,
        note: `${bonusRate * 100}% bonus + year-1 MACRS on remainder.`,
      });
    }
    return {
      total: detail.reduce((s, d) => s + d.amount, 0),
      detail,
      warnings,
    };
  }

  // MACRS only
  for (const asset of placed) {
    const yearIndex = taxYear - asset.placedInServiceYear;
    const rates = getTaxConstants().macrs[asset.recoveryYears] ?? getTaxConstants().macrs[7];
    const rate = rates[yearIndex] ?? 0;
    const amount = asset.cost * rate;
    detail.push({
      assetId: asset.id,
      amount,
      note: `MACRS ${asset.recoveryYears}-year, year ${yearIndex + 1} (${(rate * 100).toFixed(2)}%).`,
    });
  }
  return {
    total: detail.reduce((s, d) => s + d.amount, 0),
    detail,
    warnings,
  };
}
