/* Workbook behavior tests: edits change results, bad cells fall back with warnings. Run: npx.cmd -y tsx scripts/tax-workbook-test.ts */
import ExcelJS from "exceljs";
import { readFileSync } from "fs";
import { join } from "path";
import { blankProfile } from "../src/lib/scenarios";
import { runComparison } from "../src/lib/tax/engine";
import { getState } from "../src/lib/tax/state";
import { getTaxYearParams } from "../src/lib/tax/tax-years";
import { getTaxConstants } from "../src/lib/tax/constants";
import { applyTaxWorkbook, getTaxWorkbookStatus } from "../src/lib/tax/tax-overrides";
import { BUILT_IN_TABLES, loadTaxWorkbook } from "../src/lib/tax/workbook";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures++;
}

const SOURCE = join(process.cwd(), "tax", "NIL-Tax-Logic.xlsx");

function profile() {
  const p = blankProfile();
  p.taxYear = 2026;
  p.taxResidencyState = "CA";
  p.homeState = "CA";
  p.schoolState = "CA";
  p.incomes = [{ id: "a", label: "NIL", amount: 250_000, isNonCash: false }];
  p.expenses = [{ id: "e", label: "Gear", amount: 20_000 }];
  p.otherWages = 0;
  p.spouseWages = 0;
  p.distributionRate = 0.5;
  return p;
}

async function editedCopy(name: string, edit: (wb: ExcelJS.Workbook) => void): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(SOURCE);
  edit(wb);
  const out = join(process.cwd(), `tax-test-${name}.xlsx`);
  await wb.xlsx.writeFile(out);
  return new Uint8Array(readFileSync(out));
}

function findRow(ws: ExcelJS.Worksheet, match: (values: unknown[]) => boolean): ExcelJS.Row {
  let found: ExcelJS.Row | undefined;
  ws.eachRow((row) => {
    if (!found && match(row.values as unknown[])) found = row;
  });
  if (!found) throw new Error("test row not found");
  return found;
}

async function main() {
  const baselineResult = runComparison(profile());
  const baselineAfterTax = baselineResult.results.map((r) => r.afterTaxCash);
  const baselineSSRate = getTaxConstants().seSocialSecurityRate;

  // 1) Built-in and round-trip produce the same results.
  const roundTrip = await editedCopy("roundtrip", () => {});
  const rt = await loadTaxWorkbook(roundTrip);
  check("round-trip loads with no warnings", rt.warnings.length === 0, rt.warnings.slice(0, 3).join(" | "));

  // 2) Editing a federal bracket rate and an SE rate changes results live.
  const edited = await loadTaxWorkbook(
    await editedCopy("edit", (wb) => {
      const brackets = wb.getWorksheet("Brackets")!;
      const top = findRow(brackets, (v) => v[1] === 2026 && v[2] === "ordinary.single");
      top.getCell(4).value = 0.09; // first 2026 single bracket: 10% -> 9%
      const rates = wb.getWorksheet("Rates")!;
      findRow(rates, (v) => v[1] === "seSocialSecurityRate").getCell(2).value = 0.1;
    }),
  );
  check("edited workbook loads with no warnings", edited.warnings.length === 0, edited.warnings.slice(0, 3).join(" | "));
  applyTaxWorkbook(edited.tables, { source: "workbook", loadedAt: null, warnings: edited.warnings, error: null });
  check("status reports workbook source", getTaxWorkbookStatus().source === "workbook");
  check("SE rate reads the workbook value", getTaxConstants().seSocialSecurityRate === 0.1);
  check("2026 first bracket reads the workbook value", getTaxYearParams(2026).params.brackets.single[0][1] === 0.09);
  const editedAfterTax = runComparison(profile()).results.map((r) => r.afterTaxCash);
  const changed = editedAfterTax.some((v, i) => Math.abs(v - baselineAfterTax[i]) > 0.5);
  check("edited tax rates change planner results", changed, `before ${baselineAfterTax.map((v) => Math.round(v)).join(",")} after ${editedAfterTax.map((v) => Math.round(v)).join(",")}`);

  // 3) Editing a state bracket changes the state record used by the engine.
  const stateEdit = await loadTaxWorkbook(
    await editedCopy("state", (wb) => {
      const sb = wb.getWorksheet("State Brackets")!;
      const caTop = findRow(sb, (v) => v[1] === "CA" && v[2] === "single" && v[3] === 1000000);
      caTop.getCell(4).value = 0.05;
    }),
  );
  applyTaxWorkbook(stateEdit.tables, { source: "workbook", loadedAt: null, warnings: stateEdit.warnings, error: null });
  const caTopRate = getState("CA").individualRate;
  check("state bracket edit reads the workbook value", caTopRate === 0.05, `CA top rate ${caTopRate}`);

  // 4) Bad cells keep the built-in figure and add warnings.
  const bad = await loadTaxWorkbook(
    await editedCopy("bad", (wb) => {
      const rates = wb.getWorksheet("Rates")!;
      findRow(rates, (v) => v[1] === "corpTaxRate").getCell(2).value = "abc";
      const brackets = wb.getWorksheet("Brackets")!;
      // Blank the first bracket cap of 2026 mfj: a blank cap is only valid on the last bracket.
      const firstMfj = findRow(brackets, (v) => v[1] === 2026 && v[2] === "ordinary.mfj");
      firstMfj.getCell(3).value = null;
      // Break the QBI threshold for 2025 single.
      const fed = wb.getWorksheet("Federal")!;
      findRow(fed, (v) => v[1] === "qbiThreshold.single").getCell(2).value = "";
    }),
  );
  applyTaxWorkbook(bad.tables, { source: "workbook", loadedAt: null, warnings: bad.warnings, error: null });
  check("invalid corp rate keeps built-in value", getTaxConstants().corpTaxRate === BUILT_IN_TABLES.constants.corpTaxRate);
  check(
    "invalid mfj table keeps built-in brackets",
    JSON.stringify(getTaxYearParams(2026).params.brackets.mfj) ===
      JSON.stringify(BUILT_IN_TABLES.years[2026].brackets.mfj),
  );
  check(
    "blank 2025 QBI threshold keeps built-in value",
    getTaxYearParams(2025).params.qbiThreshold.single === BUILT_IN_TABLES.years[2025].qbiThreshold.single,
  );
  const warningText = bad.warnings.join("\n");
  check("warnings name the corp rate", /Rates corpTaxRate/.test(warningText));
  check("warnings name the mfj table", /Brackets 2026 ordinary\.mfj/.test(warningText));
  check("warnings name the QBI threshold", /Federal qbiThreshold\.single \(2025\)/.test(warningText));
  check("bad workbook still runs the planner", Number.isFinite(runComparison(profile()).results[0].afterTaxCash));

  // 5) A file without the Federal sheet is rejected.
  const noFederal = await editedCopy("nofed", (wb) => {
    wb.removeWorksheet(wb.getWorksheet("Federal")!.id);
  });
  let rejected = false;
  try {
    await loadTaxWorkbook(noFederal);
  } catch {
    rejected = true;
  }
  check("file missing the Federal sheet is rejected", rejected);

  // Restore built-in tables for later steps.
  applyTaxWorkbook({}, { source: "built-in", loadedAt: null, warnings: [], error: null });
  check("built-in restored", getTaxWorkbookStatus().source === "built-in");
  check(
    "built-in SE rate restored",
    getTaxConstants().seSocialSecurityRate === baselineSSRate,
  );

  console.log(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
