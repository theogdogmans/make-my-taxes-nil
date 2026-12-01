"use client";

import { useState } from "react";
import type { ComparisonResult, ViewMode } from "@/lib/types";
import { downloadNilWorkbook } from "@/lib/export/nilWorkbook";

export function ExportExcelButton({
  comparison,
  mode,
  variant = "ghost",
}: {
  comparison: ComparisonResult;
  mode: ViewMode;
  variant?: "ghost" | "primary";
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onExport() {
    setBusy(true);
    setError(null);
    try {
      await downloadNilWorkbook(comparison, mode);
    } catch (e) {
      console.error(e);
      setError("Export failed - try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={onExport}
        className={
          variant === "primary"
            ? "btn-primary !px-4 !py-2 text-sm disabled:opacity-60"
            : "btn-ghost !px-3 !py-1.5 text-xs disabled:opacity-60"
        }
        title="Download a glamorous Excel workbook with athlete + advisor tabs"
      >
        {busy
          ? "Building workbook…"
          : mode === "athlete"
            ? "↓ Excel: my plan"
            : "↓ Excel workbook"}
      </button>
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}
