"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { money, pct } from "@/lib/format";
import {
  readAlreadyCommittedDraft,
  saveAlreadyCommittedDraft,
} from "@/lib/nil/already-committed-draft";
import {
  clearCommittedSchool,
  readCommittedSchool,
  subscribeCommittedSchool,
} from "@/lib/nil/offers";
import {
  nilLawFor,
  nilStatusShort,
  PLANNING_STATES,
  PLANNING_TAX_YEAR,
  sampleProfile,
} from "@/lib/nil/planning";
import {
  ACTIVITY_LABEL,
  ACTIVITY_SOURCING_NOTE,
  activityGetsNonresidentIncomeTax,
  COMMON_NEXUS_SALES,
  COMMON_NEXUS_TRANSACTIONS,
  NIL_INCOME_ACTIVITIES,
} from "@/lib/nil/sourcing";
import {
  combinedSalesTaxRate,
  estimateMerchSalesTax,
  SALES_TAX_RATES_AS_OF,
} from "@/lib/nil/sales-tax";
import { FEDERAL_NIL_BILL, NIL_LAWS_AS_OF } from "@/lib/nil/state-nil-laws";
import { nonresidentIncomeTax } from "@/lib/tax/state";
import { runComparison } from "@/lib/tax/engine";
import { useTaxDataVersion } from "@/lib/tax/use-tax-data";
import type {
  FilingStatus,
  MerchStateSales,
  NilIncomeActivity,
  OutOfStateAppearance,
} from "@/lib/types";
import { NilLawCard } from "./NilLawCard";

const DEFAULT_STATE = "TX";
const DEFAULT_DEAL = 200000;

type Appearance = OutOfStateAppearance;

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export function AlreadyCommittedApp() {
  const committed = useSyncExternalStore(
    subscribeCommittedSchool,
    readCommittedSchool,
    () => null,
  );
  const [playState, setPlayState] = useState(DEFAULT_STATE);
  const [nilIncome, setNilIncome] = useState(DEFAULT_DEAL);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>("single");
  const [appearances, setAppearances] = useState<Appearance[]>([]);
  const [merchSales, setMerchSales] = useState<MerchStateSales[]>([]);
  /** Once the athlete edits inputs, stop auto-applying the committed-school seed. */
  const [manual, setManual] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  // Restore session draft after mount (SSR-safe) so Planner → back keeps deals.
  useEffect(() => {
    const saved = readAlreadyCommittedDraft();
    if (saved) {
      setPlayState(saved.playState);
      setNilIncome(saved.nilIncome);
      setFilingStatus(saved.filingStatus);
      setAppearances(saved.appearances);
      setMerchSales(saved.merchSales);
      setManual(saved.manual);
    }
    setDraftReady(true);
  }, []);

  // Persist calculator inputs so soft navigation does not wipe them.
  useEffect(() => {
    if (!draftReady) return;
    saveAlreadyCommittedDraft({
      playState,
      nilIncome,
      filingStatus,
      appearances,
      merchSales,
      manual,
    });
  }, [
    draftReady,
    playState,
    nilIncome,
    filingStatus,
    appearances,
    merchSales,
    manual,
  ]);

  // A new Commit from Choosing a School must re-seed even if Clear left manual=true.
  useEffect(() => {
    if (!committed) return;
    setPlayState(committed.state);
    setNilIncome(Math.max(0, committed.yearlyNilIncome));
    setFilingStatus(committed.filingStatus);
    setManual(false);
  }, [committed?.committedAt]);

  const effectivePlayState = manual ? playState : (committed?.state ?? playState);
  const effectiveNilIncome = manual
    ? nilIncome
    : (committed ? Math.max(0, committed.yearlyNilIncome) : nilIncome);
  const effectiveFilingStatus = manual
    ? filingStatus
    : (committed?.filingStatus ?? filingStatus);

  const stateInfo = PLANNING_STATES.find((s) => s.code === effectivePlayState)!;
  const taxVersion = useTaxDataVersion();
  const outOfState = useMemo(
    () =>
      appearances.filter(
        (a) => a.state && a.state !== effectivePlayState && a.amount > 0,
      ),
    [appearances, effectivePlayState],
  );

  const comparison = useMemo(
    () =>
      runComparison(
        sampleProfile({
          nilIncome: effectiveNilIncome,
          filingStatus: effectiveFilingStatus,
          state: effectivePlayState,
          appearances: outOfState,
          merchSalesByState: merchSales,
        }),
      ),
    [
      effectiveNilIncome,
      effectiveFilingStatus,
      effectivePlayState,
      outOfState,
      merchSales,
      taxVersion,
    ],
  );

  const baseline = useMemo(
    () =>
      runComparison(
        sampleProfile({
          nilIncome: effectiveNilIncome,
          filingStatus: effectiveFilingStatus,
          state: effectivePlayState,
        }),
      ),
    [effectiveNilIncome, effectiveFilingStatus, effectivePlayState, taxVersion],
  );

  const recommended = comparison.results.find((r) => r.entity === comparison.recommended)!;
  const recommendedBaseline = baseline.results.find((r) => r.entity === comparison.recommended)!;
  const awayImpact = recommendedBaseline.afterTaxCash - recommended.afterTaxCash;

  // Rough nonresident tax by state — service income only (appearance / social-ads).
  const nonresidentRows = useMemo(() => {
    const byState = new Map<string, number>();
    for (const a of outOfState) {
      if (!activityGetsNonresidentIncomeTax(a.activity)) continue;
      byState.set(a.state, (byState.get(a.state) ?? 0) + a.amount);
    }
    const total = Math.max(1, effectiveNilIncome);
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
          ? nonresidentIncomeTax(code, effectiveFilingStatus, amount, share)
          : 0,
      };
    });
  }, [outOfState, effectiveNilIncome, effectiveFilingStatus, taxVersion]);

  /**
   * Per-deal away-state calculator rows.
   * Tax is computed once per state on service income, then allocated across
   * that state's appearance/social deals so totals stay consistent.
   */
  const awayDealRows = useMemo(() => {
    const home = effectivePlayState;
    const total = Math.max(1, effectiveNilIncome);
    const away = appearances.filter(
      (a) => a.state && a.amount > 0 && a.state !== home,
    );

    const serviceByState = new Map<string, number>();
    for (const a of away) {
      if (!activityGetsNonresidentIncomeTax(a.activity)) continue;
      serviceByState.set(
        a.state,
        (serviceByState.get(a.state) ?? 0) + a.amount,
      );
    }

    const taxByState = new Map<string, number>();
    for (const [code, amount] of serviceByState) {
      const info = PLANNING_STATES.find((s) => s.code === code);
      if (!info?.hasIncomeTax) {
        taxByState.set(code, 0);
        continue;
      }
      const share = Math.min(1, amount / total);
      taxByState.set(
        code,
        nonresidentIncomeTax(code, effectiveFilingStatus, amount, share),
      );
    }

    return away.map((a) => {
      const activity = a.activity ?? "appearance";
      const info = PLANNING_STATES.find((s) => s.code === a.state);
      const drivesNr = activityGetsNonresidentIncomeTax(activity);
      const hasIncomeTax = info?.hasIncomeTax ?? false;
      const stateService = serviceByState.get(a.state) ?? 0;
      const stateTax = taxByState.get(a.state) ?? 0;
      const estimatedTax =
        drivesNr && hasIncomeTax && stateService > 0
          ? Math.round(stateTax * (a.amount / stateService))
          : 0;
      return {
        id: a.id,
        state: a.state,
        name: info?.name ?? a.state,
        activity,
        amount: a.amount,
        drivesNr,
        hasIncomeTax,
        estimatedTax,
        returnLikely: drivesNr && hasIncomeTax,
        isAway: true as const,
      };
    });
  }, [appearances, effectiveNilIncome, effectiveFilingStatus, effectivePlayState]);

  const awayIncomeTotal = awayDealRows.reduce((s, r) => s + r.amount, 0);
  const awayTaxTotal = nonresidentRows.reduce((s, r) => s + r.estimate, 0);
  const awayReturnCount = new Set(
    awayDealRows.filter((r) => r.returnLikely).map((r) => r.state),
  ).size;

  const merchTax = useMemo(
    () => estimateMerchSalesTax(merchSales),
    [merchSales],
  );
  const merchTaxById = useMemo(() => {
    const map = new Map<
      string,
      { rate: number; estimatedTax: number; flagged: boolean }
    >();
    for (const r of merchSales) {
      const rate = combinedSalesTaxRate(r.state);
      const flagged =
        r.sales >= COMMON_NEXUS_SALES ||
        r.transactions >= COMMON_NEXUS_TRANSACTIONS;
      map.set(r.id, {
        rate,
        estimatedTax: Math.round(r.sales * rate),
        flagged,
      });
    }
    return map;
  }, [merchSales]);

  const quarterly = recommended.totalTax / 4;

  function touchInputs() {
    if (!manual) {
      setPlayState(effectivePlayState);
      setNilIncome(effectiveNilIncome);
      setFilingStatus(effectiveFilingStatus);
      setManual(true);
    }
  }

  function updateAppearance(id: string, patch: Partial<Appearance>) {
    setAppearances((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function addAppearance() {
    const other = PLANNING_STATES.find(
      (s) => s.code !== effectivePlayState && s.hasIncomeTax,
    );
    setAppearances((prev) => [
      ...prev,
      {
        id: uid(),
        state: other?.code ?? "CA",
        amount: 0,
        activity: "appearance",
      },
    ]);
  }

  function removeAppearance(id: string) {
    setAppearances((prev) => prev.filter((a) => a.id !== id));
  }

  function updateMerch(id: string, patch: Partial<MerchStateSales>) {
    setMerchSales((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
  }

  function addMerch() {
    const other = PLANNING_STATES.find((s) => s.code !== effectivePlayState);
    setMerchSales((prev) => [
      ...prev,
      { id: uid(), state: other?.code ?? "CA", sales: 0, transactions: 0 },
    ]);
  }

  function removeMerch(id: string) {
    setMerchSales((prev) => prev.filter((r) => r.id !== id));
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

      {committed && (
        <section className="rounded-xl border border-mint/40 bg-mint/5 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint">
                From Choosing a School
              </p>
              <h2 className="font-display mt-2 text-xl text-foam">
                {committed.schoolName}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {committed.conference} · {stateInfo.name}
                {" · "}
                {committed.offerBasis === "yearly"
                  ? `${money(committed.offerAmount)} per year`
                  : `${money(committed.offerAmount)} total over ${committed.offerYears} years`}
                {" → "}
                {money(committed.yearlyNilIncome)} modeled yearly
              </p>
            </div>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => {
                touchInputs();
                clearCommittedSchool();
              }}
            >
              Clear school link
            </button>
          </div>
        </section>
      )}

      {/* Inputs */}
      <section className="panel grid gap-5 p-5 sm:grid-cols-3 sm:p-6">
        <label className="block text-sm text-muted">
          State where you play
          <select
            className="input-field mt-2"
            value={effectivePlayState}
            onChange={(e) => {
              touchInputs();
              setPlayState(e.target.value);
              setManual(true);
            }}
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
            value={effectiveNilIncome}
            onChange={(e) => {
              touchInputs();
              setNilIncome(Math.max(0, Number(e.target.value) || 0));
              setManual(true);
            }}
          />
        </label>
        <label className="block text-sm text-muted">
          Filing status
          <select
            className="input-field mt-2"
            value={effectiveFilingStatus}
            onChange={(e) => {
              touchInputs();
              setFilingStatus(e.target.value as FilingStatus);
              setManual(true);
            }}
          >
            <option value="single">Single</option>
            <option value="mfj">Married filing jointly</option>
          </select>
        </label>

        <div className="sm:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg text-foam">
              Away-state income-tax calculator
            </h2>
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={addAppearance}>
              Add a deal / state
            </button>
          </div>
          <p className="mt-1 text-xs text-muted">
            Enter deals earned outside {stateInfo.name}. Appearance and social/ads
            rows estimate nonresident income tax for that state. Licensing usually
            stays at residence ($0 away tax). Merch profit is income-taxed at
            home—use the sales-tax calculator below for nexus. Amounts should be
            part of the NIL income above.
          </p>
          {appearances.length > 0 && (
            <ul className="mt-3 space-y-3">
              {appearances.map((a) => {
                const activity = a.activity ?? "appearance";
                const deal = awayDealRows.find((r) => r.id === a.id);
                const stateName =
                  PLANNING_STATES.find((s) => s.code === a.state)?.name ?? a.state;
                const drivesNr = activityGetsNonresidentIncomeTax(activity);
                const hasIncomeTax =
                  PLANNING_STATES.find((s) => s.code === a.state)?.hasIncomeTax ??
                  false;
                return (
                  <li
                    key={a.id}
                    className="space-y-2 rounded-xl border border-line/60 p-3"
                  >
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="block min-w-[10rem] flex-1 text-xs text-muted">
                        Activity
                        <select
                          className="input-field mt-1"
                          value={activity}
                          onChange={(e) =>
                            updateAppearance(a.id, {
                              activity: e.target.value as NilIncomeActivity,
                            })
                          }
                        >
                          {NIL_INCOME_ACTIVITIES.map((act) => (
                            <option key={act} value={act}>
                              {ACTIVITY_LABEL[act]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block min-w-[10rem] flex-1 text-xs text-muted">
                        Source state (away from {stateInfo.name})
                        <select
                          className="input-field mt-1"
                          value={a.state}
                          onChange={(e) =>
                            updateAppearance(a.id, { state: e.target.value })
                          }
                        >
                          {PLANNING_STATES.map((s) => (
                            <option
                              key={s.code}
                              value={s.code}
                              disabled={s.code === effectivePlayState}
                            >
                              {s.name}
                              {s.code === effectivePlayState
                                ? " (your play state)"
                                : s.hasIncomeTax
                                  ? ""
                                  : " (no income tax)"}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block w-[11rem] text-xs text-muted">
                        Amount for this state ($)
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field mt-1"
                          value={a.amount ? String(a.amount) : ""}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^\d]/g, "");
                            updateAppearance(a.id, {
                              amount: raw === "" ? 0 : Number(raw),
                            });
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="mb-2 text-xs text-muted underline underline-offset-2 hover:text-coral"
                        onClick={() => removeAppearance(a.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="text-muted">
                        Amount in {stateName}:{" "}
                        <span className="font-semibold text-foam">
                          {money(a.amount)}
                        </span>
                      </span>
                      {a.state === effectivePlayState ? (
                        <span className="rounded bg-coral/15 px-1.5 py-0.5 text-[10px] font-semibold text-coral">
                          Pick a different state — this is your play state
                        </span>
                      ) : (
                        <>
                          <span className="text-muted">
                            Est. nonresident tax:{" "}
                            <span className="font-semibold text-foam">
                              {money(deal?.estimatedTax ?? 0)}
                            </span>
                          </span>
                          {deal?.returnLikely ? (
                            <span className="rounded bg-sun/15 px-1.5 py-0.5 text-[10px] font-semibold text-sun">
                              Possible nonresident return
                            </span>
                          ) : a.amount > 0 && drivesNr && !hasIncomeTax ? (
                            <span className="text-muted">
                              No wage income tax in this state
                            </span>
                          ) : a.amount > 0 && !drivesNr ? (
                            <span className="text-muted">
                              Sourced to residence for income tax
                            </span>
                          ) : a.amount === 0 ? (
                            <span className="text-muted">
                              Enter an amount to estimate tax
                            </span>
                          ) : null}
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-muted">
                      {ACTIVITY_SOURCING_NOTE[activity]}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          {awayDealRows.length > 0 && (
            <>
              <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="bg-ink-2 text-[11px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">State</th>
                      <th className="px-3 py-2 font-medium">Activity</th>
                      <th className="px-3 py-2 font-medium">Amount</th>
                      <th className="px-3 py-2 font-medium">Est. NR tax</th>
                      <th className="px-3 py-2 font-medium">Return?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {awayDealRows.map((row) => (
                      <tr key={row.id} className="border-t border-line/60">
                        <td className="px-3 py-2 text-foam">{row.name}</td>
                        <td className="px-3 py-2 text-muted">
                          {ACTIVITY_LABEL[row.activity]}
                        </td>
                        <td className="px-3 py-2 font-semibold text-foam">
                          {money(row.amount)}
                        </td>
                        <td className="px-3 py-2 font-semibold text-foam">
                          {money(row.estimatedTax)}
                        </td>
                        <td className="px-3 py-2 text-muted">
                          {row.returnLikely ? (
                            <span className="text-sun">Likely</span>
                          ) : row.drivesNr && !row.hasIncomeTax ? (
                            "No income tax"
                          ) : (
                            "Residence / N/A"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-line p-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Away-state income entered
                  </p>
                  <p className="mt-1 font-display text-xl text-foam">
                    {money(awayIncomeTotal)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    Sum of deal amounts tagged outside {stateInfo.name}.
                  </p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Est. nonresident income tax
                  </p>
                  <p className="mt-1 font-display text-xl text-foam">
                    {money(awayTaxTotal)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    Service income only; simplified brackets, no credits modeled.
                  </p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Extra tax cost vs home-only
                  </p>
                  <p className="mt-1 font-display text-xl text-foam">
                    {money(Math.abs(awayImpact))}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    {awayImpact === 0
                      ? "Same modeled after-tax cash as keeping it all in your play state."
                      : awayImpact > 0
                        ? `About this much less after-tax cash than modeling everything in ${stateInfo.name} only.`
                        : `Modeled after-tax cash is higher than home-only in this simplified run.`}
                    {awayReturnCount > 0
                      ? ` ${awayReturnCount} state${awayReturnCount === 1 ? "" : "s"} may need a nonresident return.`
                      : ""}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="sm:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg text-foam">
              Merchandise sales-tax calculator
            </h2>
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={addMerch}>
              Add customer state
            </button>
          </div>
          <p className="mt-1 text-xs text-muted">
            Enter destination-state sales. We estimate sales tax with Tax
            Foundation combined state + average local rates ({SALES_TAX_RATES_AS_OF}
            ) and flag educational nexus near {money(COMMON_NEXUS_SALES)} sales
            and/or {COMMON_NEXUS_TRANSACTIONS} transactions. Marketplace
            facilitators may already collect—confirm before remitting.
          </p>
          {merchSales.length > 0 && (
            <ul className="mt-3 space-y-3">
              {merchSales.map((r) => {
                const est = merchTaxById.get(r.id);
                const flagged = est?.flagged ?? false;
                return (
                  <li
                    key={r.id}
                    className="space-y-2 rounded-xl border border-line/60 p-3"
                  >
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="block min-w-[10rem] flex-1 text-xs text-muted">
                        Customer state
                        <select
                          className="input-field mt-1"
                          value={r.state}
                          onChange={(e) =>
                            updateMerch(r.id, { state: e.target.value })
                          }
                        >
                          {PLANNING_STATES.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block w-[10rem] text-xs text-muted">
                        Sales into state ($)
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field mt-1"
                          value={r.sales ? String(r.sales) : ""}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^\d]/g, "");
                            updateMerch(r.id, {
                              sales: raw === "" ? 0 : Number(raw),
                            });
                          }}
                        />
                      </label>
                      <label className="block w-[9rem] text-xs text-muted">
                        # of transactions
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input-field mt-1"
                          value={r.transactions ? String(r.transactions) : ""}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^\d]/g, "");
                            updateMerch(r.id, {
                              transactions: raw === "" ? 0 : Number(raw),
                            });
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="mb-2 text-xs text-muted underline underline-offset-2 hover:text-coral"
                        onClick={() => removeMerch(r.id)}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="text-muted">
                        Sales in this state:{" "}
                        <span className="font-semibold text-foam">
                          {money(r.sales)}
                        </span>
                      </span>
                      <span className="text-muted">
                        Avg combined rate:{" "}
                        <span className="text-foam">
                          {est ? pct(est.rate, 2) : "—"}
                        </span>
                      </span>
                      <span className="text-muted">
                        Est. sales tax for this state:{" "}
                        <span className="font-semibold text-foam">
                          {money(est?.estimatedTax ?? 0)}
                        </span>
                      </span>
                      {flagged ? (
                        <span className="rounded bg-sun/15 px-1.5 py-0.5 text-[10px] font-semibold text-sun">
                          Possible nexus — you may need to collect
                        </span>
                      ) : r.sales > 0 || r.transactions > 0 ? (
                        <span className="text-muted">
                          Under common nexus thresholds
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {merchTax.rows.length > 0 && (
            <>
              <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead className="bg-ink-2 text-[11px] uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">State</th>
                      <th className="px-3 py-2 font-medium">Sales</th>
                      <th className="px-3 py-2 font-medium">Txns</th>
                      <th className="px-3 py-2 font-medium">Rate</th>
                      <th className="px-3 py-2 font-medium">Est. tax</th>
                      <th className="px-3 py-2 font-medium">Nexus</th>
                    </tr>
                  </thead>
                  <tbody>
                    {merchTax.rows.map((row, i) => {
                      const name =
                        PLANNING_STATES.find((s) => s.code === row.state)?.name ??
                        row.state;
                      return (
                        <tr key={`${row.state}-${i}`} className="border-t border-line/60">
                          <td className="px-3 py-2 text-foam">{name}</td>
                          <td className="px-3 py-2 text-foam">{money(row.sales)}</td>
                          <td className="px-3 py-2 text-muted">{row.transactions}</td>
                          <td className="px-3 py-2 text-muted">{pct(row.rate, 2)}</td>
                          <td className="px-3 py-2 font-semibold text-foam">
                            {money(row.estimatedTax)}
                          </td>
                          <td className="px-3 py-2 text-muted">
                            {row.flagged ? (
                              <span className="text-sun">Possible</span>
                            ) : (
                              "Under threshold"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line p-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Est. sales tax on all entered sales
                  </p>
                  <p className="mt-1 font-display text-xl text-foam">
                    {money(merchTax.estimatedTaxAll)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    Sum of the per-state estimates above (before marketplace
                    rules).
                  </p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    Est. tax where nexus is flagged
                  </p>
                  <p className="mt-1 font-display text-xl text-foam">
                    {money(merchTax.estimatedTaxIfNexus)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    {merchTax.flaggedCount === 0
                      ? "No states over the common threshold yet."
                      : `${merchTax.flaggedCount} state${merchTax.flaggedCount === 1 ? "" : "s"} over ~${money(COMMON_NEXUS_SALES)} / ${COMMON_NEXUS_TRANSACTIONS} txns.`}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Nexus explainer */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">
            Nexus &amp; multi-state NIL (class notes)
          </h2>
          <p className="mt-1 text-xs text-muted">
            What your teacher is pointing at: residence taxes almost everything;
            other states tax income sourced there; selling product can create
            sales-tax collection duties. This page is a planning map, not advice.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          <li className="rounded-xl border border-line p-4 text-sm text-muted">
            <p className="text-xs uppercase tracking-wider text-muted">
              Appearances / shoots
            </p>
            <p className="mt-2 text-foam">
              Usually sourced where you physically showed up. Can create a
              nonresident income-tax return in that state.
            </p>
          </li>
          <li className="rounded-xl border border-line p-4 text-sm text-muted">
            <p className="text-xs uppercase tracking-wider text-muted">
              Social media / ads
            </p>
            <p className="mt-2 text-foam">
              Often sourced where you filmed or created the content. Tag those
              deals and the state above so the estimate can follow.
            </p>
          </li>
          <li className="rounded-xl border border-line p-4 text-sm text-muted">
            <p className="text-xs uppercase tracking-wider text-muted">
              Pure licensing
            </p>
            <p className="mt-2 text-foam">
              Many states follow residence for name/likeness royalties. We do not
              add nonresident income tax for licensing rows.
            </p>
          </li>
          <li className="rounded-xl border border-line p-4 text-sm text-muted">
            <p className="text-xs uppercase tracking-wider text-muted">
              Selling merch
            </p>
            <p className="mt-2 text-foam">
              Profit is usually income-taxed at home. Sales into other states can
              create sales-tax economic nexus once you cross that state&apos;s
              threshold (often ~{money(COMMON_NEXUS_SALES)} or{" "}
              {COMMON_NEXUS_TRANSACTIONS} transactions—varies).
            </p>
            {merchTax.flaggedCount > 0 && (
              <p className="mt-2 text-xs text-sun">
                Flagged nexus:{" "}
                {merchTax.rows
                  .filter((f) => f.flagged)
                  .map((f) => f.state)
                  .join(", ")}
                . Est. sales tax in those states:{" "}
                {money(merchTax.estimatedTaxIfNexus)}.
              </p>
            )}
          </li>
        </ul>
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
                        ? `Nonresident return likely. Rough tax on the gross amount here: ${money(row.estimate)} (before business costs).`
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
            Compared with keeping it all in {stateInfo.name}, away-state deals add
            about{" "}
            <span className="font-semibold text-foam">
              {money(Math.abs(awayImpact))}
            </span>{" "}
            of extra modeled tax cost (less year-1 after-tax cash). Credits for taxes
            paid to other states are not modeled. Confirm with a tax professional
            before you rely on these figures.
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
            Status: {nilStatusShort(nilLawFor(effectivePlayState))}. Disclosure, agent, and
            school-pay rules that apply to your deals. As of {NIL_LAWS_AS_OF}.
          </p>
        </div>
        <NilLawCard code={effectivePlayState} />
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
            "Log each deal: date, location, activity type (appearance, social/ads, licensing, merch), payer, and gross amount.",
            "If you sell merch, track destination-state sales and transaction counts for sales-tax nexus.",
          ]}
        />
        <ChecklistGroup
          title="Each filing season"
          items={[
            stateInfo.hasIncomeTax
              ? `File your ${stateInfo.name} resident return.`
              : `No ${stateInfo.name} income-tax return for wages. Check for any local or other filings.`,
            ...(nonresidentRows.some((r) => r.hasIncomeTax)
              ? ["File nonresident returns in each state with service income (appearances / social-ads) and an income tax."]
              : ["Check whether any state where you performed services requires a return."]),
            ...(merchTax.flaggedCount > 0
              ? [
                  `Review sales-tax registration / remittance in flagged merch states (est. ${money(merchTax.estimatedTaxIfNexus)} using average rates—or ask whether a marketplace facilitator already collects).`,
                ]
              : []),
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
