import type { StateTaxRecord } from "./data/state-tax-2026";
import type { TaxConstants } from "./constants";
import type { SupportedTaxYear, TaxYearParams } from "./tax-years";

/**
 * Tax tables loaded from NIL-Tax-Logic.xlsx on the desktop app.
 * When no workbook is loaded, every field is undefined and the built-in TypeScript tables are used.
 */
export interface TaxOverrides {
  years?: Record<SupportedTaxYear, TaxYearParams>;
  states?: readonly StateTaxRecord[];
  constants?: TaxConstants;
}

export interface TaxWorkbookStatus {
  source: "built-in" | "workbook";
  loadedAt: string | null;
  warnings: string[];
  error: string | null;
}

let overrides: TaxOverrides = {};
let status: TaxWorkbookStatus = {
  source: "built-in",
  loadedAt: null,
  warnings: [],
  error: null,
};
let version = 0;
const listeners = new Set<() => void>();

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

export function currentTaxOverrides(): TaxOverrides {
  return overrides;
}

export function getTaxDataVersion(): number {
  return version;
}

export function getTaxWorkbookStatus(): TaxWorkbookStatus {
  return status;
}

/** Replace the active tax tables with a loaded workbook and notify subscribers. */
export function applyTaxWorkbook(next: TaxOverrides, nextStatus: TaxWorkbookStatus) {
  overrides = next;
  status = nextStatus;
  emit();
}

/** Keep the last good tables active and show the error in the planner. */
export function reportTaxWorkbookError(message: string) {
  status = { ...status, error: message };
  emit();
}

export function subscribeTaxData(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
