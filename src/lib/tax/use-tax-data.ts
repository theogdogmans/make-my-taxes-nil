import { useSyncExternalStore } from "react";
import {
  getTaxDataVersion,
  getTaxWorkbookStatus,
  subscribeTaxData,
} from "./tax-overrides";

/** Re-renders a component whenever the tax tables change (desktop workbook reload). */
export function useTaxDataVersion(): number {
  return useSyncExternalStore(subscribeTaxData, getTaxDataVersion, getTaxDataVersion);
}

export function useTaxWorkbookStatus() {
  return useSyncExternalStore(
    subscribeTaxData,
    getTaxWorkbookStatus,
    getTaxWorkbookStatus,
  );
}
