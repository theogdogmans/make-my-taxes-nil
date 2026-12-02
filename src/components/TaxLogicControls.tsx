"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getDesktopApi, type TaxWorkbookApi } from "@/lib/desktop-api";
import {
  applyTaxWorkbook,
  reportTaxWorkbookError,
} from "@/lib/tax/tax-overrides";
import { useTaxWorkbookStatus } from "@/lib/tax/use-tax-data";
import { loadTaxWorkbook, TAX_WORKBOOK_FILE } from "@/lib/tax/workbook";

/**
 * Desktop only. Loads NIL-Tax-Logic.xlsx on start and reloads it every time it is saved.
 * Renders nothing on the website.
 */
export function TaxLogicBridge() {
  useEffect(() => {
    const api = getDesktopApi()?.taxWorkbook;
    if (!api) return;

    let disposed = false;
    let running = false;
    let queued = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    async function refresh(taxApi: TaxWorkbookApi) {
      if (running) {
        queued = true;
        return;
      }
      running = true;
      try {
        const bytes = await taxApi.read();
        const { tables, warnings } = await loadTaxWorkbook(bytes);
        if (!disposed) {
          applyTaxWorkbook(tables, {
            source: "workbook",
            loadedAt: new Date().toISOString(),
            warnings,
            error: null,
          });
        }
      } catch (err) {
        if (!disposed) {
          reportTaxWorkbookError(
            err instanceof Error ? err.message : "The workbook could not be read.",
          );
          // Excel can hold the file for a moment while it saves, so try once more shortly.
          retryTimer = setTimeout(() => void refresh(taxApi), 1500);
        }
      } finally {
        running = false;
        if (queued && !disposed) {
          queued = false;
          void refresh(taxApi);
        }
      }
    }

    void refresh(api);
    const unsubscribe = api.onChange(() => void refresh(api));
    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      unsubscribe();
    };
  }, []);

  return null;
}

const noopSubscribe = () => () => {};

/** The workbook API on desktop, null on the website and during server rendering. */
function useTaxWorkbookApi(): TaxWorkbookApi | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => getDesktopApi()?.taxWorkbook ?? null,
    () => null,
  );
}

/** Header button that opens NIL-Tax-Logic.xlsx in Excel. Desktop only. */
export function TaxLogicButton() {
  const api = useTaxWorkbookApi();

  if (!api) return null;

  async function openWorkbook() {
    if (!api) return;
    const error = await api.open();
    if (error) window.alert(`Could not open ${TAX_WORKBOOK_FILE}: ${error}`);
  }

  return (
    <button
      type="button"
      onClick={openWorkbook}
      title={`Open ${TAX_WORKBOOK_FILE} to change tax rates and brackets. Saving it updates the planner.`}
      className="rounded-full border border-mint/40 px-3 py-1.5 text-sm font-medium text-mint transition hover:bg-mint/10"
    >
      Update tax logic
    </button>
  );
}

/** Planner status: which tax tables are active and any values that need attention. */
export function TaxLogicStatus() {
  const api = useTaxWorkbookApi();
  const status = useTaxWorkbookStatus();

  if (!api) return null;

  if (status.error) {
    return (
      <div className="mb-6 rounded-2xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-foam">
        <strong>Tax tables not updated.</strong> {status.error} The planner keeps the last good figures.
      </div>
    );
  }

  if (status.source === "built-in") {
    return (
      <div className="mb-6 rounded-2xl border border-line bg-ink/60 px-4 py-3 text-sm text-muted">
        Tax tables: built-in. Use <strong className="text-foam">Update tax logic</strong> to edit them in{" "}
        {TAX_WORKBOOK_FILE}.
      </div>
    );
  }

  const time = status.loadedAt ? new Date(status.loadedAt).toLocaleTimeString() : "";
  const shown = status.warnings.slice(0, 5);
  return (
    <div
      className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
        status.warnings.length
          ? "border-amber-400/40 bg-amber-400/10 text-foam"
          : "border-line bg-ink/60 text-muted"
      }`}
    >
      <div>
        Tax tables loaded from {TAX_WORKBOOK_FILE}
        {time ? ` at ${time}` : ""}.
        {status.warnings.length
          ? ` ${status.warnings.length} value(s) need attention; the built-in figure is used for each.`
          : ""}
      </div>
      {shown.length ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
          {shown.map((w) => (
            <li key={w}>{w}</li>
          ))}
          {status.warnings.length > shown.length ? (
            <li>and {status.warnings.length - shown.length} more</li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
