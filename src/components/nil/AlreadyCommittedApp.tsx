"use client";

import { useMemo, useState } from "react";
import { money } from "@/lib/format";
import {
  nilLawFor,
  nilStatusShort,
  PLANNING_STATES,
  PLANNING_TAX_YEAR,
  sampleProfile,
} from "@/lib/nil/planning";
import { FEDERAL_NIL_BILL, NIL_LAWS_AS_OF } from "@/lib/nil/state-nil-laws";
import { nonresidentIncomeTax } from "@/lib/tax/state";
import { runComparison } from "@/lib/tax/engine";
import type { FilingStatus, OutOfStateAppearance } from "@/lib/types";
import { NilLawCard } from "./NilLawCard";

const DEFAULT_STATE = "TX";
const DEFAULT_DEAL = 200000;

type Appearance = OutOfStateAppearance;

export function AlreadyCommittedApp() {
  const [playState, setPlayState] = useState(DEFAULT_STATE);
  const [nilIncome, setNilIncome] = useState(DEFAULT_DEAL);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>("single");
  const [appearances, setAppearances] = useState<Appearance[]>([]);

  const stateInfo = PLANNING_STATES.find((s) => s.code === playState)!;
  const outOfState = useMemo(
    () => appearances.filter((a) => a.state && a.state !== playState && a.amount > 0),
    [appearances, playState],
  );

  const comparison = useMemo(
    () =>
      runComparison(
        sampleProfile({ nilIncome, filingStatus, state: playState, appearances: outOfState }),
      ),
    [nilIncome, filingStatus, playState, outOfState],
  );

  const baseline = useMemo(
    () => runComparison(sampleProfile({ nilIncome, filingStatus, state: playState })),
    [nilIncome, filingStatus, playState],
  );

  const recommended = comparison.results.find((r) => r.entity === comparison.recommended)!;
  const recommendedBaseline = baseline.results.find((r) => r.entity === comparison.recommended)!;
  const awayImpact = recommendedBaseline.afterTaxCash - recommended.afterTaxCash;

  // Rough nonresident tax by state, on gross NIL income sourced there.
  const nonresidentRows = useMemo(() => {
    const byState = new Map<string, number>();
    for (const a of outOfState) {
      byState.set(a.state, (byState.get(a.state) ?? 0) + a.amount);
    }
    const total = Math.max(1, nilIncome);
    return [...byState.entries()].map(([code, amount]) => {
      const info = PLANNING_STATES.find((s) => s.code === code)!;
      const share = Math.min(1, amount / total);
      return {
        code,
        name: info.name,
        amount,
        share,
        hasIncomeTax: info.hasIncomeTax,
        estimate: info.hasIncomeTax
          ? nonresidentIncomeTax(code, filingStatus, amount, share)
          : 0,
      };
    });
  }, [outOfState, nilIncome, filingStatus]);

  const quarterly = recommended.totalTax / 4;

  function updateAppearance(id: string, patch: Partial<Appearance>) {
    setAppearances((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function addAppearance() {
    const other = PLANNING_STATES.find((s) => s.code !== playState && s.hasIncomeTax);
    setAppearances((prev) => [
      ...prev,
      { id: `app-${Date.now()}`, state: other?.code ?? "", amount: 0 },
    ]);
  }

  function removeAppearance(id: string) {
    setAppearances((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-12">
      <header className="animate-rise">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mint">
          Already committed
        </p>
        <h1 className="font-display mt-3 text-4xl font-extrabold text-foam sm:text-5xl">
          Planning for the state you play in
        </h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted">
          Enter the state where you play and an estimate of your NIL income. We show
          which state returns you may need, a quarterly estimate to set aside, the best
          structure for your state, and a checklist.
        </p>
      </header>

      {/* Inputs */}
      <section className="panel grid gap-5 p-5 sm:grid-cols-3 sm:p-6">
        <label className="block text-sm text-muted">
          State where you play
          <select
            className="input-field mt-2"
            value={playState}
            onChange={(e) => setPlayState(e.target.value)}
          >
            {PLANNING_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
                {s.hasIncomeTax ? "" : " (no income tax)"}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-muted">
          Expected NIL income (per year)
          <input
            type="number"
            min={0}
            step={5000}
            className="input-field mt-2"
            value={nilIncome}
            onChange={(e) => setNilIncome(Math.max(0, Number(e.target.value) || 0))}
          />
        </label>
        <label className="block text-sm text-muted">
          Filing status
          <select
            className="input-field mt-2"
            value={filingStatus}
            onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
          >
            <option value="single">Single</option>
            <option value="mfj">Married filing jointly</option>
          </select>
        </label>

        <div className="sm:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg text-foam">Away games and deals in other states</h2>
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={addAppearance}>
              Add a state
            </button>
          </div>
          <p className="mt-1 text-xs text-muted">
            Add the states where you earned NIL income outside your home state (for
            example, a deal filmed in another state or an appearance there). Amounts
            are part of the NIL income above.
          </p>
          {appearances.length > 0 && (
            <ul className="mt-3 space-y-2">
              {appearances.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3">
                  <select
                    className="input-field max-w-xs"
                    value={a.state}
                    onChange={(e) => updateAppearance(a.id, { state: e.target.value })}
                    aria-label="Appearance state"
                  >
                    {PLANNING_STATES.filter((s) => s.code !== playState).map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name}
                        {s.hasIncomeTax ? "" : " (no income tax)"}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    className="input-field max-w-[12rem]"
                    value={a.amount}
                    onChange={(e) =>
                      updateAppearance(a.id, { amount: Math.max(0, Number(e.target.value) || 0) })
                    }
                    aria-label="Income sourced to this state"
                  />
                  <button
                    type="button"
                    className="text-xs text-muted underline underline-offset-2 hover:text-coral"
                    onClick={() => removeAppearance(a.id)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Which returns */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">Which state returns you may need</h2>
          <p className="mt-1 text-xs text-muted">
            Based on the state where you play and the states you added above. Filing
            rules and thresholds differ, so confirm each state&apos;s requirements.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          <li className="rounded-xl border border-line p-4">
            <p className="text-xs uppercase tracking-wider text-muted">Resident return</p>
            <p className="mt-1 text-foam">
              {stateInfo.hasIncomeTax
                ? `${stateInfo.name} resident income tax return`
                : `${stateInfo.name} has no individual income tax on wages`}
            </p>
            <p className="mt-2 text-xs text-muted">
              {stateInfo.hasIncomeTax
                ? `Estimated state income tax on this income (recommended structure): ${money(recommended.stateIncomeTax)}${
                    stateInfo.localAvgPctOfAgi > 0
                      ? `, plus a statewide average local tax of ${stateInfo.localAvgPctOfAgi}% of AGI (not shown here).`
                      : "."
                  }`
                : "Check whether any local or other state filing applies to you."}
            </p>
          </li>
          <li className="rounded-xl border border-line p-4">
            <p className="text-xs uppercase tracking-wider text-muted">Nonresident returns</p>
            {nonresidentRows.length === 0 ? (
              <p className="mt-1 text-xs text-muted">
                No out-of-state income added. Add states above if you earned NIL outside{" "}
                {stateInfo.name}.
              </p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {nonresidentRows.map((row) => (
                  <li key={row.code}>
                    <span className="text-foam">{row.name}</span>{" "}
                    <span className="text-xs text-muted">
                      on {money(row.amount)} sourced there
                    </span>
                    <span className="block text-xs text-muted">
                      {row.hasIncomeTax
                        ? `Nonresident return likely. Rough tax on the gross amount here: ${money(row.estimate)} (before business costs and any salary split).`
                        : "No individual income tax here, so no nonresident income-tax return is expected."}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>
        {outOfState.length > 0 && (
          <p className="text-sm text-muted">
            In the calculator, away-state income lowers the recommended structure&apos;s
            year-1 after-tax cash by{" "}
            <span className={awayImpact > 0 ? "text-coral" : "text-mint"}>
              {money(Math.abs(awayImpact))}
            </span>{" "}
            compared with keeping it all in {stateInfo.name}. That figure taxes only the
            business-profit share of the away income, not any salary. It also does not
            model a credit for taxes paid to other states. Confirm the nonresident
            figures with a tax professional before you rely on them.
          </p>
        )}
      </section>

      {/* Best structure */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">Best structure in {stateInfo.name}</h2>
          <p className="mt-1 text-xs text-muted">
            Year-1 after-tax cash on the NIL income above, tax year {PLANNING_TAX_YEAR}.
            Planner recommendation: <span className="text-foam">{recommended.label}</span>.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <th className="py-2 pr-3 font-medium">Structure</th>
                <th className="py-2 pr-3 font-medium">After-tax cash</th>
                <th className="py-2 pr-3 font-medium">Federal income tax</th>
                <th className="py-2 pr-3 font-medium">State income tax</th>
                <th className="py-2 pr-3 font-medium">Total tax</th>
              </tr>
            </thead>
            <tbody className="text-foam">
              {comparison.results.map((r) => (
                <tr
                  key={r.entity}
                  className={`border-b border-line/60 ${
                    r.entity === comparison.recommended ? "bg-mint/5" : ""
                  }`}
                >
                  <td className="py-2.5 pr-3">
                    {r.label}
                    {r.entity === comparison.recommended && (
                      <span className="ml-2 rounded bg-mint/15 px-1.5 py-0.5 text-[10px] text-mint">
                        Recommended
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">{money(r.afterTaxCash)}</td>
                  <td className="py-2.5 pr-3">{money(r.federalIncomeTax)}</td>
                  <td className="py-2.5 pr-3">{money(r.stateIncomeTax)}</td>
                  <td className="py-2.5 pr-3">{money(r.totalTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {comparison.recommendationReasons.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {comparison.recommendationReasons.slice(0, 3).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
        {stateInfo.entityTaxNote && (
          <p className="rounded-lg border border-sun/40 bg-sun/10 p-3 text-xs text-sun">
            Not modeled in {stateInfo.name}: {stateInfo.entityTaxNote}
          </p>
        )}
        {stateInfo.corporateNote && (
          <p className="text-xs text-muted">{stateInfo.corporateNote}</p>
        )}
      </section>

      {/* Quarterly */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">Quarterly estimated tax</h2>
          <p className="mt-1 text-xs text-muted">
            Planning figure only. It uses the recommended structure&apos;s total tax
            from the calculator, divided by four. Withholding (for example, payroll on
            an S corp salary) and your other income change the real amount.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs uppercase tracking-wider text-muted">Set aside per quarter</p>
            <p className="mt-1 font-display text-3xl text-mint">{money(quarterly)}</p>
            <p className="mt-1 text-xs text-muted">
              {money(recommended.totalTax)} per year, recommended structure
            </p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs uppercase tracking-wider text-muted">Reminder dates</p>
            <ul className="mt-2 space-y-1.5 text-sm text-foam">
              <li>Federal: April 15, June 15, September 15, January 15</li>
              <li>
                {stateInfo.hasIncomeTax
                  ? `${stateInfo.name}: check your state revenue agency for its estimated-payment dates`
                  : `${stateInfo.name}: no state income tax on wages, so no state estimates`}
              </li>
            </ul>
            <p className="mt-2 text-xs text-muted">
              Federal estimated payments are generally needed when you expect to owe
              $1,000 or more after withholding.
            </p>
          </div>
        </div>
      </section>

      {/* NIL law */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">{stateInfo.name} NIL law</h2>
          <p className="mt-1 text-xs text-muted">
            Status: {nilStatusShort(nilLawFor(playState))}. Disclosure, agent, and
            school-pay rules that apply to your deals. As of {NIL_LAWS_AS_OF}.
          </p>
        </div>
        <NilLawCard code={playState} />
      </section>

      {/* Checklist */}
      <section className="panel space-y-6 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">Your checklist for {stateInfo.name}</h2>
          <p className="mt-1 text-xs text-muted">
            Tick items as you go. Your progress is not saved.
          </p>
        </div>
        <ChecklistGroup
          title="Before your next deal"
          items={[
            `Confirm your tax residency is ${stateInfo.name}, and keep proof (lease, voter registration, driver's license).`,
            `Check your ${stateInfo.name} NIL disclosure rule and deadline (see the NIL law section above) and any school policy.`,
            "Submit third-party deals of $600 or more through NIL Go (College Sports Commission) under the House settlement.",
            "Ask for the payment terms in writing: who pays you, when, and whether the payer withholds tax.",
          ]}
        />
        <ChecklistGroup
          title="Every quarter"
          items={[
            "Set aside the quarterly amount above in a separate savings account.",
            "Make federal estimated payments if you owe $1,000 or more after withholding.",
            stateInfo.hasIncomeTax
              ? `Make ${stateInfo.name} estimated payments on your state's schedule.`
              : `No ${stateInfo.name} estimated payments are needed for wage income.`,
            "Log each appearance or deal: date, location, payer, and gross amount (this sources your income to the right state).",
          ]}
        />
        <ChecklistGroup
          title="Each filing season"
          items={[
            stateInfo.hasIncomeTax
              ? `File your ${stateInfo.name} resident return.`
              : `No ${stateInfo.name} income-tax return for wages. Check for any local or other filings.`,
            ...(nonresidentRows.some((r) => r.hasIncomeTax)
              ? ["File nonresident returns in each state listed above that has an income tax."]
              : ["Check whether any state where you earned income requires a return."]),
            "Keep a copy of every 1099 and NIL contract. Use them for your federal and state returns.",
            "If you formed an LLC or corporation, file its own return (for example, Form 1065, 1120-S, or 1120).",
          ]}
        />
        <ChecklistGroup
          title="If you are thinking about a business entity"
          items={[
            `Check ${stateInfo.name} filing fees, annual reports, and any entity-level taxes before you form an LLC or corporation.`,
            "Keep a separate bank account for NIL income and business expenses.",
            "For an S corp, run payroll and pay a reasonable salary before taking distributions.",
          ]}
        />
        <ChecklistGroup
          title="Watch for changes"
          items={[
            `${FEDERAL_NIL_BILL.name} ${FEDERAL_NIL_BILL.status} ${FEDERAL_NIL_BILL.effect}`,
            "State NIL laws change often. Recheck your state's rules each year before you sign.",
          ]}
        />
      </section>

      <p className="text-xs text-muted">
        Planning estimates only, not legal or tax advice. Federal tax, state tax and
        NIL law are not the same thing as your school&apos;s own policies. Confirm with
        a tax professional and your compliance office before you act.
      </p>
    </div>
  );
}

function ChecklistGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-display text-base text-foam">{title}</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={item}>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
              <input type="checkbox" className="mt-1 accent-mint" />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
