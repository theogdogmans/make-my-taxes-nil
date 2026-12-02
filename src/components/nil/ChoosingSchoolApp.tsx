"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { money, pct } from "@/lib/format";
import {
  readChoosingSchoolDraft,
  saveChoosingSchoolDraft,
} from "@/lib/nil/choosing-school-draft";
import {
  createOffer,
  formatMoneyInput,
  parseMoneyInput,
  rankSchoolOffers,
  saveCommittedSchool,
  schoolKey,
  toCommittedPayload,
  yearlyIncomeFromOffer,
  type OfferBasis,
  type SchoolOffer,
} from "@/lib/nil/offers";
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
const STATE_SAMPLE_DEAL = 200_000;

function taxSummary(code: string): string {
  const s = PLANNING_STATES.find((x) => x.code === code)!;
  if (!s.hasIncomeTax) return "No income tax on wages";
  return `${s.structureLabel}, top ${(s.individualRate * 100).toFixed(2)}%`;
}

function filingLabel(status: FilingStatus): string {
  return status === "mfj" ? "Married filing jointly" : "Single";
}

export function ChoosingSchoolApp() {
  const router = useRouter();
  const pathname = usePathname();
  const [selected, setSelected] = useState<string[]>(DEFAULT_STATES);
  const [offers, setOffers] = useState<Record<string, SchoolOffer>>({});
  /** Draft text for offer amounts so commas / clearing while typing still work. */
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const [expandedState, setExpandedState] = useState<string | null>(DEFAULT_STATES[0]);
  const [committingKey, setCommittingKey] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);

  // Restore shortlist after mount so Planner / Already Committed → back keeps offers.
  useEffect(() => {
    const saved = readChoosingSchoolDraft();
    if (saved) {
      setSelected(saved.selected);
      setOffers(saved.offers);
      setAmountDrafts(saved.amountDrafts);
      setExpandedState(
        saved.expandedState ??
          (saved.selected[0] ?? null),
      );
    }
    setDraftReady(true);
  }, []);

  // Persist until the athlete clears states or clears all offers.
  useEffect(() => {
    if (!draftReady) return;
    saveChoosingSchoolDraft({
      selected,
      offers,
      amountDrafts,
      expandedState,
    });
  }, [draftReady, selected, offers, amountDrafts, expandedState]);

  // Soft-nav can keep this page's client state; clear the in-flight Commit label
  // when we land back here so recommit works after Clearing on Already Committed.
  useEffect(() => {
    if (pathname !== "/choosing-a-school") return;
    setCommittingKey(null);
  }, [pathname]);

  const offerList = useMemo(() => Object.values(offers), [offers]);
  const offerRankings = useMemo(() => rankSchoolOffers(offerList), [offerList]);
  const topOfferCash = offerRankings[0]?.yearOneCash ?? 0;
  /** Checked schools still waiting on an offer amount — show them in the table. */
  const pendingOffers = useMemo(
    () =>
      offerList
        .filter((o) => yearlyIncomeFromOffer(o) <= 0)
        .sort((a, b) => a.schoolName.localeCompare(b.schoolName)),
    [offerList],
  );

  /**
   * Quick view:
   * - With entered offers: one row per school (so Duke + UNC both appear for NC)
   * - With no offers yet: one row per selected state on the sample NIL amount
   */
  const quickViewFromOffers = offerRankings.length > 0;

  /** Selected-state panels (accordion + state rules), ordered by after-tax cash. */
  const statePanelRankings = useMemo(() => {
    const lead = offerRankings[0];
    const nilIncome = lead?.yearlyIncome ?? STATE_SAMPLE_DEAL;
    const filingStatus = lead?.offer.filingStatus ?? "single";
    return selected
      .map((code) =>
        rankState({
          nilIncome,
          filingStatus,
          state: code,
        }),
      )
      .sort((a, b) => b.bestCash - a.bestCash);
  }, [selected, offerRankings]);

  const sampleRankings = useMemo(
    () =>
      selected
        .map((code) =>
          rankState({
            nilIncome: STATE_SAMPLE_DEAL,
            filingStatus: "single",
            state: code,
          }),
        )
        .sort((a, b) => b.bestCash - a.bestCash),
    [selected],
  );

  const schoolQuickRows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of offerRankings) {
      counts.set(row.offer.state, (counts.get(row.offer.state) ?? 0) + 1);
    }
    return offerRankings.map((row) => ({
      ...row,
      offersInState: counts.get(row.offer.state) ?? 1,
    }));
  }, [offerRankings]);

  const topCash = quickViewFromOffers
    ? topOfferCash
    : (sampleRankings[0]?.bestCash ?? 0);

  function toggleState(code: string) {
    setSelected((prev) => {
      const on = prev.includes(code);
      const next = on ? prev.filter((c) => c !== code) : [...prev, code];
      if (on) {
        setOffers((current) => {
          const copy = { ...current };
          for (const key of Object.keys(copy)) {
            if (key.endsWith(`|${code}`)) delete copy[key];
          }
          return copy;
        });
        setAmountDrafts((drafts) => {
          const next = { ...drafts };
          for (const key of Object.keys(next)) {
            if (key.endsWith(`|${code}`)) delete next[key];
          }
          return next;
        });
        setExpandedState((open) => (open === code ? null : open));
      } else {
        setExpandedState(code);
      }
      return next;
    });
  }

  function toggleSchool(school: {
    name: string;
    state: string;
    conference: string;
    transitioning?: true;
  }) {
    const key = schoolKey(school);
    setOffers((prev) => {
      if (prev[key]) {
        const copy = { ...prev };
        delete copy[key];
        setAmountDrafts((drafts) => {
          const next = { ...drafts };
          delete next[key];
          return next;
        });
        return copy;
      }
      return { ...prev, [key]: createOffer(school) };
    });
  }

  function updateOffer(key: string, patch: Partial<SchoolOffer>) {
    setOffers((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return { ...prev, [key]: { ...current, ...patch } };
    });
  }

  function setOfferAmount(key: string, raw: string) {
    setAmountDrafts((prev) => ({ ...prev, [key]: raw }));
    updateOffer(key, { amount: parseMoneyInput(raw) });
  }

  function commitOfferAmountDraft(key: string) {
    const offer = offers[key];
    if (!offer) return;
    setAmountDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    // Normalize whatever they typed (including 1,200,000) into a clean number.
    updateOffer(key, { amount: parseMoneyInput(amountDrafts[key] ?? String(offer.amount)) });
  }

  function commitToSchool(key: string) {
    const row = offerRankings.find((r) => r.offer.key === key);
    if (!row) return;
    setCommittingKey(key);
    saveCommittedSchool(toCommittedPayload(row));
    router.push("/already-committed");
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
          Pick states, open a state, and check each school you are considering.
          Enter that school&apos;s NIL offer (yearly or total package) and its own
          filing setup. We rank every school separately by year-1 after-tax cash.
          When you are ready, commit to one school to carry those numbers into
          Already Committed planning.
        </p>
      </header>

      {/* States */}
      <section className="panel space-y-6 p-5 sm:p-6">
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
                  setOffers({});
                  setAmountDrafts({});
                  setExpandedState(null);
                }}
              >
                Clear
              </button>
            </div>
          </div>
          <p className="mt-1 text-xs text-muted">
            Select states first. Then open a state below and enter offers on the
            schools recruiting you.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {PLANNING_STATES.map((s) => {
              const on = selected.includes(s.code);
              const offerCount = offerList.filter((o) => o.state === s.code).length;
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
                    {s.code} · {schoolsInState(s.code).length} D1
                    {offerCount > 0 ? ` · ${offerCount} offers` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Offer comparison */}
      <section className="panel p-5 sm:p-6">
        <h2 className="font-display text-xl text-foam">
          Offers ranked by year-1 after-tax cash
        </h2>
        <p className="mt-1 text-xs text-muted">
          Every checked school appears here. Enter an offer amount to rank it by
          year-1 after-tax cash (tax year {PLANNING_TAX_YEAR}). Total-package
          offers use amount ÷ years. Schools stay separate even when numbers
          match.
        </p>

        {offerList.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            Open a selected state below, check a school, and enter its offer to
            see the ranking.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">School</th>
                  <th className="py-2 pr-3 font-medium">Offer</th>
                  <th className="py-2 pr-3 font-medium">Yearly NIL</th>
                  <th className="py-2 pr-3 font-medium">Year-1 after-tax</th>
                  <th className="py-2 pr-3 font-medium">Package after-tax</th>
                  <th className="py-2 pr-3 font-medium">Vs. top</th>
                  <th className="py-2 pr-3 font-medium">Commit</th>
                </tr>
              </thead>
              <tbody className="text-foam">
                {offerRankings.map((row, i) => {
                  const gap = row.yearOneCash - topOfferCash;
                  const { offer, ranking } = row;
                  return (
                    <tr key={offer.key} className="border-b border-line/60 align-top">
                      <td className="py-3 pr-3 text-muted">{i + 1}</td>
                      <td className="py-3 pr-3">
                        <span className="font-medium">{offer.schoolName}</span>
                        <span className="block text-xs text-muted">
                          {ranking.name} · {offer.conference}
                        </span>
                        <span className="block text-xs text-muted">
                          {filingLabel(offer.filingStatus)} · {ranking.bestLabel}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {money(offer.amount)}
                        <span className="block">
                          {offer.basis === "yearly"
                            ? "per year"
                            : `total ÷ ${offer.years} yrs`}
                        </span>
                        {offer.basis === "total" && (
                          <span className="mt-1 inline-block rounded bg-sun/15 px-1.5 py-0.5 text-[10px] font-semibold text-sun">
                            Not annual — tax uses {money(row.yearlyIncome)}/yr
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="font-semibold">{money(row.yearlyIncome)}</span>
                        {offer.basis === "total" && (
                          <span className="block text-[10px] text-sun">
                            {money(offer.amount)} ÷ {offer.years}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-semibold">{money(row.yearOneCash)}</td>
                      <td className="py-3 pr-3">
                        {money(row.totalCash)}
                        <span className="block text-xs text-muted">
                          {offer.years} × year-1
                        </span>
                      </td>
                      <td
                        className={`py-3 pr-3 ${gap === 0 ? "text-mint" : "text-coral"}`}
                      >
                        {gap === 0 ? "Top" : `-${money(Math.abs(gap))}`}
                      </td>
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          className="btn-primary px-3 py-1.5 text-xs"
                          disabled={committingKey === offer.key}
                          onClick={() => commitToSchool(offer.key)}
                        >
                          {committingKey === offer.key ? "Opening…" : "Commit"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {pendingOffers.map((offer) => {
                  const stateName =
                    PLANNING_STATES.find((s) => s.code === offer.state)?.name ??
                    offer.state;
                  return (
                    <tr
                      key={offer.key}
                      className="border-b border-line/60 align-top text-muted"
                    >
                      <td className="py-3 pr-3">—</td>
                      <td className="py-3 pr-3">
                        <span className="font-medium text-foam">
                          {offer.schoolName}
                        </span>
                        <span className="block text-xs">
                          {stateName} · {offer.conference}
                        </span>
                        <span className="block text-xs">
                          {filingLabel(offer.filingStatus)} · awaiting offer
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-xs" colSpan={5}>
                        Enter an offer amount below to rank this school.
                      </td>
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          className="btn-primary px-3 py-1.5 text-xs opacity-40"
                          disabled
                        >
                          Commit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Schools + offer entry */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl text-foam">
            Enter offers by school
          </h2>
          <p className="mt-1 text-xs text-muted">
            Click a state to open its Division I schools. Checking a school adds
            it to the comparison and unlocks that school&apos;s offer fields.
          </p>
        </div>

        {statePanelRankings.length === 0 && (
          <p className="text-sm text-muted">Select a state first.</p>
        )}

        <div className="space-y-3">
          {statePanelRankings.map((r) => {
            const schools = schoolsInState(r.code);
            const checked = offerList.filter((o) => o.state === r.code).length;
            const open = expandedState === r.code;
            return (
              <div
                key={r.code}
                className="rounded-xl border border-line bg-ink/30 p-4 open:bg-ink/50"
              >
                <button
                  type="button"
                  className="flex w-full cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-left"
                  aria-expanded={open}
                  onClick={() =>
                    setExpandedState((prev) => (prev === r.code ? null : r.code))
                  }
                >
                  <span className="font-medium text-foam">{r.name}</span>
                  <span className="text-xs text-muted">
                    {schools.length === 0
                      ? "No NCAA Division I schools"
                      : `${schools.length} Division I schools`}
                    {checked > 0 ? ` · ${checked} with offers` : ""}
                  </span>
                </button>

                {open && schools.length > 0 && (
                  <ul className="mt-4 space-y-3">
                    {schools.map((school) => {
                      const key = schoolKey(school);
                      const offer = offers[key];
                      const on = Boolean(offer);
                      return (
                        <li
                          key={key}
                          className={`rounded-xl border p-3 ${
                            on
                              ? "border-mint/50 bg-mint/5"
                              : "border-line/60 hover:border-mint/30"
                          }`}
                        >
                          <label className="flex cursor-pointer items-start gap-3 text-sm">
                            <input
                              type="checkbox"
                              className="mt-1 accent-mint"
                              checked={on}
                              onChange={() => toggleSchool(school)}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-foam">
                                {school.name}
                                {school.transitioning ? " " : null}
                                {school.transitioning && (
                                  <span className="rounded bg-sun/15 px-1.5 py-0.5 text-[10px] text-sun">
                                    moving to D1
                                  </span>
                                )}
                              </span>
                              <span className="block text-xs text-muted">
                                {school.conference}
                              </span>
                            </span>
                          </label>

                          {offer && (
                            <div className="mt-3 grid gap-3 border-t border-line/50 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                              <label className="block text-xs text-muted">
                                Offer amount ($)
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="e.g. 1200000 or 1,200,000"
                                  className="input-field mt-1.5"
                                  value={
                                    amountDrafts[key] ??
                                    formatMoneyInput(offer.amount)
                                  }
                                  onChange={(e) =>
                                    setOfferAmount(key, e.target.value)
                                  }
                                  onBlur={() => commitOfferAmountDraft(key)}
                                />
                                <span className="mt-1 block text-[11px] text-muted">
                                  Parsed as{" "}
                                  <span className="text-foam">
                                    {money(offer.amount)}
                                  </span>
                                  {offer.amount <= 0
                                    ? " — enter the full offer to rank this school"
                                    : ""}
                                </span>
                              </label>

                              <fieldset className="block text-xs text-muted">
                                <legend className="mb-1.5">Offer type</legend>
                                <div className="flex gap-2">
                                  {(
                                    [
                                      ["yearly", "Yearly (annual)"],
                                      ["total", "Total package"],
                                    ] as const
                                  ).map(([value, label]) => {
                                    const active = offer.basis === value;
                                    return (
                                      <button
                                        key={value}
                                        type="button"
                                        aria-pressed={active}
                                        className={`rounded-lg border px-3 py-2 text-xs transition ${
                                          active
                                            ? value === "total"
                                              ? "border-sun bg-sun/15 text-foam"
                                              : "border-mint bg-mint/15 text-foam"
                                            : "border-line text-muted hover:border-mint/40"
                                        }`}
                                        onClick={() =>
                                          updateOffer(key, {
                                            basis: value as OfferBasis,
                                          })
                                        }
                                      >
                                        {label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </fieldset>

                              <label className="block text-xs text-muted">
                                {offer.basis === "total"
                                  ? "Years in the package"
                                  : "Years to project"}
                                <input
                                  type="number"
                                  min={1}
                                  max={10}
                                  step={1}
                                  className="input-field mt-1.5"
                                  value={offer.years}
                                  onChange={(e) =>
                                    updateOffer(key, {
                                      years: Math.max(
                                        1,
                                        Math.min(
                                          10,
                                          Math.round(Number(e.target.value) || 1),
                                        ),
                                      ),
                                    })
                                  }
                                />
                              </label>

                              <label className="block text-xs text-muted">
                                Filing status for this school
                                <select
                                  className="input-field mt-1.5"
                                  value={offer.filingStatus}
                                  onChange={(e) =>
                                    updateOffer(key, {
                                      filingStatus: e.target
                                        .value as FilingStatus,
                                    })
                                  }
                                >
                                  <option value="single">Single</option>
                                  <option value="mfj">
                                    Married filing jointly
                                  </option>
                                </select>
                              </label>

                              <div className="space-y-2 text-xs sm:col-span-2 lg:col-span-4">
                                <p className="text-muted">
                                  Modeled yearly NIL used for tax ranking:{" "}
                                  <span className="font-semibold text-foam">
                                    {money(
                                      offer.basis === "yearly"
                                        ? offer.amount
                                        : offer.amount /
                                            Math.max(1, offer.years),
                                    )}
                                  </span>
                                  {offer.basis === "total"
                                    ? ` (${money(offer.amount)} ÷ ${offer.years} years)`
                                    : " (annual amount as entered)"}
                                  .
                                </p>
                                {offer.basis === "total" && offer.amount > 0 && (
                                  <p className="rounded-lg border border-sun/40 bg-sun/10 px-3 py-2 text-sun">
                                    Total package spreads the offer across years.
                                    Tax ranking uses{" "}
                                    <span className="font-semibold text-foam">
                                      {money(
                                        offer.amount /
                                          Math.max(1, offer.years),
                                      )}
                                    </span>
                                    /year, not {money(offer.amount)}. If{" "}
                                    {money(offer.amount)} is the annual offer,
                                    switch back to{" "}
                                    <span className="font-semibold">Yearly (annual)</span>.
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {offerList.length > 0 && (
          <button
            type="button"
            className="btn-ghost px-3 py-1.5 text-xs"
            onClick={() => {
              setOffers({});
              setAmountDrafts({});
            }}
          >
            Clear all offers
          </button>
        )}
      </section>

      {/* State tax backdrop */}
      <section className="panel p-5 sm:p-6">
        <h2 className="font-display text-xl text-foam">
          State tax quick view
        </h2>
        <p className="mt-1 text-xs text-muted">
          {quickViewFromOffers ? (
            <>
              Each school with an entered offer gets its own row, using that
              school&apos;s yearly NIL and filing status (tax year{" "}
              {PLANNING_TAX_YEAR}). Schools in the same state stay separate—for
              example Duke and UNC both appear under North Carolina.
            </>
          ) : (
            <>
              No school offers entered yet, so this quick view uses a{" "}
              {money(STATE_SAMPLE_DEAL)} sample for a single filer on each
              selected state. Enter offers above and this table will switch to
              one row per school.
            </>
          )}
        </p>

        {quickViewFromOffers ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">School</th>
                  <th className="py-2 pr-3 font-medium">State</th>
                  <th className="py-2 pr-3 font-medium">Yearly NIL</th>
                  <th className="py-2 pr-3 font-medium">Best structure</th>
                  <th className="py-2 pr-3 font-medium">After-tax cash</th>
                  <th className="py-2 pr-3 font-medium">Vs. top</th>
                  <th className="py-2 pr-3 font-medium">State income tax</th>
                  <th className="py-2 pr-3 font-medium">NIL law</th>
                </tr>
              </thead>
              <tbody className="text-foam">
                {schoolQuickRows.map((row, i) => {
                  const gap = row.yearOneCash - topCash;
                  const { offer, ranking } = row;
                  return (
                    <tr
                      key={offer.key}
                      className="border-b border-line/60 align-top"
                    >
                      <td className="py-3 pr-3 text-muted">{i + 1}</td>
                      <td className="py-3 pr-3">
                        <span className="font-medium">{offer.schoolName}</span>
                        <span className="block text-xs text-muted">
                          {offer.conference}
                        </span>
                        <span className="block text-xs text-muted">
                          {filingLabel(offer.filingStatus)}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-medium">
                        {ranking.name}
                        {row.offersInState > 1 && (
                          <span className="mt-1 block rounded bg-mint/10 px-1.5 py-0.5 text-[10px] font-semibold text-mint">
                            {row.offersInState} offers in this state
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-semibold">
                        {money(row.yearlyIncome)}
                      </td>
                      <td className="py-3 pr-3">{ranking.bestLabel}</td>
                      <td className="py-3 pr-3 font-semibold">
                        {money(row.yearOneCash)}
                      </td>
                      <td
                        className={`py-3 pr-3 ${gap === 0 ? "text-mint" : "text-coral"}`}
                      >
                        {gap === 0 ? "Top" : `-${money(Math.abs(gap))}`}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {taxSummary(offer.state)}
                      </td>
                      <td className="py-3 pr-3 text-xs text-muted">
                        {nilStatusShort(ranking.nilLaw)}
                        <span className="block">
                          {ranking.nilLaw
                            ? SCHOOL_PAY_LABEL[ranking.nilLaw.schoolPay]
                            : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : selected.length === 0 ? (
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
                {sampleRankings.map((r, i) => {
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
                      <td className="py-3 pr-3 font-semibold">
                        {money(r.bestCash)}
                      </td>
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

      {/* State rules */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl text-foam">State rules</h2>
          <p className="mt-1 text-xs text-muted">
            Income tax and NIL law for each selected state. Tax rules are as of{" "}
            {statePanelRankings[0]?.stateInfo.asOf ?? "January 1, 2026"}. NIL law
            is as of {NIL_LAWS_AS_OF}.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {statePanelRankings.map((r) => (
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
                    Local income tax (statewide average):{" "}
                    {r.stateInfo.localAvgPctOfAgi}% of AGI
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
            Offer ranking uses the NIL dollars you enter for each school. It does
            not include playing time, coaching, cost of living, housing, or travel.
          </li>
          <li>
            Total-package mode spreads the entered total evenly across the years
            you set. Real deals may front-load or back-load payments.
          </li>
          <li>
            Package after-tax multiplies year-1 cash by the number of years. It is
            a simple projection, not a full multi-year filing forecast.
          </li>
          <li>
            Arkansas school-paid NIL income is exempt from state income tax; this
            calculator does not model that exemption.
          </li>
          <li>
            Pending federal change: the {FEDERAL_NIL_BILL.name}{" "}
            {FEDERAL_NIL_BILL.status} {FEDERAL_NIL_BILL.effect}
          </li>
          <li>
            Under the House v. NCAA settlement, the College Sports Commission
            reviews third-party NIL deals of $600 or more through NIL Go.
          </li>
          <li>
            Not legal or tax advice. Confirm current rules with your state
            legislature and a tax professional before you decide.
          </li>
        </ul>
      </section>
    </div>
  );
}
