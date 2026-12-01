"use client";

import { useMemo, useState } from "react";
import { money, pct } from "@/lib/format";
import {
  nilStatusShort,
  PLANNING_STATES,
  PLANNING_TAX_YEAR,
  rankState,
  schoolsInState,
} from "@/lib/nil/planning";
import {
  FEDERAL_NIL_BILL,
  NIL_LAWS_AS_OF,
  SCHOOL_PAY_LABEL,
} from "@/lib/nil/state-nil-laws";
import type { FilingStatus } from "@/lib/types";
import { NilLawCard } from "./NilLawCard";

const DEFAULT_STATES = ["FL", "TX", "CA"];
const DEFAULT_DEAL = 200000;

function taxSummary(code: string): string {
  const s = PLANNING_STATES.find((x) => x.code === code)!;
  if (!s.hasIncomeTax) return "No income tax on wages";
  return `${s.structureLabel}, top ${(s.individualRate * 100).toFixed(2)}%`;
}

export function ChoosingSchoolApp() {
  const [nilIncome, setNilIncome] = useState(DEFAULT_DEAL);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>("single");
  const [selected, setSelected] = useState<string[]>(DEFAULT_STATES);
  const [shortlist, setShortlist] = useState<string[]>([]);

  const rankings = useMemo(
    () =>
      selected
        .map((code) => rankState({ nilIncome, filingStatus, state: code }))
        .sort((a, b) => b.bestCash - a.bestCash),
    [selected, nilIncome, filingStatus],
  );
  const topCash = rankings[0]?.bestCash ?? 0;

  const shortlistRows = useMemo(() => {
    const byCode = new Map(rankings.map((r) => [r.code, r]));
    return shortlist
      .map((key) => {
        const [name, code] = key.split("|");
        const school = schoolsInState(code).find((s) => s.name === name);
        const rank = byCode.get(code);
        return school && rank ? { key, school, rank } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.rank.bestCash - a.rank.bestCash);
  }, [shortlist, rankings]);

  function toggleState(code: string) {
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
    if (selected.includes(code)) {
      // Dropping a state also removes its schools from the shortlist.
      setShortlist((prev) => prev.filter((k) => !k.endsWith(`|${code}`)));
    }
  }

  function toggleSchool(key: string) {
    setShortlist((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-12">
      <header className="animate-rise">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mint">
          Before you commit
        </p>
        <h1 className="font-display mt-3 text-4xl font-extrabold text-foam sm:text-5xl">
          Choosing a school
        </h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted">
          Pick the states you are considering. We run the same sample NIL deal
          through each state&apos;s income tax rules and rank them by year-1
          after-tax cash. Each state&apos;s NIL law is shown next to its tax
          result. Then pick schools from the states you are considering.
        </p>
      </header>

      {/* Inputs */}
      <section className="panel space-y-6 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-muted">
            Sample NIL deal income (per year)
            <input
              type="number"
              min={0}
              step={5000}
              className="input-field mt-2 max-w-xs"
              value={nilIncome}
              onChange={(e) => setNilIncome(Math.max(0, Number(e.target.value) || 0))}
            />
            <span className="mt-2 block text-xs">
              The same amount is used for every state.
            </span>
          </label>
          <label className="block text-sm text-muted">
            Filing status
            <select
              className="input-field mt-2 max-w-xs"
              value={filingStatus}
              onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
            >
              <option value="single">Single</option>
              <option value="mfj">Married filing jointly</option>
            </select>
            <span className="mt-2 block text-xs">
              No other wages or expenses are included, so only the state changes.
            </span>
          </label>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg text-foam">
              States you are considering
            </h2>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                className="btn-ghost px-3 py-1.5 text-xs"
                onClick={() => setSelected(PLANNING_STATES.map((s) => s.code))}
              >
                Select all
              </button>
              <button
                type="button"
                className="btn-ghost px-3 py-1.5 text-xs"
                onClick={() => {
                  setSelected([]);
                  setShortlist([]);
                }}
              >
                Clear
              </button>
            </div>
          </div>
          <p className="mt-1 text-xs text-muted">
            Select as many as you need. If you are being recruited in several
            states, add them all.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {PLANNING_STATES.map((s) => {
              const on = selected.includes(s.code);
              return (
                <button
                  key={s.code}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleState(s.code)}
                  className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                    on
                      ? "border-mint bg-mint/15 text-foam"
                      : "border-line text-muted hover:border-mint/40 hover:text-foam"
                  }`}
                >
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-[11px] text-muted">
                    {s.code} · {schoolsInState(s.code).length} D1 schools
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ranking */}
      <section className="panel p-5 sm:p-6">
        <h2 className="font-display text-xl text-foam">
          States ranked by year-1 after-tax cash
        </h2>
        <p className="mt-1 text-xs text-muted">
          Sample deal of {money(nilIncome)} for {filingStatus === "mfj" ? "married filing jointly" : "a single filer"},
          tax year {PLANNING_TAX_YEAR}. Each row uses the best structure for
          that state. NIL law status is shown for context and is not part of the
          ranking.
        </p>

        {rankings.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            Select at least one state to see the ranking.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">State</th>
                  <th className="py-2 pr-3 font-medium">Best structure</th>
                  <th className="py-2 pr-3 font-medium">After-tax cash</th>
                  <th className="py-2 pr-3 font-medium">Vs. top state</th>
                  <th className="py-2 pr-3 font-medium">State income tax</th>
                  <th className="py-2 pr-3 font-medium">NIL law</th>
                </tr>
              </thead>
              <tbody className="text-foam">
                {rankings.map((r, i) => {
                  const gap = r.bestCash - topCash;
                  return (
                    <tr key={r.code} className="border-b border-line/60 align-top">
                      <td className="py-3 pr-3 text-muted">{i + 1}</td>
                      <td className="py-3 pr-3 font-medium">
                        {r.name}
                        <span className="block text-xs text-muted">
                          {schoolsInState(r.code).length} D1 schools
                        </span>
                      </td>
                      <td className="py-3 pr-3">{r.bestLabel}</td>
                      <td className="py-3 pr-3 font-semibold">{money(r.bestCash)}</td>
                      <td
                        className={`py-3 pr-3 ${gap === 0 ? "text-mint" : "text-coral"}`}
                      >
                        {gap === 0 ? "Top" : `-${money(Math.abs(gap))}`}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {taxSummary(r.code)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {nilStatusShort(r.nilLaw)}
                        <span className="block">
                          {r.nilLaw ? SCHOOL_PAY_LABEL[r.nilLaw.schoolPay] : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Schools */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">Schools in your states</h2>
          <p className="mt-1 text-xs text-muted">
            Every NCAA Division I school in each selected state (365 total, including
            schools moving up to Division I). Check the schools you are considering to
            build a shortlist.
          </p>
        </div>

        {rankings.length === 0 && (
          <p className="text-sm text-muted">Select a state first.</p>
        )}

        <div className="space-y-3">
          {rankings.map((r) => {
            const schools = schoolsInState(r.code);
            const checked = shortlist.filter((k) => k.endsWith(`|${r.code}`)).length;
            return (
              <details
                key={r.code}
                className="group rounded-xl border border-line bg-ink/30 p-4 open:bg-ink/50"
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-foam">{r.name}</span>
                  <span className="text-xs text-muted">
                    {schools.length === 0
                      ? "No NCAA Division I schools"
                      : `${schools.length} Division I schools`}
                    {checked > 0 ? ` · ${checked} on shortlist` : ""}
                  </span>
                </summary>
                {schools.length > 0 && (
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {schools.map((school) => {
                      const key = `${school.name}|${school.state}`;
                      const on = shortlist.includes(key);
                      return (
                        <li key={key}>
                          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line/60 p-2.5 text-sm hover:border-mint/40">
                            <input
                              type="checkbox"
                              className="mt-1 accent-mint"
                              checked={on}
                              onChange={() => toggleSchool(key)}
                            />
                            <span>
                              <span className="block text-foam">
                                {school.name}
                                {school.transitioning && (
                                  <span className="ml-2 rounded bg-sun/15 px-1.5 py-0.5 text-[10px] text-sun">
                                    moving to D1
                                  </span>
                                )}
                              </span>
                              <span className="block text-xs text-muted">
                                {school.conference}
                              </span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </details>
            );
          })}
        </div>

        {shortlist.length > 0 && (
          <div className="rounded-xl border border-mint/40 bg-mint/5 p-4">
            <h3 className="font-display text-lg text-foam">
              Your shortlist ({shortlistRows.length})
            </h3>
            <p className="mt-1 text-xs text-muted">
              Schools are ranked by their state&apos;s year-1 after-tax cash on the sample deal.
            </p>
            <ul className="mt-3 divide-y divide-line/60 text-sm">
              {shortlistRows.map(({ key, school, rank }) => (
                <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <span className="text-foam">{school.name}</span>{" "}
                    <span className="text-xs text-muted">
                      {rank.name} · {school.conference}
                    </span>
                  </span>
                  <span className="text-foam">
                    {money(rank.bestCash)}
                    <span className="ml-2 text-xs text-muted">{rank.bestLabel}</span>
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="btn-ghost mt-3 px-3 py-1.5 text-xs"
              onClick={() => setShortlist([])}
            >
              Clear shortlist
            </button>
          </div>
        )}
      </section>

      {/* State rules */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl text-foam">State rules</h2>
          <p className="mt-1 text-xs text-muted">
            Income tax and NIL law for each selected state. Tax rules are as of{" "}
            {rankings[0]?.stateInfo.asOf ?? "January 1, 2026"}. NIL law is as of{" "}
            {NIL_LAWS_AS_OF}.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {rankings.map((r) => (
            <article key={r.code} className="panel space-y-4 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-lg text-foam">{r.name}</h3>
                <span className="text-xs text-muted">{taxSummary(r.code)}</span>
              </div>
              <ul className="space-y-1 text-xs text-muted">
                <li>
                  Standard deduction: {money(r.stateInfo.deductionSingle)} single /{" "}
                  {money(r.stateInfo.deductionMarried)} married
                </li>
                {r.stateInfo.localAvgPctOfAgi > 0 && (
                  <li>
                    Local income tax (statewide average): {r.stateInfo.localAvgPctOfAgi}% of AGI
                  </li>
                )}
                <li>
                  Corporate tax:{" "}
                  {r.stateInfo.corporateTopRate > 0
                    ? pct(r.stateInfo.corporateTopRate, 2)
                    : "none"}
                </li>
              </ul>
              <NilLawCard code={r.code} />
            </article>
          ))}
        </div>
      </section>

      {/* Disclaimers */}
      <section className="panel space-y-3 p-5 text-sm text-muted sm:p-6">
        <h2 className="font-display text-lg text-foam">What this does not show</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            The ranking compares tax on the same sample deal only. It does not include
            the school&apos;s offer, playing time, coaching, cost of living, housing, or
            travel.
          </li>
          <li>
            Federal tax is the same in every state, so only state tax changes the
            ranking. Arkansas school-paid NIL income is exempt from state income tax;
            this calculator does not model that exemption.
          </li>
          <li>
            Pending federal change: the {FEDERAL_NIL_BILL.name} {FEDERAL_NIL_BILL.status}{" "}
            {FEDERAL_NIL_BILL.effect}
          </li>
          <li>
            Under the House v. NCAA settlement, the College Sports Commission reviews
            third-party NIL deals of $600 or more through NIL Go. This applies across
            states, not just to the ones here.
          </li>
          <li>
            Not legal or tax advice. Confirm current rules with your state legislature
            and a tax professional before you decide.
          </li>
        </ul>
      </section>
    </div>
  );
}
