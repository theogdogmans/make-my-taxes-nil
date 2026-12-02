/* Writes tax/NIL-Tax-Logic.xlsx from the built-in tax tables. Run: npm run tax:build */
import { mkdirSync } from "fs";
import { join } from "path";
import { BUILT_IN_TABLES, buildTaxWorkbook, TAX_WORKBOOK_FILE } from "../src/lib/tax/workbook";

async function main() {
  const dir = join(process.cwd(), "tax");
  mkdirSync(dir, { recursive: true });
  const target = join(dir, TAX_WORKBOOK_FILE);
  await buildTaxWorkbook(BUILT_IN_TABLES).xlsx.writeFile(target);
  console.log(`Wrote ${target}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
