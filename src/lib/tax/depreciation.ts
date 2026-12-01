import {
  BONUS_DEPRECIATION_RATE_2025,
  MACRS_HALF_YEAR,
  SECTION_179_LIMIT_2025,
  SECTION_179_PHASEOUT_2025,
} from "./constants";
import type { AssetLine, DepreciationMethod } from "../types";

export function computeDepreciation(
  assets: AssetLine[],
  method: DepreciationMethod,
  taxYear: number,
): {
  total: number;
  detail: { assetId: string; amount: number; note: string }[];
} {
  if (method === "none" || assets.length === 0) {
    return { total: 0, detail: [] };
  }

  const placed = assets.filter((a) => a.placedInServiceYear <= taxYear);
  const detail: { assetId: string; amount: number; note: string }[] = [];

  if (method === "section179") {
    const totalCost = placed.reduce((s, a) => s + a.cost, 0);
    let limit = SECTION_179_LIMIT_2025;
    if (totalCost > SECTION_179_PHASEOUT_2025) {
      limit = Math.max(0, limit - (totalCost - SECTION_179_PHASEOUT_2025));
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
    return { total: detail.reduce((s, d) => s + d.amount, 0), detail };
  }

  if (method === "bonus") {
    for (const asset of placed) {
      if (asset.placedInServiceYear !== taxYear) {
        // Remaining basis after prior bonus - approximate MACRS on leftover
        const priorBonus = asset.cost * BONUS_DEPRECIATION_RATE_2025;
        const basis = asset.cost - priorBonus;
        const yearIndex = taxYear - asset.placedInServiceYear;
        const rates =
          MACRS_HALF_YEAR[asset.recoveryYears] ?? MACRS_HALF_YEAR[7];
        const rate = rates[yearIndex] ?? 0;
        const amount = basis * rate;
        detail.push({
          assetId: asset.id,
          amount,
          note: `MACRS on post-bonus basis (year ${yearIndex + 1}).`,
        });
        continue;
      }
      const bonus = asset.cost * BONUS_DEPRECIATION_RATE_2025;
      const rates = MACRS_HALF_YEAR[asset.recoveryYears] ?? MACRS_HALF_YEAR[7];
      const macrs = (asset.cost - bonus) * (rates[0] ?? 0);
      detail.push({
        assetId: asset.id,
        amount: bonus + macrs,
        note: `${BONUS_DEPRECIATION_RATE_2025 * 100}% bonus + year-1 MACRS on remainder.`,
      });
    }
    return { total: detail.reduce((s, d) => s + d.amount, 0), detail };
  }

  // MACRS only
  for (const asset of placed) {
    const yearIndex = taxYear - asset.placedInServiceYear;
    const rates = MACRS_HALF_YEAR[asset.recoveryYears] ?? MACRS_HALF_YEAR[7];
    const rate = rates[yearIndex] ?? 0;
    const amount = asset.cost * rate;
    detail.push({
      assetId: asset.id,
      amount,
      note: `MACRS ${asset.recoveryYears}-year, year ${yearIndex + 1} (${(rate * 100).toFixed(2)}%).`,
    });
  }
  return { total: detail.reduce((s, d) => s + d.amount, 0), detail };
}
