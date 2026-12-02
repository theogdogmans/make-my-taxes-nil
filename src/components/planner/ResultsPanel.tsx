"use client";

import { useMemo, useState } from "react";
import type { ComparisonResult, ViewMode } from "@/lib/types";
import { money, pct } from "@/lib/format";
import {
  getState,
  listStates,
  STATE_DATA_AS_OF,
  type StateTaxInfo,
} from "@/lib/tax/state";
import { runComparison } from "@/lib/tax/engine";
import { ENTITY_LABELS } from "@/lib/tax/constants";
import { useTaxDataVersion } from "@/lib/tax/use-tax-data";
import { ExportExcelButton } from "./ExportExcelButton";

export function ResultsPanel({
  comparison,
  mode,
}: {
  comparison: ComparisonResult;
  mode: ViewMode;
}) {
  const {
    results,
    recommended,
    recommendationReasons,
    planningTips,
    warnings,
    profile,
    goals,
    projection,
    cumulativeAfterTaxCash,
    cumulativeWealth,
    goalFit,
  } = comparison;
  const bestCash = Math.max(...results.map((r) => r.afterTaxCash));
  const rec = results.find((r) => r.entity === recommended)!;
  const state = getState(profile.taxResidencyState);

  if (mode === "athlete") {
    return (
      <section className="panel space-y-6 p-5 sm:p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-mint">
            Plain-language results
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold text-foam">
            Our pick: {ENTITY_LABELS[recommended]}
          </h2>
          <p className="mt-3 text-muted">
            Based on your deals, location, and how much cash you want out now,
            this structure keeps the most money in your pocket in our model.
          </p>
        </div>

        <div className="rounded-2xl border border-mint/30 bg-mint/10 p-5">
          <p className="text-sm text-muted">Estimated after-tax cash</p>
          <p className="font-display mt-1 text-4xl text-mint">
            {money(rec.afterTaxCash)}
          </p>
          <p className="mt-2 text-sm text-foam/90">
            Effective tax drag ≈ {pct(rec.effectiveRate)} of business profit
          </p>
        </div>

        <div>
          <h3 className="font-display text-xl text-foam">What that means</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {recommendationReasons.map((r) => (
              <li key={r} className="flex gap-2">
                <span className="text-mint">▸</span>
                <span>{simplify(r)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-xl text-foam">
            How the options stack up
          </h3>
          <div className="mt-4 space-y-3">
            {[...results]
              .sort((a, b) => b.afterTaxCash - a.afterTaxCash)
              .map((r, i) => (
                <div key={r.entity}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-foam">
                      {i === 0 ? "🏆 " : ""}
                      {r.label}
                    </span>
                    <span className="font-semibold text-mint">
                      {money(r.afterTaxCash)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-ink">
                    <div
                      className="bar-fill h-full rounded-full bg-gradient-to-r from-mint-dim to-mint"
                      style={{
                        width: `${bestCash > 0 ? (r.afterTaxCash / bestCash) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        {(goals.shortTermCashNeed > 0 || goals.horizonYears > 1) && (
          <div className="rounded-xl border border-line p-4 text-sm text-muted">
            {goals.shortTermCashNeed > 0 && (
              <p>
                You need {money(goals.shortTermCashNeed)} after tax this year.{" "}
                {goalFit.entitiesMeetingNeed.includes(recommended)
                  ? `Our pick covers that with ${money(goalFit.yearOneCoverage[recommended])} to spare.`
                  : "Our pick does not cover that in year 1. Ask your advisor about a bridge plan."}
              </p>
            )}
            {goals.horizonYears > 1 && (
              <p className="mt-2">
                Over {goals.horizonYears} years, our pick keeps about{" "}
                {money(cumulativeAfterTaxCash[recommended])} after tax (same
                deal flow each year).
              </p>
            )}
          </div>
        )}

        <div className="rounded-xl border border-sun/30 bg-sun/10 p-4 text-sm text-foam">
          <p className="font-semibold text-sun">Next steps</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted">
            <li>Confirm tax residency ({state.name}).</li>
            <li>Open a dedicated bank account for NIL deposits.</li>
            <li>Set quarterly estimated tax reminders.</li>
            <li>Have a CPA review entity choice before you form anything.</li>
          </ol>
          <div className="mt-4">
            <ExportExcelButton
              comparison={comparison}
              mode="athlete"
              variant="primary"
            />
            <p className="mt-2 text-xs text-muted">
              Downloads a polished workbook: your snapshot first, plus the full
              advisor tabs.
            </p>
          </div>
        </div>

        {warnings.map((w) => (
          <p key={w} className="text-xs text-muted">
            ⚠ {w}
          </p>
        ))}
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-mint">
              Recommendation
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold text-foam">
              {ENTITY_LABELS[recommended]}
            </h2>
          </div>
          <div className="flex flex-col items-end gap-3">
            <div className="text-right">
              <p className="text-xs text-muted">After-tax cash</p>
              <p className="font-display text-3xl text-mint">
                {money(rec.afterTaxCash)}
              </p>
            </div>
            <ExportExcelButton comparison={comparison} mode="advisor" />
          </div>
        </div>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          {recommendationReasons.map((r) => (
            <li key={r} className="flex gap-2">
              <span className="text-mint">▸</span>
              {r}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          Residency: {state.name}. Details and rules are in the State tax
          section below.
        </p>
      </div>

      <div className="panel overflow-x-auto p-5 sm:p-6">
        <h3 className="font-display text-xl text-foam">
          Side-by-side entity comparison
        </h3>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <th className="py-2 pr-3 font-medium">Metric</th>
              {results.map((r) => (
                <th
                  key={r.entity}
                  className={`py-2 pr-3 font-medium ${
                    r.entity === recommended ? "text-mint" : ""
                  }`}
                >
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-foam">
            <Row
              label="Gross income"
              values={results.map((r) => money(r.grossIncome))}
            />
            <Row
              label="Depreciation"
              values={results.map((r) => money(r.depreciation))}
            />
            <Row
              label="Net business income"
              values={results.map((r) => money(r.netBusinessIncome))}
            />
            <Row
              label="Reasonable salary"
              values={results.map((r) => money(r.reasonableSalary))}
            />
            <Row
              label="SE tax"
              values={results.map((r) => money(r.selfEmploymentTax))}
            />
            <Row
              label="Employer payroll tax"
              values={results.map((r) => money(r.employerPayrollTax))}
            />
            <Row
              label="Corporate tax"
              values={results.map((r) => money(r.corporateTax))}
            />
            <Row
              label="QBI deduction"
              values={results.map((r) => money(r.qbiDeduction))}
            />
            <Row
              label="Federal income tax"
              values={results.map((r) => money(r.federalIncomeTax))}
            />
            <Row
              label="State income tax"
              values={results.map((r) => money(r.stateIncomeTax))}
            />
            <Row
              label="Total tax (NIL-focused)"
              values={results.map((r) => money(r.totalTax))}
              emphasize
            />
            <Row
              label="After-tax cash"
              values={results.map((r) => money(r.afterTaxCash))}
              mint
              recommendedIdx={results.findIndex(
                (r) => r.entity === recommended,
              )}
            />
            <Row
              label="Effective rate"
              values={results.map((r) => pct(r.effectiveRate))}
            />
          </tbody>
        </table>

        <div className="mt-6 space-y-3">
          {results.map((r) => (
            <div key={r.entity}>
              <div className="mb-1 flex justify-between text-xs text-muted">
                <span>{r.label}</span>
                <span>{money(r.afterTaxCash)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-ink">
                <div
                  className={`bar-fill h-full rounded-full ${
                    r.entity === recommended ? "bg-mint" : "bg-panel-2"
                  }`}
                  style={{
                    width: `${bestCash > 0 ? Math.max(0, (r.afterTaxCash / bestCash) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel overflow-x-auto p-5 sm:p-6">
        <h3 className="font-display text-xl text-foam">
          Goals and multi-year view
        </h3>
        <p className="mt-2 text-xs text-muted">
          Optimize for:{" "}
          {goals.priority === "cash_now"
            ? "cash now (year 1)"
            : goals.priority === "long_term"
              ? "long term (cumulative)"
              : "balanced"}{" "}
          · Horizon: {goals.horizonYears}{" "}
          {goals.horizonYears === 1 ? "year" : "years"} · Year-1 cash need:{" "}
          {money(goals.shortTermCashNeed)}
        </p>
        <table className="mt-4 w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <th className="py-2 pr-3 font-medium">Tax year</th>
              {results.map((r) => (
                <th key={r.entity} className="py-2 pr-3 font-medium">
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-foam">
            {projection.map((y, i) => (
              <tr key={y.year} className="border-b border-line/60">
                <td className="py-2 pr-3">
                  {y.year}
                  {i === 0 ? " (year 1)" : ""}
                  {y.usesProxyTables ? " - proxy tables" : ""}
                </td>
                {results.map((r) => (
                  <td key={r.entity} className="py-2 pr-3">
                    {money(y.afterTaxCash[r.entity])}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="font-semibold text-mint">
              <td className="py-2 pr-3">Cumulative cash</td>
              {results.map((r) => (
                <td key={r.entity} className="py-2 pr-3">
                  {money(cumulativeAfterTaxCash[r.entity])}
                </td>
              ))}
            </tr>
            <tr className="text-muted">
              <td className="py-2 pr-3">
                Cumulative cash + retained (long-term score)
              </td>
              {results.map((r) => (
                <td key={r.entity} className="py-2 pr-3">
                  {money(cumulativeWealth[r.entity])}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="mt-4 text-sm text-muted">
          {goalFit.cashNeed > 0
            ? `Entities covering the ${money(goalFit.cashNeed)} year-1 need: ${
                goalFit.entitiesMeetingNeed.length
                  ? goalFit.entitiesMeetingNeed
                      .map((e) => ENTITY_LABELS[e])
                      .join(", ")
                  : "none"
              }.`
            : "No year-1 cash need entered. Add one in Goals & NIL rules to test coverage."}
        </p>
      </div>

      <StateSection comparison={comparison} state={state} />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel p-5">
          <h3 className="font-display text-lg text-foam">Planning tips</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            {planningTips.map((t) => (
              <li key={t}>• {t}</li>
            ))}
          </ul>
        </div>
        <div className="panel p-5">
          <h3 className="font-display text-lg text-foam">
            Forms & entity notes
          </h3>
          <div className="mt-3 space-y-4 text-sm">
            {results.map((r) => (
              <div key={r.entity}>
                <p className="font-semibold text-foam">{r.label}</p>
                <p className="text-xs text-muted">{r.forms.join(" · ")}</p>
                <ul className="mt-1 text-xs text-muted">
                  {r.highlights.map((h) => (
                    <li key={h}>- {h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-coral/30 bg-coral/10 p-4 text-xs text-muted">
        {warnings.map((w) => (
          <p key={w} className="mb-1">
            ⚠ {w}
          </p>
        ))}
      </div>
    </section>
  );
}

function StateSection({
  comparison,
  state,
}: {
  comparison: ComparisonResult;
  state: StateTaxInfo;
}) {
  const defaultCompare = state.code === "FL" ? "CA" : "FL";
  const [compareCode, setCompareCode] = useState(defaultCompare);
  const taxVersion = useTaxDataVersion();
  const compared = useMemo(
    () =>
      runComparison({
        ...comparison.profile,
        taxResidencyState: compareCode,
      }),
    [comparison.profile, compareCode, taxVersion],
  );
  const other = getState(compareCode);
  const options = listStates().filter((s) => s.code !== state.code);

  return (
    <div className="panel space-y-6 p-5 sm:p-6">
      <div>
        <h3 className="font-display text-xl text-foam">
          State tax: {state.name}
        </h3>
        <p className="mt-1 text-xs text-muted">
          Rules as of {STATE_DATA_AS_OF}, with notes on what is not modeled.
        </p>
      </div>

      <StateCard state={state} />

      <div>
        <h3 className="font-display text-lg text-foam">
          Compare with another state
        </h3>
        <p className="mt-1 text-xs text-muted">
          Same deals, same filing status, with only the tax residency changed.
        </p>
        <label className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
          Compare to
          <select
            className="input-field max-w-xs"
            value={compareCode}
            onChange={(e) => setCompareCode(e.target.value)}
          >
            {options.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} {s.hasIncomeTax ? "" : "(no income tax)"}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <th className="py-2 pr-3 font-medium">Entity</th>
                <th className="py-2 pr-3 font-medium">{state.code} (current)</th>
                <th className="py-2 pr-3 font-medium">{compareCode}</th>
                <th className="py-2 pr-3 font-medium">Difference</th>
              </tr>
            </thead>
            <tbody className="text-foam">
              {comparison.results.map((r) => {
                const c = compared.results.find((x) => x.entity === r.entity)!;
                const diff = c.afterTaxCash - r.afterTaxCash;
                return (
                  <tr key={r.entity} className="border-b border-line/60">
                    <td className="py-2 pr-3 text-muted">{r.label}</td>
                    <td className="py-2 pr-3">{money(r.afterTaxCash)}</td>
                    <td className="py-2 pr-3">{money(c.afterTaxCash)}</td>
                    <td
                      className={`py-2 pr-3 font-semibold ${
                        diff >= 0 ? "text-mint" : "text-coral"
                      }`}
                    >
                      {diff >= 0 ? "+" : "-"}
                      {money(Math.abs(diff))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          Best structure in {other.name}:{" "}
          <span className="text-foam">
            {ENTITY_LABELS[compared.recommended]}
          </span>
          . Difference is year-1 after-tax cash versus your current residency.
        </p>
      </div>
    </div>
  );
}

function StateCard({ state }: { state: StateTaxInfo }) {
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <div className="rounded-xl border border-line p-4">
        <p className="text-xs uppercase tracking-wider text-muted">
          Individual income tax
        </p>
        <p className="mt-1 text-foam">{state.structureLabel}</p>
        {state.hasIncomeTax ? (
          <ul className="mt-2 space-y-1 text-xs text-muted">
            <li>Top rate: {(state.individualRate * 100).toFixed(2)}%</li>
            <li>
              Standard deduction: {money(state.deductionSingle)} single /{" "}
              {money(state.deductionMarried)} married
            </li>
            {state.localAvgPctOfAgi > 0 && (
              <li>
                Local income tax (statewide average):{" "}
                {state.localAvgPctOfAgi}% of AGI
              </li>
            )}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-muted">No tax on wage income.</p>
        )}
      </div>

      <div className="rounded-xl border border-line p-4">
        <p className="text-xs uppercase tracking-wider text-muted">
          Business tax
        </p>
        <p className="mt-1 text-foam">
          {state.corporateTopRate > 0
            ? `Corporate income tax: ${(state.corporateTopRate * 100).toFixed(2)}% top rate`
            : "No corporate income tax"}
        </p>
        <ul className="mt-2 space-y-1 text-xs text-muted">
          {state.corporateNote && <li>{state.corporateNote}</li>}
          {state.entityTaxNote && (
            <li>Not modeled: {state.entityTaxNote}</li>
          )}
          {!state.corporateNote && !state.entityTaxNote && (
            <li>No other business taxes flagged for this state.</li>
          )}
        </ul>
      </div>

      <div className="rounded-xl border border-line p-4 md:col-span-2">
        <p className="text-xs uppercase tracking-wider text-muted">
          Notes and source
        </p>
        <p className="mt-1 text-xs text-muted">{state.notes}</p>
        <p className="mt-2 text-xs text-muted">
          Source:{" "}
          <a
            className="text-mint underline underline-offset-2"
            href={state.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Tax Foundation state individual income tax table
          </a>{" "}
          (as of {state.asOf}). Credits, phase-outs, and payroll taxes are not
          modeled.
        </p>
      </div>
    </div>
  );
}

function Row({
  label,
  values,
  emphasize,
  mint,
  recommendedIdx,
}: {
  label: string;
  values: string[];
  emphasize?: boolean;
  mint?: boolean;
  recommendedIdx?: number;
}) {
  return (
    <tr className="border-b border-line/60">
      <td
        className={`py-2.5 pr-3 text-muted ${emphasize || mint ? "font-semibold text-foam" : ""}`}
      >
        {label}
      </td>
      {values.map((v, i) => (
        <td
          key={`${label}-${i}`}
          className={`py-2.5 pr-3 ${
            mint
              ? i === recommendedIdx
                ? "font-bold text-mint"
                : "font-semibold"
              : emphasize
                ? "font-medium"
                : ""
          }`}
        >
          {v}
        </td>
      ))}
    </tr>
  );
}

function simplify(text: string): string {
  return text
    .replace(
      /S-corp payroll-tax savings on distributions beat sole-prop SE tax/gi,
      "Paying yourself a salary and taking the rest as owner draws can cut self-employment tax versus keeping everything on Schedule C",
    )
    .replace(/double tax/gi, "getting taxed twice")
    .replace(/modeled after-tax cash/gi, "estimated take-home");
}
