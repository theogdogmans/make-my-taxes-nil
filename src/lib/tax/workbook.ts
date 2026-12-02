import ExcelJS from "exceljs";
import { BUILT_IN_TAX_CONSTANTS, type TaxConstants } from "./constants";
import {
  BUILT_IN_TAX_YEARS,
  type SupportedTaxYear,
  type TaxYearParams,
} from "./tax-years";
import {
  STATE_TAX_2026,
  type Bracket,
  type StateTaxRecord,
} from "./data/state-tax-2026";
import type { FilingStatus } from "../types";

/**
 * NIL-Tax-Logic.xlsx: the editable tax tables for the desktop app.
 * buildTaxWorkbook writes the built-in tables to a workbook.
 * loadTaxWorkbook reads an edited workbook back into the same shape.
 */

export const TAX_WORKBOOK_FILE = "NIL-Tax-Logic.xlsx";

export interface TaxTables {
  years: Record<SupportedTaxYear, TaxYearParams>;
  states: StateTaxRecord[];
  constants: TaxConstants;
}

export const BUILT_IN_TABLES: TaxTables = {
  years: BUILT_IN_TAX_YEARS,
  states: [...STATE_TAX_2026],
  constants: BUILT_IN_TAX_CONSTANTS,
};

const SHEET = {
  readme: "README",
  federal: "Federal",
  brackets: "Brackets",
  rates: "Rates",
  macrs: "MACRS",
  states: "States",
  stateBrackets: "State Brackets",
} as const;

const YEARS: SupportedTaxYear[] = [2025, 2026];
const STATUSES: FilingStatus[] = ["single", "mfs", "mfj", "hoh"];
/** Federal Year sheet: column B holds 2025 and column C holds 2026. */
const FEDERAL_YEAR_COLUMN: Record<number, number> = { 2025: 2, 2026: 3 };

const FED_SCALARS = [
  "socialSecurityWageBase",
  "section179Limit",
  "section179Phaseout",
  "bonusDepreciationRate",
] as const;
const FED_BY_STATUS = ["standardDeduction", "qbiThreshold", "qbiPhaseInRange"] as const;

const FED_NOTES: Record<string, string> = {
  socialSecurityWageBase: "Social Security wage base (caps the 12.4% SE tax)",
  section179Limit: "Section 179 expensing limit",
  section179Phaseout: "Section 179 phase-out start (property placed in service)",
  bonusDepreciationRate: "Bonus depreciation rate (1 = 100%)",
  standardDeduction: "Standard deduction by filing status",
  qbiThreshold: "QBI (section 199A) phase-out threshold by filing status",
  qbiPhaseInRange: "QBI phase-in range width by filing status",
};

const RATE_SCALARS = [
  "seSocialSecurityRate",
  "seMedicareRate",
  "seCombinedRate",
  "seTaxablePercent",
  "ficaEmployeeRate",
  "ficaEmployerRate",
  "additionalMedicareRate",
  "corpTaxRate",
  "niitRate",
  "qbiRate",
] as const;
const RATE_BY_STATUS = ["additionalMedicareThreshold", "niitThreshold"] as const;

const RATE_NOTES: Record<string, string> = {
  seSocialSecurityRate: "Self-employment Social Security rate (0.124 = 12.4%)",
  seMedicareRate: "Self-employment Medicare rate (0.029 = 2.9%)",
  seCombinedRate: "Combined SE rate, keep equal to Social Security plus Medicare",
  seTaxablePercent: "Share of net SE profit that is taxed (0.9235 = 92.35%)",
  ficaEmployeeRate: "Employee FICA rate on salary (0.0765 = 7.65%)",
  ficaEmployerRate: "Employer FICA rate on salary (0.0765 = 7.65%)",
  additionalMedicareRate: "Additional Medicare tax rate (0.009 = 0.9%)",
  corpTaxRate: "Federal corporate income tax rate (0.21 = 21%)",
  niitRate: "Net investment income tax rate (0.038 = 3.8%)",
  qbiRate: "Qualified business income deduction rate (0.2 = 20%)",
  additionalMedicareThreshold: "Additional Medicare tax threshold by filing status",
  niitThreshold: "NIIT threshold by filing status",
};

const TABLE_NAMES = STATUSES.flatMap((s) => [`ordinary.${s}`, `qualified.${s}`]);

function federalKeys(): string[] {
  return [
    ...FED_SCALARS,
    ...FED_BY_STATUS.flatMap((k) => STATUSES.map((s) => `${k}.${s}`)),
  ];
}

function rateKeys(): string[] {
  return [
    ...RATE_SCALARS,
    ...RATE_BY_STATUS.flatMap((k) => STATUSES.map((s) => `${k}.${s}`)),
  ];
}

/** Reads "group" or "group.status" from a table of values. */
function getPath(target: object, key: string): number {
  const [group, status] = key.split(".");
  const record = target as Record<string, unknown>;
  return status
    ? (record[group] as Record<string, number>)[status]
    : (record[group] as number);
}

function setPath(target: object, key: string, value: number) {
  const [group, status] = key.split(".");
  const record = target as Record<string, unknown>;
  if (status) (record[group] as Record<string, number>)[status] = value;
  else record[group] = value;
}

function splitTable(name: string): [string, FilingStatus] {
  const [group, status] = name.split(".");
  return [group, status as FilingStatus];
}

function bracketTable(p: TaxYearParams, name: string): [number, number][] {
  const [group, status] = splitTable(name);
  return group === "ordinary" ? p.brackets[status] : p.qualifiedDividendBrackets[status];
}

function setBracketTable(p: TaxYearParams, name: string, rows: [number, number][]) {
  const [group, status] = splitTable(name);
  if (group === "ordinary") p.brackets[status] = rows;
  else p.qualifiedDividendBrackets[status] = rows;
}

// ---------------------------------------------------------------------------
// Writing the workbook
// ---------------------------------------------------------------------------

const INPUT_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFFF2CC" },
};
const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF0F766E" },
};

function writeHeader(ws: ExcelJS.Worksheet, headers: (string | number)[], widths: number[]) {
  const row = ws.addRow(headers);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
  });
  widths.forEach((w, i) => {
    ws.getColumn(i + 1).width = w;
  });
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

function writeInputRow(ws: ExcelJS.Worksheet, values: (string | number | null)[]) {
  const row = ws.addRow(values);
  row.eachCell((cell, col) => {
    if (col > 1) cell.fill = INPUT_FILL;
  });
}

const README_LINES = [
  "NIL Tax Logic (NIL-Tax-Logic.xlsx)",
  "",
  "How to update a tax law",
  "1. Open this file from the NIL app with the Update tax logic button.",
  "2. Change a yellow number. Keep the names in column A and the table names in column B.",
  "3. Save the file (Ctrl+S). The NIL app reloads the tables as soon as you save.",
  "4. Brackets: list rows from lowest to highest. Leave the upper bound blank on the last bracket.",
  "5. Rates are decimals: 0.124 means 12.4%. State local tax is a percent number: 0.07 means 0.07%.",
  "6. To remove a state tax, enter one row with rate 0. An empty schedule keeps the built-in figures.",
  "",
  "If a value is blank or invalid, the app keeps the built-in figure for that value and shows a warning in the planner.",
  "The original tables stay built into the app. Keep a copy of this file before large edits.",
];

/** Writes the given tables to an Excel workbook that loadTaxWorkbook can read back. */
export function buildTaxWorkbook(t: TaxTables): ExcelJS.Workbook {
  const wb = new ExcelJS.Workbook();
  wb.creator = "NIL Make My Taxes NIL";
  wb.created = new Date();

  const readme = wb.addWorksheet(SHEET.readme);
  readme.getColumn(1).width = 110;
  README_LINES.forEach((line, i) => {
    const cell = readme.getCell(i + 1, 1);
    cell.value = line;
    if (i === 0) cell.font = { bold: true, size: 16, color: { argb: "FF0F766E" } };
    if (line === "How to update a tax law") cell.font = { bold: true, size: 12 };
  });

  const fed = wb.addWorksheet(SHEET.federal);
  writeHeader(fed, ["Parameter", 2025, 2026, "What it controls"], [40, 14, 14, 70]);
  for (const key of federalKeys()) {
    writeInputRow(fed, [
      key,
      getPath(t.years[2025], key),
      getPath(t.years[2026], key),
      FED_NOTES[key.split(".")[0]] ?? "",
    ]);
  }

  const brackets = wb.addWorksheet(SHEET.brackets);
  writeHeader(
    brackets,
    ["Tax year", "Table", "Upper bound (blank = no cap)", "Rate"],
    [12, 22, 28, 12],
  );
  for (const y of YEARS) {
    for (const name of TABLE_NAMES) {
      for (const [cap, rate] of bracketTable(t.years[y], name)) {
        writeInputRow(brackets, [y, name, Number.isFinite(cap) ? cap : null, rate]);
      }
    }
  }

  const rates = wb.addWorksheet(SHEET.rates);
  writeHeader(rates, ["Rate or threshold", "Value", "What it means"], [40, 14, 70]);
  for (const key of rateKeys()) {
    writeInputRow(rates, [key, getPath(t.constants, key), RATE_NOTES[key.split(".")[0]] ?? ""]);
  }

  const macrs = wb.addWorksheet(SHEET.macrs);
  writeHeader(macrs, ["Recovery years", "Year", "Rate"], [16, 10, 14]);
  for (const [cls, list] of Object.entries(t.constants.macrs)) {
    list.forEach((rate, i) => writeInputRow(macrs, [Number(cls), i + 1, rate]));
  }

  const states = wb.addWorksheet(SHEET.states);
  writeHeader(
    states,
    ["Code", "Name", "Deduction (single)", "Deduction (married)", "Local average (% of AGI)"],
    [8, 24, 20, 20, 26],
  );
  for (const r of t.states) {
    writeInputRow(states, [
      r.code,
      r.name,
      r.deductionSingle,
      r.deductionMarried,
      r.localAvgPctOfAgi ?? 0,
    ]);
  }

  const stateBrackets = wb.addWorksheet(SHEET.stateBrackets);
  writeHeader(
    stateBrackets,
    ["Code", "Schedule", "Threshold (income above this amount)", "Rate"],
    [8, 14, 36, 12],
  );
  for (const r of t.states) {
    for (const [threshold, rate] of r.single) writeInputRow(stateBrackets, [r.code, "single", threshold, rate]);
    for (const [threshold, rate] of r.married ?? []) writeInputRow(stateBrackets, [r.code, "married", threshold, rate]);
    for (const [threshold, rate] of r.corporate) writeInputRow(stateBrackets, [r.code, "corporate", threshold, rate]);
  }

  return wb;
}

// ---------------------------------------------------------------------------
// Reading the workbook
// ---------------------------------------------------------------------------

type Parsed = { kind: "blank" } | { kind: "number"; value: number } | { kind: "invalid" };

function plainValue(raw: unknown): unknown {
  if (raw && typeof raw === "object") {
    const v = raw as { result?: unknown; richText?: { text: string }[]; text?: unknown };
    if ("result" in v) return v.result;
    if (Array.isArray(v.richText)) return v.richText.map((part) => part.text).join("");
    if ("text" in v) return v.text;
  }
  return raw;
}

function parseNumber(raw: unknown): Parsed {
  const v = plainValue(raw);
  if (v === null || v === undefined) return { kind: "blank" };
  if (typeof v === "number") {
    return Number.isFinite(v) ? { kind: "number", value: v } : { kind: "invalid" };
  }
  if (typeof v === "string") {
    const cleaned = v.replace(/[,$\s]/g, "");
    if (cleaned === "") return { kind: "blank" };
    const n = Number(cleaned);
    return Number.isFinite(n) ? { kind: "number", value: n } : { kind: "invalid" };
  }
  return { kind: "invalid" };
}

function parseText(raw: unknown): string {
  const v = plainValue(raw);
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function describe(parsed: Parsed): string {
  return parsed.kind === "blank" ? "blank" : "not a number";
}

type BracketEntry = { row: number; cap: Parsed; rate: Parsed };
type StateEntry = { row: number; threshold: Parsed; rate: Parsed };

function parseBracketRows(
  entries: BracketEntry[],
  warn: (message: string) => void,
): [number, number][] | string {
  const out: [number, number][] = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const last = i === entries.length - 1;
    if (e.rate.kind !== "number" || e.rate.value < 0 || e.rate.value > 1) {
      return `row ${e.row}: rate must be a number from 0 to 1.`;
    }
    let cap: number;
    if (e.cap.kind === "number") {
      cap = e.cap.value;
      if (last) {
        warn(`row ${e.row}: the top bracket has an upper bound; it is treated as no cap.`);
        cap = Infinity;
      }
    } else if (e.cap.kind === "blank" && last) {
      cap = Infinity;
    } else {
      return `row ${e.row}: upper bound must be a number${last ? "" : " (only the last bracket may be blank)"}.`;
    }
    if (out.length > 0 && cap <= out[out.length - 1][0]) {
      return `row ${e.row}: upper bounds must increase from row to row.`;
    }
    out.push([cap, e.rate.value]);
  }
  return out;
}

function resolveSchedule(
  label: string,
  entries: StateEntry[] | undefined,
  fallback: readonly Bracket[] | undefined,
  warn: (message: string) => void,
): Bracket[] | undefined {
  if (!entries || entries.length === 0) {
    if (fallback && fallback.length > 0) {
      warn(`${label}: no rows in the workbook; kept built-in brackets. To remove this tax, enter one row with rate 0.`);
    }
    return fallback ? [...fallback] : undefined;
  }
  const fail = (message: string) => {
    warn(`${label}: ${message} Kept built-in brackets.`);
    return fallback ? [...fallback] : undefined;
  };
  const out: Bracket[] = [];
  for (const e of entries) {
    if (e.threshold.kind !== "number" || e.threshold.value < 0) {
      return fail(`row ${e.row}: threshold must be a number of 0 or more.`);
    }
    if (e.rate.kind !== "number" || e.rate.value < 0 || e.rate.value > 1) {
      return fail(`row ${e.row}: rate must be a number from 0 to 1.`);
    }
    if (out.length > 0 && e.threshold.value <= out[out.length - 1][0]) {
      return fail(`row ${e.row}: thresholds must increase from row to row.`);
    }
    out.push([e.threshold.value, e.rate.value]);
  }
  return out;
}

/**
 * Reads an edited NIL-Tax-Logic.xlsx. Every value that cannot be read keeps its built-in
 * figure and adds a warning. Throws only when the file is not a NIL tax workbook.
 */
export async function loadTaxWorkbook(
  data: ArrayBuffer | Uint8Array,
): Promise<{ tables: TaxTables; warnings: string[] }> {
  const buffer = (data instanceof Uint8Array ? data.slice().buffer : data) as ArrayBuffer;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const sheet = (name: string): ExcelJS.Worksheet => {
    const ws = wb.getWorksheet(name);
    if (!ws) {
      throw new Error(
        `This file has no "${name}" sheet. Restore NIL-Tax-Logic.xlsx from a fresh copy and try again.`,
      );
    }
    return ws;
  };
  const federal = sheet(SHEET.federal);
  const bracketsSheet = sheet(SHEET.brackets);
  const ratesSheet = sheet(SHEET.rates);
  const macrsSheet = sheet(SHEET.macrs);
  const statesSheet = sheet(SHEET.states);
  const stateBracketsSheet = sheet(SHEET.stateBrackets);

  const warnings: string[] = [];
  const warn = (message: string) => warnings.push(message);

  const tables: TaxTables = {
    years: {
      2025: structuredClone(BUILT_IN_TABLES.years[2025]),
      2026: structuredClone(BUILT_IN_TABLES.years[2026]),
    },
    states: structuredClone(BUILT_IN_TABLES.states),
    constants: structuredClone(BUILT_IN_TABLES.constants),
  };

  // Federal parameters by year.
  const federalSeen = new Set<string>();
  const federalValid = new Set(federalKeys());
  federal.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const key = parseText(row.getCell(1).value);
    if (!key) return;
    if (!federalValid.has(key)) {
      warn(`Federal: unknown parameter "${key}" was ignored.`);
      return;
    }
    federalSeen.add(key);
    for (const y of YEARS) {
      const parsed = parseNumber(row.getCell(FEDERAL_YEAR_COLUMN[y]).value);
      if (parsed.kind === "number") setPath(tables.years[y], key, parsed.value);
      else warn(`Federal ${key} (${y}): ${describe(parsed)}; kept the built-in figure.`);
    }
  });
  for (const key of federalKeys()) {
    if (!federalSeen.has(key)) warn(`Federal: row "${key}" is missing; kept built-in figures.`);
  }

  // Federal brackets and qualified dividend brackets.
  const bracketGroups = new Map<string, BracketEntry[]>();
  bracketsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const year = parseText(row.getCell(1).value);
    const table = parseText(row.getCell(2).value);
    if (!year && !table) return;
    const key = `${year}|${table}`;
    const list = bracketGroups.get(key) ?? [];
    list.push({
      row: rowNumber,
      cap: parseNumber(row.getCell(3).value),
      rate: parseNumber(row.getCell(4).value),
    });
    bracketGroups.set(key, list);
  });
  for (const key of bracketGroups.keys()) {
    const [year, table] = key.split("|");
    if (!YEARS.map(String).includes(year) || !TABLE_NAMES.includes(table)) {
      warn(`Brackets: unknown table "${table}" for year ${year} was ignored.`);
    }
  }
  for (const y of YEARS) {
    for (const name of TABLE_NAMES) {
      const entries = bracketGroups.get(`${y}|${name}`);
      if (!entries || entries.length === 0) {
        warn(`Brackets ${y} ${name}: no rows found; kept built-in brackets.`);
        continue;
      }
      const result = parseBracketRows(entries, warn);
      if (typeof result === "string") {
        warn(`Brackets ${y} ${name}: ${result} Kept built-in brackets for this table.`);
        continue;
      }
      setBracketTable(tables.years[y], name, result);
    }
  }

  // Flat rates and thresholds.
  const rateSeen = new Set<string>();
  const validRates = new Set(rateKeys());
  ratesSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const key = parseText(row.getCell(1).value);
    if (!key) return;
    if (!validRates.has(key)) {
      warn(`Rates: unknown key "${key}" was ignored.`);
      return;
    }
    rateSeen.add(key);
    const parsed = parseNumber(row.getCell(2).value);
    const isThreshold = key.includes(".");
    if (parsed.kind !== "number") {
      warn(`Rates ${key}: ${describe(parsed)}; kept the built-in value.`);
      return;
    }
    const outOfRange = isThreshold
      ? parsed.value < 0
      : parsed.value < 0 || parsed.value > 1;
    if (outOfRange) {
      warn(`Rates ${key}: value ${parsed.value} is out of range; kept the built-in value.`);
      return;
    }
    setPath(tables.constants, key, parsed.value);
  });
  for (const key of rateKeys()) {
    if (!rateSeen.has(key)) warn(`Rates: row "${key}" is missing; kept the built-in value.`);
  }

  // MACRS recovery tables, one row per year of each class.
  const macrsRows = new Map<number, { year: number; rate: number }[]>();
  const macrsProblems: string[] = [];
  macrsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const cls = Number(parseText(row.getCell(1).value));
    const year = Number(parseText(row.getCell(2).value));
    if (!Number.isFinite(cls) || !Number.isFinite(year)) return;
    const parsed = parseNumber(row.getCell(3).value);
    const rate = parsed.kind === "number" ? parsed.value : NaN;
    const list = macrsRows.get(cls) ?? [];
    list.push({ year, rate });
    macrsRows.set(cls, list);
  });
  for (const cls of macrsRows.keys()) {
    if (!(cls in tables.constants.macrs)) macrsProblems.push(`class ${cls} is not a supported recovery period`);
  }
  for (const cls of Object.keys(tables.constants.macrs).map(Number)) {
    const entries = (macrsRows.get(cls) ?? []).sort((a, b) => a.year - b.year);
    if (entries.length === 0) {
      warn(`MACRS ${cls}-year: no rows found; kept built-in rates.`);
      continue;
    }
    const bad = entries.findIndex(
      (e, i) => e.year !== i + 1 || !Number.isFinite(e.rate) || e.rate < 0 || e.rate > 1,
    );
    if (bad >= 0) {
      warn(`MACRS ${cls}-year: year ${entries[bad].year} must be a number from 0 to 1 and years must run 1, 2, 3 in order. Kept built-in rates.`);
      continue;
    }
    tables.constants.macrs[cls] = entries.map((e) => e.rate);
  }
  for (const problem of macrsProblems) warn(`MACRS: ${problem}; row ignored.`);

  // States: deductions and local average tax.
  const stateRows = new Map<string, ExcelJS.Row>();
  statesSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const code = parseText(row.getCell(1).value).toUpperCase();
    if (code) stateRows.set(code, row);
  });
  for (const code of stateRows.keys()) {
    if (!tables.states.some((r) => r.code === code)) warn(`States: unknown code "${code}" was ignored.`);
  }
  for (const r of tables.states) {
    const row = stateRows.get(r.code);
    if (!row) {
      warn(`States ${r.code}: row missing; kept built-in deductions and local tax.`);
      continue;
    }
    const deductions: [keyof StateTaxRecord, number][] = [];
    const ds = parseNumber(row.getCell(3).value);
    const dm = parseNumber(row.getCell(4).value);
    const local = parseNumber(row.getCell(5).value);
    if (ds.kind === "number" && ds.value >= 0) deductions.push(["deductionSingle", ds.value]);
    else warn(`States ${r.code} single deduction: ${ds.kind === "number" ? "must be 0 or more" : describe(ds)}; kept built-in value.`);
    if (dm.kind === "number" && dm.value >= 0) deductions.push(["deductionMarried", dm.value]);
    else warn(`States ${r.code} married deduction: ${dm.kind === "number" ? "must be 0 or more" : describe(dm)}; kept built-in value.`);
    for (const [field, value] of deductions) {
      (r as unknown as Record<string, number>)[field] = value;
    }
    if (local.kind === "number" && local.value >= 0) r.localAvgPctOfAgi = local.value;
    else if (local.kind === "blank") r.localAvgPctOfAgi = 0;
    else warn(`States ${r.code} local average: must be 0 or more; kept built-in value.`);
  }

  // State brackets by schedule.
  const scheduleGroups = new Map<string, StateEntry[]>();
  stateBracketsSheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const code = parseText(row.getCell(1).value).toUpperCase();
    const schedule = parseText(row.getCell(2).value).toLowerCase();
    if (!code && !schedule) return;
    const key = `${code}|${schedule}`;
    const list = scheduleGroups.get(key) ?? [];
    list.push({
      row: rowNumber,
      threshold: parseNumber(row.getCell(3).value),
      rate: parseNumber(row.getCell(4).value),
    });
    scheduleGroups.set(key, list);
  });
  const scheduleNames = ["single", "married", "corporate"];
  for (const key of scheduleGroups.keys()) {
    const [code, schedule] = key.split("|");
    if (!tables.states.some((r) => r.code === code) || !scheduleNames.includes(schedule)) {
      warn(`State Brackets: unknown code or schedule "${code} ${schedule}" was ignored.`);
    }
  }
  for (const r of tables.states) {
    const single = resolveSchedule(
      `${r.code} single`,
      scheduleGroups.get(`${r.code}|single`),
      r.single,
      warn,
    );
    if (single) r.single = single;
    const married = resolveSchedule(
      `${r.code} married`,
      scheduleGroups.get(`${r.code}|married`),
      r.married,
      warn,
    );
    if (married) r.married = married;
    const corporate = resolveSchedule(
      `${r.code} corporate`,
      scheduleGroups.get(`${r.code}|corporate`),
      r.corporate,
      warn,
    );
    if (corporate) r.corporate = corporate;
  }

  return { tables, warnings };
}
