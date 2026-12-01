import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import type { ComparisonResult, ViewMode } from "@/lib/types";
import { ENTITY_LABELS } from "@/lib/tax/constants";
import { getState, STATE_DATA_AS_OF } from "@/lib/tax/state";
import {
  FEDERAL_NIL_BILL,
  NIL_LAWS_AS_OF,
  SCHOOL_PAY_LABEL,
  STATUS_LABEL,
  getStateNilLaw,
} from "@/lib/nil/state-nil-laws";
import { nilStatusShort } from "@/lib/nil/planning";
import {
  ACTIVITY_LABEL,
  COMMON_NEXUS_SALES,
  COMMON_NEXUS_TRANSACTIONS,
} from "@/lib/nil/sourcing";
import {
  estimateMerchSalesTax,
  SALES_TAX_RATES_AS_OF,
} from "@/lib/nil/sales-tax";

/** Brand palette (ARGB for ExcelJS) */
const C = {
  ink: "FF071018",
  ink2: "FF0D1A24",
  panel: "FF122532",
  mint: "FF3DFFB5",
  mintDeep: "FF1FA87A",
  sun: "FFF0C95A",
  coral: "FFFF6B5A",
  foam: "FFEEF7F2",
  muted: "FF9BB0A8",
  white: "FFFFFFFF",
  soft: "FFF4FBF7",
  rowAlt: "FFEDF7F2",
  line: "FFD5E5DC",
};

function moneyNum(n: number) {
  return Math.round((n || 0) * 100) / 100;
}

function slug(name: string) {
  return (
    name
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "athlete"
  );
}

function styleFill(argb: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb } };
}

function thinBorder(): Partial<ExcelJS.Borders> {
  const edge: Partial<ExcelJS.Border> = {
    style: "thin",
    color: { argb: C.line },
  };
  return { top: edge, left: edge, bottom: edge, right: edge };
}

function setColWidths(ws: ExcelJS.Worksheet, widths: number[]) {
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });
}

function mergeTitle(
  ws: ExcelJS.Worksheet,
  row: number,
  cols: number,
  text: string,
  opts?: { fill?: string; color?: string; size?: number },
) {
  ws.mergeCells(row, 1, row, cols);
  const cell = ws.getCell(row, 1);
  cell.value = text;
  cell.font = {
    name: "Calibri",
    bold: true,
    size: opts?.size ?? 22,
    color: { argb: opts?.color ?? C.ink },
  };
  cell.alignment = { vertical: "middle", horizontal: "left" };
  if (opts?.fill) cell.fill = styleFill(opts.fill);
  ws.getRow(row).height = opts?.size && opts.size > 18 ? 36 : 28;
}

/** Builds the workbook that matches the live planner (including goals, NIL rules, projection, and state/NIL law). */
export async function buildNilWorkbook(
  comparison: ComparisonResult,
  mode: ViewMode,
): Promise<ExcelJS.Workbook> {
  const {
    profile,
    results,
    recommended,
    recommendationReasons,
    planningTips,
    warnings,
    goals,
    nilRules,
    projection,
    cumulativeAfterTaxCash,
    cumulativeWealth,
    goalFit,
  } = comparison;
  const state = getState(profile.taxResidencyState);
  const nilLaw = getStateNilLaw(profile.taxResidencyState);
  const rec = results.find((r) => r.entity === recommended)!;
  const gross = profile.incomes.reduce((s, i) => s + i.amount, 0);
  const expenseTotal = profile.expenses.reduce((s, e) => s + e.amount, 0);
  const ranked = [...results].sort((a, b) => b.afterTaxCash - a.afterTaxCash);
  const outOfState = nilRules.outOfStateAppearances.filter(
    (a) => a.state && a.amount > 0 && a.state !== profile.taxResidencyState,
  );
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const priorityLabel =
    goals.priority === "cash_now"
      ? "Cash now (year 1)"
      : goals.priority === "long_term"
        ? "Long-term wealth"
        : "Balanced";

  const wb = new ExcelJS.Workbook();
  wb.creator = "NIL - Make My Taxes NIL";
  wb.company = "Nullify Income Levies";
  wb.created = new Date();
  wb.modified = new Date();
  wb.title = `NIL Tax Plan - ${profile.name}`;
  wb.description = "Student-athlete NIL entity comparison workbook";

  // ─── 1. Cover ─────────────────────────────────────────────
  {
    const ws = wb.addWorksheet("Cover", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: C.mint } },
    });
    setColWidths(ws, [3, 18, 18, 18, 18, 18, 3]);

    for (let r = 1; r <= 28; r++) {
      for (let c = 1; c <= 7; c++) {
        ws.getCell(r, c).fill = styleFill(C.ink);
      }
    }

    ws.mergeCells("B3:F3");
    ws.getCell("B3").value = "NIL";
    ws.getCell("B3").font = {
      name: "Calibri",
      bold: true,
      size: 48,
      color: { argb: C.foam },
    };

    ws.mergeCells("B4:F4");
    ws.getCell("B4").value = "Make My Taxes NIL";
    ws.getCell("B4").font = {
      name: "Calibri",
      bold: true,
      size: 20,
      color: { argb: C.mint },
    };

    ws.mergeCells("B5:F5");
    ws.getCell("B5").value =
      "Nullify Income Levies · Student-athlete tax planning workbook";
    ws.getCell("B5").font = {
      name: "Calibri",
      size: 11,
      color: { argb: C.muted },
    };

    ws.mergeCells("B8:F8");
    ws.getCell("B8").value = profile.name;
    ws.getCell("B8").font = {
      name: "Calibri",
      bold: true,
      size: 28,
      color: { argb: C.foam },
    };

    ws.mergeCells("B9:F9");
    ws.getCell("B9").value =
      `${profile.sport || "Athlete"} · ${profile.school || "School TBD"}`;
    ws.getCell("B9").font = {
      name: "Calibri",
      size: 14,
      color: { argb: C.muted },
    };

    const coverStats: [string, string][] = [
      ["Prepared", today],
      ["Tax year", String(profile.taxYear)],
      [
        "View exported",
        mode === "advisor" ? "Advisor-ready pack" : "Athlete-friendly pack",
      ],
      ["Tax residency", `${state.name} (${profile.taxResidencyState})`],
      ["Recommended entity", ENTITY_LABELS[recommended]],
      ["Estimated keep", moneyNum(rec.afterTaxCash) as unknown as string],
    ];

    let row = 12;
    for (const [label, value] of coverStats) {
      ws.getCell(row, 2).value = label;
      ws.getCell(row, 2).font = {
        name: "Calibri",
        size: 10,
        color: { argb: C.muted },
      };
      ws.mergeCells(row, 3, row, 5);
      const valCell = ws.getCell(row, 3);
      if (label === "Estimated keep") {
        valCell.value = moneyNum(rec.afterTaxCash);
        valCell.numFmt = '"$"#,##0';
        valCell.font = {
          name: "Calibri",
          bold: true,
          size: 16,
          color: { argb: C.mint },
        };
      } else {
        valCell.value = value;
        valCell.font = {
          name: "Calibri",
          bold: true,
          size: 12,
          color: { argb: label === "Recommended entity" ? C.mint : C.foam },
        };
      }
      row += 1;
    }

    ws.mergeCells("B20:F22");
    ws.getCell("B20").value =
      "This workbook has two audiences in one file: a simple Athlete Snapshot and a full Advisor Workpapers tab. Numbers match the live NIL planner.";
    ws.getCell("B20").font = {
      name: "Calibri",
      size: 11,
      color: { argb: C.muted },
      italic: true,
    };
    ws.getCell("B20").alignment = { wrapText: true, vertical: "top" };

    ws.mergeCells("B25:F25");
    ws.getCell("B25").value =
      "Educational model only - not tax, legal, or accounting advice. Confirm with a CPA/EA before filing or forming an entity.";
    ws.getCell("B25").font = {
      name: "Calibri",
      size: 9,
      color: { argb: C.coral },
    };
    ws.getCell("B25").alignment = { wrapText: true };
  }

  // ─── 2. Athlete Snapshot (glamorous + simple) ─────────────
  {
    const ws = wb.addWorksheet("Athlete Snapshot", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: C.sun } },
    });
    setColWidths(ws, [28, 16, 16, 16, 16]);

    mergeTitle(ws, 1, 5, "Your money - plain English", {
      fill: C.ink,
      color: C.foam,
      size: 20,
    });
    ws.getRow(1).height = 40;

    ws.mergeCells("A2:E2");
    ws.getCell("A2").value =
      `Hi ${profile.name.split(" ")[0]}, here is the clean version of your NIL tax plan. Big number first. Details below.`;
    ws.getCell("A2").font = {
      name: "Calibri",
      size: 11,
      italic: true,
      color: { argb: "FF4A5C55" },
    };
    ws.getCell("A2").fill = styleFill(C.soft);
    ws.getRow(2).height = 24;

    // Hero cards row
    const heroes: [string, number | string, string][] = [
      ["You keep (est.)", moneyNum(rec.afterTaxCash), C.mint],
      ["NIL / business income", moneyNum(gross), C.foam],
      ["Our entity pick", ENTITY_LABELS[recommended], C.sun],
    ];

    ws.getRow(4).height = 18;
    ws.getRow(5).height = 32;
    ["A", "C", "E"].forEach((col, i) => {
      const [label, value] = heroes[i];
      const labelCell = ws.getCell(`${col}4`);
      labelCell.value = label;
      labelCell.font = {
        name: "Calibri",
        size: 9,
        bold: true,
        color: { argb: C.muted },
      };
      labelCell.fill = styleFill(C.ink2);
      if (col === "A") ws.mergeCells("A4:B4");
      if (col === "C") ws.mergeCells("C4:D4");

      const valueCell = ws.getCell(`${col}5`);
      if (typeof value === "number") {
        valueCell.value = value;
        valueCell.numFmt = '"$"#,##0';
      } else {
        valueCell.value = value;
      }
      valueCell.font = {
        name: "Calibri",
        bold: true,
        size: col === "A" ? 22 : 14,
        color: { argb: heroes[i][2] === C.mint ? C.mintDeep : C.ink },
      };
      valueCell.fill = styleFill(C.soft);
      valueCell.alignment = { vertical: "middle" };
      if (col === "A") ws.mergeCells("A5:B5");
      if (col === "C") ws.mergeCells("C5:D5");
    });
    ws.getCell("E4").value = heroes[2][0];
    ws.getCell("E4").font = {
      name: "Calibri",
      size: 9,
      bold: true,
      color: { argb: C.muted },
    };
    ws.getCell("E4").fill = styleFill(C.ink2);
    ws.getCell("E5").value = heroes[2][1];
    ws.getCell("E5").font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.ink },
    };
    ws.getCell("E5").fill = styleFill(C.soft);
    ws.getCell("E5").alignment = { wrapText: true, vertical: "middle" };

    // Scoreboard
    ws.getCell("A7").value =
      "How the four options compare (more keep = better)";
    ws.getCell("A7").font = {
      name: "Calibri",
      bold: true,
      size: 13,
      color: { argb: C.ink },
    };
    ws.mergeCells("A7:E7");

    const headers = [
      "Rank",
      "Option",
      "You keep",
      "Tax drag",
      "In plain words",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(8, i + 1);
      cell.value = h;
      cell.font = {
        name: "Calibri",
        bold: true,
        size: 10,
        color: { argb: C.foam },
      };
      cell.fill = styleFill(C.ink);
      cell.border = thinBorder();
      cell.alignment = { vertical: "middle" };
    });
    ws.getRow(8).height = 22;

    const plain: Record<string, string> = {
      sole_prop: "Simplest - you and the business are the same for tax.",
      llc_disregarded: "Same tax as sole prop, plus a liability shield.",
      s_corp: "Salary + owner draws - can cut self-employment tax.",
      c_corp: "Company pays tax, then you may pay again on dividends.",
    };

    ranked.forEach((r, idx) => {
      const row = 9 + idx;
      const isBest = r.entity === recommended;
      const vals = [
        idx + 1,
        r.label,
        moneyNum(r.afterTaxCash),
        r.effectiveRate,
        plain[r.entity] ?? "",
      ];
      vals.forEach((v, i) => {
        const cell = ws.getCell(row, i + 1);
        cell.value = v;
        if (i === 2) cell.numFmt = '"$"#,##0';
        if (i === 3) cell.numFmt = "0.0%";
        cell.font = {
          name: "Calibri",
          size: 11,
          bold: isBest,
          color: { argb: isBest ? C.mintDeep : C.ink },
        };
        cell.fill = styleFill(
          isBest ? "FFD8FFF0" : idx % 2 ? C.rowAlt : C.white,
        );
        cell.border = thinBorder();
        cell.alignment = { vertical: "middle", wrapText: i === 4 };
      });
      ws.getRow(row).height = 28;
    });

    ws.getCell("A14").value = "Why we like this pick";
    ws.getCell("A14").font = {
      name: "Calibri",
      bold: true,
      size: 13,
      color: { argb: C.ink },
    };
    ws.mergeCells("A14:E14");

    recommendationReasons.forEach((reason, i) => {
      const row = 15 + i;
      ws.mergeCells(row, 1, row, 5);
      ws.getCell(row, 1).value = `▸ ${reason}`;
      ws.getCell(row, 1).font = {
        name: "Calibri",
        size: 11,
        color: { argb: "FF24322C" },
      };
      ws.getCell(row, 1).fill = styleFill(i % 2 ? C.soft : C.white);
      ws.getCell(row, 1).alignment = { wrapText: true, vertical: "middle" };
      ws.getRow(row).height = 30;
    });

    const nextRow = 15 + recommendationReasons.length + 1;
    ws.getCell(nextRow, 1).value = "Your next four moves";
    ws.getCell(nextRow, 1).font = {
      name: "Calibri",
      bold: true,
      size: 13,
      color: { argb: C.ink },
    };
    ws.mergeCells(nextRow, 1, nextRow, 5);

    const moves = [
      `1. Confirm tax home state (${state.name}). Residency can change your bill.` +
        (nilLaw ? ` State NIL law status: ${nilStatusShort(nilLaw)}.` : ""),
      "2. Open a bank account just for NIL deposits - keep school life separate.",
      "3. Put quarterly estimated-tax reminders on your calendar (brands rarely withhold).",
      outOfState.length
        ? `4. Track where each deal was earned (${outOfState.map((a) => a.state).join(", ")} in this plan) - you may owe nonresident returns there.`
        : "4. Track where each deal was earned if you leave your home state for appearances.",
      "5. Sit with a CPA/EA before you form an LLC or S-corp - this sheet is a planning map, not a filing.",
    ];
    moves.forEach((m, i) => {
      const row = nextRow + 1 + i;
      ws.mergeCells(row, 1, row, 5);
      ws.getCell(row, 1).value = m;
      ws.getCell(row, 1).font = { name: "Calibri", size: 11 };
      ws.getCell(row, 1).fill = styleFill(C.soft);
      ws.getCell(row, 1).border = thinBorder();
      ws.getRow(row).height = 26;
    });
  }

  // ─── 3. Entity Scoreboard ─────────────────────────────────
  {
    const ws = wb.addWorksheet("Entity Scoreboard", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: C.mintDeep } },
    });
    setColWidths(ws, [28, 16, 16, 16, 16]);

    mergeTitle(ws, 1, 5, "Side-by-side entity scoreboard", {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    const metrics: {
      label: string;
      get: (i: number) => number | string;
      fmt?: string;
    }[] = [
      {
        label: "Gross income",
        get: (i) => moneyNum(results[i].grossIncome),
        fmt: '"$"#,##0',
      },
      {
        label: "Business deductions",
        get: (i) => moneyNum(results[i].businessDeductions),
        fmt: '"$"#,##0',
      },
      {
        label: "Depreciation",
        get: (i) => moneyNum(results[i].depreciation),
        fmt: '"$"#,##0',
      },
      {
        label: "Net business income",
        get: (i) => moneyNum(results[i].netBusinessIncome),
        fmt: '"$"#,##0',
      },
      {
        label: "Reasonable salary",
        get: (i) => moneyNum(results[i].reasonableSalary),
        fmt: '"$"#,##0',
      },
      {
        label: "Self-employment tax",
        get: (i) => moneyNum(results[i].selfEmploymentTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Employer payroll tax",
        get: (i) => moneyNum(results[i].employerPayrollTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Employee payroll tax",
        get: (i) => moneyNum(results[i].employeePayrollTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Pass-through income",
        get: (i) => moneyNum(results[i].passThroughIncome),
        fmt: '"$"#,##0',
      },
      {
        label: "Corporate taxable income",
        get: (i) => moneyNum(results[i].corporateTaxableIncome),
        fmt: '"$"#,##0',
      },
      {
        label: "Corporate tax (fed + state)",
        get: (i) => moneyNum(results[i].corporateTax),
        fmt: '"$"#,##0',
      },
      {
        label: "  of which state corporate tax",
        get: (i) => moneyNum(results[i].stateCorporateTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Dividends / distributions",
        get: (i) => moneyNum(results[i].dividends),
        fmt: '"$"#,##0',
      },
      {
        label: "Retained earnings (year 1)",
        get: (i) => moneyNum(results[i].retainedEarnings),
        fmt: '"$"#,##0',
      },
      {
        label: "QBI deduction",
        get: (i) => moneyNum(results[i].qbiDeduction),
        fmt: '"$"#,##0',
      },
      {
        label: "Federal income tax",
        get: (i) => moneyNum(results[i].federalIncomeTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Additional Medicare",
        get: (i) => moneyNum(results[i].additionalMedicareTax),
        fmt: '"$"#,##0',
      },
      { label: "NIIT", get: (i) => moneyNum(results[i].niit), fmt: '"$"#,##0' },
      {
        label: "State income tax (NIL-attributable)",
        get: (i) => moneyNum(results[i].stateIncomeTax),
        fmt: '"$"#,##0',
      },
      {
        label: "Total tax (NIL-focused)",
        get: (i) => moneyNum(results[i].totalTax),
        fmt: '"$"#,##0',
      },
      {
        label: "AFTER-TAX CASH",
        get: (i) => moneyNum(results[i].afterTaxCash),
        fmt: '"$"#,##0',
      },
      {
        label: "Effective rate",
        get: (i) => results[i].effectiveRate,
        fmt: "0.0%",
      },
    ];

    // Header row
    ws.getCell(3, 1).value = "Metric";
    ws.getCell(3, 1).font = {
      name: "Calibri",
      bold: true,
      color: { argb: C.foam },
    };
    ws.getCell(3, 1).fill = styleFill(C.ink);
    results.forEach((r, i) => {
      const cell = ws.getCell(3, i + 2);
      cell.value = r.label;
      cell.font = {
        name: "Calibri",
        bold: true,
        size: 10,
        color: { argb: r.entity === recommended ? C.mint : C.foam },
      };
      cell.fill = styleFill(C.ink);
      cell.alignment = {
        wrapText: true,
        horizontal: "center",
        vertical: "middle",
      };
      cell.border = thinBorder();
    });
    ws.getRow(3).height = 32;

    metrics.forEach((m, mi) => {
      const row = 4 + mi;
      const isCash = m.label === "AFTER-TAX CASH";
      const labelCell = ws.getCell(row, 1);
      labelCell.value = m.label;
      labelCell.font = {
        name: "Calibri",
        bold: isCash,
        size: isCash ? 12 : 10,
        color: { argb: isCash ? C.ink : "FF33443C" },
      };
      labelCell.fill = styleFill(isCash ? C.mint : mi % 2 ? C.rowAlt : C.white);
      labelCell.border = thinBorder();

      results.forEach((r, i) => {
        const cell = ws.getCell(row, i + 2);
        cell.value = m.get(i);
        if (m.fmt) cell.numFmt = m.fmt;
        const best = isCash && r.entity === recommended;
        cell.font = {
          name: "Calibri",
          bold: isCash || best,
          size: isCash ? 12 : 10,
          color: { argb: best ? C.mintDeep : C.ink },
        };
        cell.fill = styleFill(
          isCash
            ? best
              ? "FFD8FFF0"
              : "FFE6F7F0"
            : mi % 2
              ? C.rowAlt
              : C.white,
        );
        cell.border = thinBorder();
        cell.alignment = { horizontal: "right" };
      });
      if (isCash) ws.getRow(row).height = 24;
    });
  }

  // ─── 4. Advisor Workpapers ────────────────────────────────
  {
    const ws = wb.addWorksheet("Advisor Workpapers", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: "FF4A6FA5" } },
    });
    setColWidths(ws, [32, 42, 18, 18]);

    mergeTitle(ws, 1, 4, "Advisor workpapers - build-up & forms", {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    let row = 3;
    results.forEach((r) => {
      ws.mergeCells(row, 1, row, 4);
      const head = ws.getCell(row, 1);
      head.value = `${r.label}${r.entity === recommended ? " ★ RECOMMENDED" : ""}`;
      head.font = {
        name: "Calibri",
        bold: true,
        size: 12,
        color: { argb: r.entity === recommended ? C.ink : C.foam },
      };
      head.fill = styleFill(r.entity === recommended ? C.mint : C.panel);
      ws.getRow(row).height = 24;
      row += 1;

      const lines: [string, string | number][] = [
        ["Gross income", moneyNum(r.grossIncome)],
        ["Net business income", moneyNum(r.netBusinessIncome)],
        ["Reasonable salary", moneyNum(r.reasonableSalary)],
        ["SE tax", moneyNum(r.selfEmploymentTax)],
        ["Employer FICA", moneyNum(r.employerPayrollTax)],
        ["Employee FICA", moneyNum(r.employeePayrollTax)],
        ["Corporate tax (fed + state)", moneyNum(r.corporateTax)],
        ["State corporate tax", moneyNum(r.stateCorporateTax)],
        ["QBI deduction", moneyNum(r.qbiDeduction)],
        ["Federal income tax", moneyNum(r.federalIncomeTax)],
        ["State income tax (NIL-attributable)", moneyNum(r.stateIncomeTax)],
        ["Retained earnings", moneyNum(r.retainedEarnings)],
        ["Total tax (NIL-focused)", moneyNum(r.totalTax)],
        ["After-tax cash", moneyNum(r.afterTaxCash)],
        ["Effective rate", r.effectiveRate],
        ["Forms", r.forms.join(" · ")],
      ];

      lines.forEach(([label, value], i) => {
        ws.getCell(row, 1).value = label;
        ws.getCell(row, 1).font = {
          name: "Calibri",
          size: 10,
          color: { argb: C.muted },
        };
        ws.getCell(row, 1).fill = styleFill(i % 2 ? C.soft : C.white);
        ws.mergeCells(row, 2, row, 4);
        const v = ws.getCell(row, 2);
        v.value = value;
        if (typeof value === "number" && label !== "Effective rate") {
          v.numFmt = '"$"#,##0';
        }
        if (label === "Effective rate") v.numFmt = "0.0%";
        v.font = {
          name: "Calibri",
          size: label === "Forms" ? 9 : 10,
          bold: label.startsWith("After-tax"),
        };
        v.fill = styleFill(i % 2 ? C.soft : C.white);
        v.alignment = { wrapText: true };
        if (label === "Forms") ws.getRow(row).height = 36;
        row += 1;
      });

      r.highlights.forEach((h) => {
        ws.mergeCells(row, 1, row, 4);
        ws.getCell(row, 1).value = `- ${h}`;
        ws.getCell(row, 1).font = {
          name: "Calibri",
          size: 9,
          italic: true,
          color: { argb: "FF4A5C55" },
        };
        row += 1;
      });
      row += 1;
    });
  }

  // ─── 5. Fact Pattern ──────────────────────────────────────
  {
    const ws = wb.addWorksheet("Fact Pattern", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: C.coral } },
    });
    setColWidths(ws, [36, 18, 14, 14, 24]);

    mergeTitle(ws, 1, 5, "Client fact pattern (inputs)", {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    const meta: [string, string | number][] = [
      ["Athlete", profile.name],
      ["Sport", profile.sport || "-"],
      ["Age", profile.age],
      ["School", profile.school || "-"],
      ["Home state", profile.homeState],
      ["School state", profile.schoolState],
      ["Tax residency", `${profile.taxResidencyState} - ${state.name}`],
      ["Filing status", profile.filingStatus.toUpperCase()],
      ["Spouse wages", moneyNum(profile.spouseWages)],
      ["Other wages", moneyNum(profile.otherWages)],
      ["Tax year", profile.taxYear],
      ["Distribution rate", profile.distributionRate],
      ["Salary % of gross", profile.salaryPercentOfGross],
      [
        "S-corp salary % override",
        profile.salaryPercentByEntity?.s_corp ?? "-",
      ],
      [
        "C-corp salary % override",
        profile.salaryPercentByEntity?.c_corp ?? "-",
      ],
      ["Depreciation method", profile.depreciationMethod],
      ["Year-1 cash need", moneyNum(goals.shortTermCashNeed)],
      ["Planning horizon (years)", goals.horizonYears],
      ["Optimize for", priorityLabel],
      [
        "Athletics treated as SSTB (§199A)",
        nilRules.athleteSstb ? "Yes" : "No",
      ],
      [
        "Multi-state NIL deals",
        outOfState.length
          ? outOfState
              .map(
                (a) =>
                  `${a.state} ${ACTIVITY_LABEL[a.activity ?? "appearance"]} ${moneyNum(a.amount)}`,
              )
              .join("; ")
          : "None",
      ],
      [
        "Merch sales tax / nexus",
        (() => {
          const merchTax = estimateMerchSalesTax(nilRules.merchSalesByState ?? []);
          if (!merchTax.rows.length) return "None entered";
          const flagged = merchTax.rows.filter((f) => f.flagged);
          const flagPart = flagged.length
            ? flagged
                .map(
                  (f) =>
                    `${f.state} (sales ${moneyNum(f.sales)}, txns ${f.transactions}, est. tax ${moneyNum(f.estimatedTax)})`,
                )
                .join("; ")
            : "none flagged";
          return `Est. tax all ${moneyNum(merchTax.estimatedTaxAll)}; nexus-flagged ${moneyNum(merchTax.estimatedTaxIfNexus)}; ${flagPart}`;
        })(),
      ],
      ["Scenario", profile.scenarioId ?? "custom"],
      ["Variant", profile.scenarioVariant ?? "-"],
    ];

    meta.forEach(([k, v], i) => {
      const row = 3 + i;
      ws.getCell(row, 1).value = k;
      ws.getCell(row, 1).font = {
        name: "Calibri",
        size: 10,
        color: { argb: C.muted },
      };
      ws.getCell(row, 1).fill = styleFill(i % 2 ? C.rowAlt : C.white);
      ws.getCell(row, 2).value = v;
      if (
        typeof v === "number" &&
        (k.includes("wage") ||
          (k.includes("Salary") === false &&
            k.includes("%") === false &&
            k !== "Age" &&
            k !== "Tax year"))
      ) {
        if (k.includes("wage") || k.includes("Wages"))
          ws.getCell(row, 2).numFmt = '"$"#,##0';
      }
      if (k.includes("rate") || k.includes("%")) {
        if (typeof v === "number") ws.getCell(row, 2).numFmt = "0%";
      }
      if (k.includes("wage") && typeof v === "number")
        ws.getCell(row, 2).numFmt = '"$"#,##0';
      ws.getCell(row, 2).font = { name: "Calibri", bold: true, size: 11 };
      ws.getCell(row, 2).fill = styleFill(i % 2 ? C.rowAlt : C.white);
    });

    let row = 3 + meta.length + 2;
    ws.getCell(row, 1).value = "Income lines";
    ws.getCell(row, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.foam },
    };
    ws.getCell(row, 1).fill = styleFill(C.ink);
    ws.mergeCells(row, 1, row, 3);
    ["Label", "Amount", "Non-cash?"].forEach((h, i) => {
      const cell = ws.getCell(row + 1, i + 1);
      cell.value = h;
      cell.font = {
        name: "Calibri",
        bold: true,
        size: 10,
        color: { argb: C.ink },
      };
      cell.fill = styleFill(C.mint);
    });
    row += 2;
    profile.incomes.forEach((inc, i) => {
      ws.getCell(row, 1).value = inc.label;
      ws.getCell(row, 2).value = moneyNum(inc.amount);
      ws.getCell(row, 2).numFmt = '"$"#,##0';
      ws.getCell(row, 3).value = inc.isNonCash ? "Yes (FMV)" : "Cash";
      [1, 2, 3].forEach((c) => {
        ws.getCell(row, c).fill = styleFill(i % 2 ? C.soft : C.white);
        ws.getCell(row, c).border = thinBorder();
      });
      row += 1;
    });
    ws.getCell(row, 1).value = "Total income";
    ws.getCell(row, 1).font = { bold: true };
    ws.getCell(row, 2).value = moneyNum(gross);
    ws.getCell(row, 2).numFmt = '"$"#,##0';
    ws.getCell(row, 2).font = { bold: true, color: { argb: C.mintDeep } };
    row += 2;

    ws.getCell(row, 1).value = "Expenses";
    ws.getCell(row, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.foam },
    };
    ws.getCell(row, 1).fill = styleFill(C.ink);
    ws.mergeCells(row, 1, row, 2);
    row += 1;
    ["Label", "Amount"].forEach((h, i) => {
      const cell = ws.getCell(row, i + 1);
      cell.value = h;
      cell.font = { name: "Calibri", bold: true, size: 10 };
      cell.fill = styleFill(C.sun);
    });
    row += 1;
    profile.expenses.forEach((exp, i) => {
      ws.getCell(row, 1).value = exp.label;
      ws.getCell(row, 2).value = moneyNum(exp.amount);
      ws.getCell(row, 2).numFmt = '"$"#,##0';
      [1, 2].forEach((c) => {
        ws.getCell(row, c).fill = styleFill(i % 2 ? C.soft : C.white);
        ws.getCell(row, c).border = thinBorder();
      });
      row += 1;
    });
    ws.getCell(row, 1).value = "Total expenses";
    ws.getCell(row, 1).font = { bold: true };
    ws.getCell(row, 2).value = moneyNum(expenseTotal);
    ws.getCell(row, 2).numFmt = '"$"#,##0';
    ws.getCell(row, 2).font = { bold: true };
    row += 2;

    if (profile.assets.length) {
      ws.getCell(row, 1).value = "Depreciable assets";
      ws.getCell(row, 1).font = {
        name: "Calibri",
        bold: true,
        size: 12,
        color: { argb: C.foam },
      };
      ws.getCell(row, 1).fill = styleFill(C.ink);
      ws.mergeCells(row, 1, row, 4);
      row += 1;
      ["Label", "Cost", "Recovery yrs", "Placed in service"].forEach((h, i) => {
        const cell = ws.getCell(row, i + 1);
        cell.value = h;
        cell.font = { bold: true, size: 10 };
        cell.fill = styleFill(C.mint);
      });
      row += 1;
      profile.assets.forEach((a, i) => {
        ws.getCell(row, 1).value = a.label;
        ws.getCell(row, 2).value = moneyNum(a.cost);
        ws.getCell(row, 2).numFmt = '"$"#,##0';
        ws.getCell(row, 3).value = a.recoveryYears;
        ws.getCell(row, 4).value = a.placedInServiceYear;
        [1, 2, 3, 4].forEach((c) => {
          ws.getCell(row, c).fill = styleFill(i % 2 ? C.soft : C.white);
          ws.getCell(row, c).border = thinBorder();
        });
        row += 1;
      });
      row += 1;
    }

    if (profile.notes) {
      ws.getCell(row, 1).value = "Advisor notes";
      ws.getCell(row, 1).font = { bold: true, color: { argb: C.foam } };
      ws.getCell(row, 1).fill = styleFill(C.ink);
      ws.mergeCells(row, 1, row, 5);
      row += 1;
      ws.mergeCells(row, 1, row, 5);
      ws.getCell(row, 1).value = profile.notes;
      ws.getCell(row, 1).alignment = { wrapText: true };
      ws.getRow(row).height = 48;
    }
  }

  // ─── 6. Multi-year projection ──────────────────────────────
  {
    const ws = wb.addWorksheet("Multi-Year", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: "FF6B8AE6" } },
    });
    setColWidths(ws, [22, 16, 16, 16, 16]);

    mergeTitle(ws, 1, 5, `Multi-year projection (${goals.horizonYears} years)`, {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    ws.mergeCells("A2:E2");
    ws.getCell("A2").value =
      `Same deal flow each year. Optimize for: ${priorityLabel}. Year-1 cash need: $${moneyNum(goals.shortTermCashNeed).toLocaleString("en-US")}.`;
    ws.getCell("A2").font = {
      name: "Calibri",
      size: 10,
      italic: true,
      color: { argb: "FF4A5C55" },
    };
    ws.getCell("A2").fill = styleFill(C.soft);

    const headers = ["Year / total", ...results.map((r) => r.label)];
    headers.forEach((h, i) => {
      const cell = ws.getCell(4, i + 1);
      cell.value = h;
      cell.font = {
        name: "Calibri",
        bold: true,
        size: 10,
        color: { argb: C.foam },
      };
      cell.fill = styleFill(C.ink);
      cell.border = thinBorder();
    });

    projection.forEach((yr, yi) => {
      const row = 5 + yi;
      ws.getCell(row, 1).value =
        `${yr.year} · plan year ${yi + 1}${yr.usesProxyTables ? " (proxy tables)" : ""}`;
      results.forEach((r, i) => {
        const cell = ws.getCell(row, i + 2);
        cell.value = moneyNum(yr.afterTaxCash[r.entity]);
        cell.numFmt = '"$"#,##0';
        cell.fill = styleFill(yi % 2 ? C.rowAlt : C.white);
        cell.border = thinBorder();
        if (r.entity === recommended) {
          cell.font = { name: "Calibri", bold: true, color: { argb: C.mintDeep } };
        }
      });
      ws.getCell(row, 1).fill = styleFill(yi % 2 ? C.rowAlt : C.white);
      ws.getCell(row, 1).border = thinBorder();
    });

    const cashRow = 5 + projection.length + 1;
    ws.getCell(cashRow, 1).value = "Cumulative after-tax cash";
    ws.getCell(cashRow, 1).font = { bold: true };
    results.forEach((r, i) => {
      const cell = ws.getCell(cashRow, i + 2);
      cell.value = moneyNum(cumulativeAfterTaxCash[r.entity]);
      cell.numFmt = '"$"#,##0';
      cell.font = { bold: true };
      cell.fill = styleFill(C.soft);
      cell.border = thinBorder();
    });
    ws.getCell(cashRow, 1).fill = styleFill(C.soft);
    ws.getCell(cashRow, 1).border = thinBorder();

    const wealthRow = cashRow + 1;
    ws.getCell(wealthRow, 1).value = "Cumulative wealth (cash + retained)";
    ws.getCell(wealthRow, 1).font = { bold: true };
    results.forEach((r, i) => {
      const cell = ws.getCell(wealthRow, i + 2);
      cell.value = moneyNum(cumulativeWealth[r.entity]);
      cell.numFmt = '"$"#,##0';
      cell.font = { bold: true };
      cell.fill = styleFill(C.mint);
      cell.border = thinBorder();
    });
    ws.getCell(wealthRow, 1).fill = styleFill(C.mint);
    ws.getCell(wealthRow, 1).border = thinBorder();

    const fitRow = wealthRow + 2;
    ws.getCell(fitRow, 1).value = "Year-1 cash need coverage";
    ws.getCell(fitRow, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.foam },
    };
    ws.getCell(fitRow, 1).fill = styleFill(C.ink);
    ws.mergeCells(fitRow, 1, fitRow, 5);
    results.forEach((r, i) => {
      const row = fitRow + 1 + i;
      const covers = goalFit.entitiesMeetingNeed.includes(r.entity);
      ws.getCell(row, 1).value = r.label;
      ws.getCell(row, 2).value = moneyNum(goalFit.yearOneCoverage[r.entity]);
      ws.getCell(row, 2).numFmt = '"$"#,##0';
      ws.getCell(row, 3).value =
        goals.shortTermCashNeed <= 0
          ? "No cash need set"
          : covers
            ? "Covers need"
            : "Short of need";
      ws.getCell(row, 3).font = {
        color: { argb: covers || goals.shortTermCashNeed <= 0 ? C.mintDeep : C.coral },
        bold: true,
      };
    });
  }

  // ─── 7. State tax & NIL law ────────────────────────────────
  {
    const ws = wb.addWorksheet("State & NIL Law", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: "FF2A9D8F" } },
    });
    setColWidths(ws, [34, 56]);

    mergeTitle(ws, 1, 2, `State tax & NIL law - ${state.name}`, {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    const taxRows: [string, string][] = [
      ["Tax residency", `${state.name} (${state.code})`],
      ["Individual tax structure", state.structureLabel],
      [
        "Top individual rate",
        state.hasIncomeTax
          ? `${(state.individualRate * 100).toFixed(2)}%`
          : "No wage income tax",
      ],
      [
        "Standard deduction (single / married)",
        `$${moneyNum(state.deductionSingle).toLocaleString("en-US")} / $${moneyNum(state.deductionMarried).toLocaleString("en-US")}`,
      ],
      [
        "Local income tax (statewide avg)",
        state.localAvgPctOfAgi > 0
          ? `${state.localAvgPctOfAgi}% of AGI`
          : "None modeled",
      ],
      [
        "Corporate income tax (top)",
        state.corporateTopRate > 0
          ? `${(state.corporateTopRate * 100).toFixed(2)}%`
          : "None / not a corporate income tax state",
      ],
      ["Corporate note", state.corporateNote || "—"],
      ["Business tax not modeled", state.entityTaxNote || "—"],
      ["Taxes nonresident NIL income", state.taxesNonresidentIncome ? "Yes" : "No"],
      ["State tax notes", state.notes],
      ["State tax data as of", STATE_DATA_AS_OF],
      ["State tax source", state.sourceUrl],
    ];

    let row = 3;
    ws.getCell(row, 1).value = "State income & business tax";
    ws.getCell(row, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.foam },
    };
    ws.getCell(row, 1).fill = styleFill(C.ink);
    ws.mergeCells(row, 1, row, 2);
    row += 1;
    taxRows.forEach(([k, v], i) => {
      ws.getCell(row, 1).value = k;
      ws.getCell(row, 1).font = {
        name: "Calibri",
        size: 10,
        color: { argb: C.muted },
      };
      ws.getCell(row, 2).value = v;
      ws.getCell(row, 2).alignment = { wrapText: true };
      ws.getCell(row, 1).fill = styleFill(i % 2 ? C.rowAlt : C.white);
      ws.getCell(row, 2).fill = styleFill(i % 2 ? C.rowAlt : C.white);
      ws.getRow(row).height = v.length > 80 ? 48 : 22;
      row += 1;
    });

    row += 1;
    ws.getCell(row, 1).value = "State NIL law";
    ws.getCell(row, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.foam },
    };
    ws.getCell(row, 1).fill = styleFill(C.ink);
    ws.mergeCells(row, 1, row, 2);
    row += 1;

    const lawRows: [string, string][] = nilLaw
      ? [
          ["Status", STATUS_LABEL[nilLaw.status]],
          ["School pay", SCHOOL_PAY_LABEL[nilLaw.schoolPay]],
          ["Citation", nilLaw.citation || "—"],
          ["Summary", nilLaw.summary],
          [
            "Verification",
            nilLaw.verification === "primary"
              ? "Checked against the legislature or official text"
              : nilLaw.verification === "cross_checked"
                ? "Two trackers agree"
                : `Sources disagree${nilLaw.conflictNote ? `: ${nilLaw.conflictNote}` : ""}`,
          ],
          ["Tax note (not modeled)", nilLaw.taxNote || "—"],
          ["NIL law summaries as of", NIL_LAWS_AS_OF],
        ]
      : [["Status", "No NIL law summary for this state"]];

    lawRows.forEach(([k, v], i) => {
      ws.getCell(row, 1).value = k;
      ws.getCell(row, 1).font = {
        name: "Calibri",
        size: 10,
        color: { argb: C.muted },
      };
      ws.getCell(row, 2).value = v;
      ws.getCell(row, 2).alignment = { wrapText: true };
      ws.getCell(row, 1).fill = styleFill(i % 2 ? C.soft : C.white);
      ws.getCell(row, 2).fill = styleFill(i % 2 ? C.soft : C.white);
      ws.getRow(row).height = v.length > 80 ? 60 : 22;
      row += 1;
    });

    row += 1;
    ws.getCell(row, 1).value = "Federal NIL bill watch";
    ws.getCell(row, 1).font = {
      name: "Calibri",
      bold: true,
      size: 12,
      color: { argb: C.ink },
    };
    ws.getCell(row, 1).fill = styleFill(C.sun);
    ws.mergeCells(row, 1, row, 2);
    row += 1;
    ws.mergeCells(row, 1, row, 2);
    ws.getCell(row, 1).value =
      `${FEDERAL_NIL_BILL.name}. ${FEDERAL_NIL_BILL.status} ${FEDERAL_NIL_BILL.effect}`;
    ws.getCell(row, 1).alignment = { wrapText: true };
    ws.getRow(row).height = 56;

    if (outOfState.length) {
      row += 2;
      ws.getCell(row, 1).value = "Multi-state NIL deals in this plan";
      ws.getCell(row, 1).font = {
        name: "Calibri",
        bold: true,
        size: 12,
        color: { argb: C.foam },
      };
      ws.getCell(row, 1).fill = styleFill(C.ink);
      ws.mergeCells(row, 1, row, 2);
      row += 1;
      outOfState.forEach((a, i) => {
        const other = getState(a.state);
        const activity = a.activity ?? "appearance";
        ws.getCell(row, 1).value =
          `${other.name} (${a.state}) · ${ACTIVITY_LABEL[activity]}`;
        ws.getCell(row, 2).value =
          `$${moneyNum(a.amount).toLocaleString("en-US")} tagged here` +
          (activity === "appearance" || activity === "social_ads"
            ? other.taxesNonresidentIncome
              ? " · nonresident income tax may apply"
              : " · no wage income tax"
            : activity === "licensing"
              ? " · licensing usually follows residence (income tax)"
              : " · merch: check sales-tax nexus separately");
        ws.getCell(row, 1).fill = styleFill(i % 2 ? C.rowAlt : C.white);
        ws.getCell(row, 2).fill = styleFill(i % 2 ? C.rowAlt : C.white);
        row += 1;
      });
    }

    const merchTax = estimateMerchSalesTax(nilRules.merchSalesByState ?? []);
    if (merchTax.rows.length) {
      row += 2;
      ws.getCell(row, 1).value = "Merch sales-tax calculator (educational)";
      ws.getCell(row, 1).font = {
        name: "Calibri",
        bold: true,
        size: 12,
        color: { argb: C.foam },
      };
      ws.getCell(row, 1).fill = styleFill(C.ink);
      ws.mergeCells(row, 1, row, 2);
      row += 1;
      ws.mergeCells(row, 1, row, 2);
      ws.getCell(row, 1).value =
        `Tax Foundation combined state + avg local rates as of ${SALES_TAX_RATES_AS_OF}. Nexus flags use ~$${COMMON_NEXUS_SALES.toLocaleString("en-US")} sales and/or ${COMMON_NEXUS_TRANSACTIONS} transactions. Marketplace facilitators may already collect.`;
      ws.getCell(row, 1).alignment = { wrapText: true };
      row += 1;
      merchTax.rows.forEach((f, i) => {
        const other = getState(f.state);
        ws.getCell(row, 1).value = `${other.name} (${f.state})`;
        ws.getCell(row, 2).value =
          `Sales $${moneyNum(f.sales).toLocaleString("en-US")} · ${f.transactions} txns · rate ${(f.rate * 100).toFixed(2)}% · est. tax $${moneyNum(f.estimatedTax).toLocaleString("en-US")}${f.flagged ? " · possible nexus" : ""}`;
        ws.getCell(row, 1).fill = styleFill(i % 2 ? C.rowAlt : C.white);
        ws.getCell(row, 2).fill = styleFill(i % 2 ? C.rowAlt : C.white);
        row += 1;
      });
      ws.getCell(row, 1).value = "Est. sales tax — all destinations";
      ws.getCell(row, 2).value = moneyNum(merchTax.estimatedTaxAll);
      row += 1;
      ws.getCell(row, 1).value = "Est. sales tax — nexus-flagged only";
      ws.getCell(row, 2).value = moneyNum(merchTax.estimatedTaxIfNexus);
      row += 1;
    }
  }

  // ─── 8. Recommendations ───────────────────────────────────
  {
    const ws = wb.addWorksheet("Plan & Tips", {
      views: [{ showGridLines: false }],
      properties: { tabColor: { argb: C.sun } },
    });
    setColWidths(ws, [80]);

    mergeTitle(ws, 1, 1, "Recommendations, tips & cautions", {
      fill: C.ink,
      color: C.foam,
      size: 18,
    });
    ws.getRow(1).height = 34;

    let row = 3;
    const goalItems = [
      `Year-1 cash need: $${moneyNum(goals.shortTermCashNeed).toLocaleString("en-US")}` +
        (goals.shortTermCashNeed > 0
          ? goalFit.entitiesMeetingNeed.includes(recommended)
            ? ` · recommended structure covers it with $${moneyNum(goalFit.yearOneCoverage[recommended]).toLocaleString("en-US")} to spare`
            : " · recommended structure does not cover it in year 1"
          : " (none set)"),
      `Planning horizon: ${goals.horizonYears} year(s); optimize for ${priorityLabel}.`,
      `Cumulative after-tax cash over the horizon (${ENTITY_LABELS[recommended]}): $${moneyNum(cumulativeAfterTaxCash[recommended]).toLocaleString("en-US")}.`,
    ];
    const nilItems = [
      `Athletics SSTB for §199A: ${nilRules.athleteSstb ? "Yes" : "No"}.`,
      outOfState.length
        ? `Multi-state deals: ${outOfState.map((a) => `${a.state} ${ACTIVITY_LABEL[a.activity ?? "appearance"]} $${moneyNum(a.amount).toLocaleString("en-US")}`).join("; ")}.`
        : "No multi-state deals entered.",
      `State NIL law (${state.name}): ${nilStatusShort(nilLaw)}.` +
        (nilLaw?.taxNote ? ` ${nilLaw.taxNote}` : ""),
    ];
    const blocks: { title: string; color: string; items: string[] }[] = [
      {
        title: `Recommended: ${ENTITY_LABELS[recommended]}`,
        color: C.mint,
        items: recommendationReasons,
      },
      { title: "Goals & multi-year", color: C.mint, items: goalItems },
      { title: "NIL rules in this plan", color: C.sun, items: nilItems },
      { title: "Planning tips", color: C.sun, items: planningTips },
      {
        title: "Warnings / limits of the model",
        color: C.coral,
        items: warnings,
      },
      {
        title: "State tax note",
        color: C.muted,
        items: [
          state.notes,
          state.entityTaxNote
            ? `Not modeled: ${state.entityTaxNote}`
            : "No extra entity-level tax flagged beyond the modeled rates.",
          `Rules as of ${STATE_DATA_AS_OF}. Details are on the State & NIL Law tab.`,
        ],
      },
    ];

    for (const block of blocks) {
      ws.getCell(row, 1).value = block.title;
      ws.getCell(row, 1).font = {
        name: "Calibri",
        bold: true,
        size: 12,
        color: { argb: C.ink },
      };
      ws.getCell(row, 1).fill = styleFill(block.color);
      ws.getRow(row).height = 24;
      row += 1;
      block.items.forEach((item, i) => {
        ws.getCell(row, 1).value = `• ${item}`;
        ws.getCell(row, 1).font = { name: "Calibri", size: 11 };
        ws.getCell(row, 1).fill = styleFill(i % 2 ? C.soft : C.white);
        ws.getCell(row, 1).alignment = { wrapText: true, vertical: "top" };
        ws.getRow(row).height = Math.min(72, 28 + Math.floor(item.length / 60) * 12);
        row += 1;
      });
      row += 1;
    }
  }

  return wb;
}

export async function downloadNilWorkbook(
  comparison: ComparisonResult,
  mode: ViewMode,
) {
  const wb = await buildNilWorkbook(comparison, mode);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const suffix = mode === "athlete" ? "athlete" : "advisor";
  saveAs(
    blob,
    `NIL-${slug(comparison.profile.name)}-${suffix}-${comparison.profile.taxYear}.xlsx`,
  );
}
