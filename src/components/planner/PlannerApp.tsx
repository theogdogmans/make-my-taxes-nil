"use client";

import { useMemo, useState } from "react";
import { blankProfile, findVariant, SCENARIOS } from "@/lib/scenarios";
import {
  DEFAULT_GOALS,
  DEFAULT_NIL_RULES,
  runComparison,
} from "@/lib/tax/engine";
import {
  listStates,
  nonresidentIncomeTax,
  type StateTaxInfo,
} from "@/lib/tax/state";
import {
  SUPPORTED_TAX_YEARS,
  type SupportedTaxYear,
} from "@/lib/tax/tax-years";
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
import type {
  AthleteProfile,
  FilingStatus,
  MerchStateSales,
  NilIncomeActivity,
  OutOfStateAppearance,
  GoalPriority,
  ViewMode,
} from "@/lib/types";
import { money, pct } from "@/lib/format";
import { useTaxDataVersion } from "@/lib/tax/use-tax-data";
import { TaxLogicStatus } from "@/components/TaxLogicControls";
import { ResultsPanel } from "./ResultsPanel";
import { ExportExcelButton } from "./ExportExcelButton";

const states = listStates();
const DEFAULT_CASE = "starr-50";

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function cloneProfile(p: AthleteProfile): AthleteProfile {
  return structuredClone(p);
}

function profilesEqual(a: AthleteProfile, b: AthleteProfile): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function PlannerApp() {
  const initial = findVariant(DEFAULT_CASE) ?? blankProfile();
  const [mode, setMode] = useState<ViewMode>("advisor");
  const [profile, setProfile] = useState<AthleteProfile>(() =>
    cloneProfile(initial),
  );
  /** Canonical case figures for the selected Starr/Rob/Alex variant (null for custom). */
  const [caseBaseline, setCaseBaseline] = useState<AthleteProfile | null>(() =>
    cloneProfile(initial),
  );
  const [activeVariant, setActiveVariant] = useState(DEFAULT_CASE);

  const isCasePreset = activeVariant !== "custom" && caseBaseline !== null;
  const caseDirty =
    isCasePreset && !profilesEqual(profile, caseBaseline as AthleteProfile);

  const taxVersion = useTaxDataVersion();
  const comparison = useMemo(() => runComparison(profile), [profile, taxVersion]);

  function loadVariant(id: string) {
    const p = findVariant(id);
    if (!p) return;
    const fresh = cloneProfile(p);
    setActiveVariant(id);
    setCaseBaseline(cloneProfile(fresh));
    setProfile(fresh);
  }

  function startCustom() {
    setActiveVariant("custom");
    setCaseBaseline(null);
    setProfile(blankProfile());
  }

  function resetCaseFigures() {
    if (!caseBaseline || activeVariant === "custom") return;
    setProfile(cloneProfile(caseBaseline));
  }

  function update<K extends keyof AthleteProfile>(
    key: K,
    value: AthleteProfile[K],
  ) {
    // Case presets stay selected while editing; only Custom clears the case baseline.
    setProfile((prev) => ({ ...prev, [key]: value }));
  }

  function patchProfile(
    patch: Partial<AthleteProfile> | ((prev: AthleteProfile) => AthleteProfile),
  ) {
    setProfile((prev) =>
      typeof patch === "function" ? patch(prev) : { ...prev, ...patch },
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <TaxLogicStatus />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mint">
            Workspace
          </p>
          <h1 className="font-display mt-2 text-4xl font-extrabold text-foam sm:text-5xl">
            NIL tax planner
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            Load a case athlete or build a custom fact pattern. Case figures
            (Starr, Rob, Alex) are editable for what-ifs; refresh restores the
            originals. Custom athletes are freeform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full border border-line bg-panel/80 p-1">
            {(
              [
                ["advisor", "Advisor"],
                ["athlete", "Athlete"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  mode === id
                    ? "bg-mint text-ink"
                    : "text-muted hover:text-foam"
                }`}
              >
                {label} view
              </button>
            ))}
          </div>
          <ExportExcelButton
            comparison={comparison}
            mode={mode}
            variant="primary"
          />
        </div>
      </div>

      <div className="no-print mt-8 flex gap-3 overflow-x-auto pb-2">
        {SCENARIOS.map((s) => (
          <div key={s.id} className="panel min-w-[240px] flex-1 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">
              {s.sport}
            </p>
            <h2 className="font-display mt-1 text-xl text-foam">
              {s.athleteName}
            </h2>
            <p className="mt-1 text-xs text-muted">{s.tagline}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => loadVariant(v.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    activeVariant === v.id
                      ? "bg-mint text-ink"
                      : "border border-line text-muted hover:border-mint/40 hover:text-foam"
                  }`}
                  title={v.description}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={startCustom}
          className={`panel min-w-[180px] p-4 text-left transition hover:border-mint/40 ${
            activeVariant === "custom" ? "border-mint/50 ring-1 ring-mint/30" : ""
          }`}
        >
          <p className="text-xs uppercase tracking-[0.16em] text-muted">New</p>
          <h2 className="font-display mt-1 text-xl text-foam">
            Custom athlete
          </h2>
          <p className="mt-1 text-xs text-muted">Blank fact pattern</p>
        </button>
      </div>

      {isCasePreset && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mint/25 bg-mint/10 px-4 py-3 text-sm text-foam">
          <p>
            {caseDirty
              ? "You changed this case athlete. Refresh the page (or reset) to restore the original assignment figures."
              : "All fields are editable. Refresh always reloads the original Starr / Rob / Alex figures for this case."}
          </p>
          {caseDirty && (
            <button
              type="button"
              onClick={resetCaseFigures}
              className="btn-ghost !px-3 !py-1.5 text-xs whitespace-nowrap"
            >
              Reset to case figures
            </button>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <section
          className={`panel p-5 sm:p-6 ${mode === "athlete" ? "opacity-95" : ""}`}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-foam">
              {mode === "advisor" ? "Client inputs" : "Your details"}
            </h2>
            <ExportExcelButton comparison={comparison} mode={mode} />
          </div>

          {mode === "athlete" ? (
            <AthleteReadableInputs profile={profile} />
          ) : (
            <AdvisorForm
              profile={profile}
              update={update}
              patchProfile={patchProfile}
            />
          )}
        </section>

        <ResultsPanel comparison={comparison} mode={mode} />
      </div>
    </div>
  );
}

function AthleteReadableInputs({ profile }: { profile: AthleteProfile }) {
  const gross = profile.incomes.reduce((s, i) => s + i.amount, 0);
  const expenses = profile.expenses.reduce((s, e) => s + e.amount, 0);
  return (
    <div className="space-y-4 text-sm">
      <p className="rounded-xl bg-mint/10 px-4 py-3 text-foam">
        Hey {profile.name.split(" ")[0]} - here&apos;s what we&apos;re modeling.
        Ask your advisor if anything looks off.
      </p>
      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Sport" value={profile.sport || "-"} />
        <Stat label="School" value={profile.school || "-"} />
        <Stat label="Tax home state" value={profile.taxResidencyState} />
        <Stat
          label="Filing status"
          value={
            profile.filingStatus === "mfj" ? "Married filing jointly" : "Single"
          }
        />
        <Stat label="NIL / business income" value={money(gross)} />
        <Stat label="Expenses (cash)" value={money(expenses)} />
        <Stat
          label="Cash you want out"
          value={`${Math.round(profile.distributionRate * 100)}% of earnings`}
        />
        <Stat
          label="If incorporated, salary"
          value={`${Math.round(profile.salaryPercentOfGross * 100)}% of gross`}
        />
      </dl>
      {profile.notes && (
        <p className="border-t border-line pt-4 text-muted">{profile.notes}</p>
      )}
      <p className="text-xs text-muted">
        Switch to Advisor view to edit numbers. Results on the right update
        live.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-ink/40 px-3 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 font-semibold text-foam">{value}</dd>
    </div>
  );
}

function AdvisorForm({
  profile,
  update,
  patchProfile,
}: {
  profile: AthleteProfile;
  update: <K extends keyof AthleteProfile>(
    key: K,
    value: AthleteProfile[K],
  ) => void;
  patchProfile: (
    patch: Partial<AthleteProfile> | ((prev: AthleteProfile) => AthleteProfile),
  ) => void;
}) {
  const goals = profile.goals ?? DEFAULT_GOALS;
  const nilRules = profile.nilRules ?? DEFAULT_NIL_RULES;
  return (
    <div className="space-y-6 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Athlete name">
          <input
            className="input-field"
            value={profile.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </Field>
        <Field label="Sport">
          <input
            className="input-field"
            value={profile.sport}
            onChange={(e) => update("sport", e.target.value)}
          />
        </Field>
        <Field label="School">
          <input
            className="input-field"
            value={profile.school}
            onChange={(e) => update("school", e.target.value)}
          />
        </Field>
        <Field label="Age">
          <input
            type="number"
            className="input-field"
            value={profile.age}
            onChange={(e) => update("age", Number(e.target.value))}
          />
        </Field>
        <Field label="Tax residency state">
          <select
            className="input-field"
            value={profile.taxResidencyState}
            onChange={(e) => update("taxResidencyState", e.target.value)}
          >
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} {s.hasIncomeTax ? "" : "(no income tax)"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Filing status">
          <select
            className="input-field"
            value={profile.filingStatus}
            onChange={(e) =>
              update(
                "filingStatus",
                e.target.value as AthleteProfile["filingStatus"],
              )
            }
          >
            <option value="single">Single</option>
            <option value="mfj">Married filing jointly</option>
            <option value="hoh">Head of household</option>
            <option value="mfs">Married filing separately</option>
          </select>
        </Field>
        <Field label="Spouse wages">
          <input
            type="number"
            className="input-field"
            value={profile.spouseWages}
            onChange={(e) => update("spouseWages", Number(e.target.value))}
          />
        </Field>
        <Field label="Other wages (non-NIL)">
          <input
            type="number"
            className="input-field"
            value={profile.otherWages}
            onChange={(e) => update("otherWages", Number(e.target.value))}
          />
        </Field>
        <Field label="Distribution rate">
          <input
            type="number"
            min={0}
            max={1}
            step={0.05}
            className="input-field"
            value={profile.distributionRate}
            onChange={(e) => update("distributionRate", Number(e.target.value))}
          />
          <p className="mt-1 text-xs text-muted">
            {pct(profile.distributionRate, 0)} of available earnings withdrawn
          </p>
        </Field>
        <Field label="Salary % of gross (if corp)">
          <input
            type="number"
            min={0}
            max={1}
            step={0.05}
            className="input-field"
            value={profile.salaryPercentOfGross}
            onChange={(e) =>
              update("salaryPercentOfGross", Number(e.target.value))
            }
          />
        </Field>
        <Field label="Depreciation method">
          <select
            className="input-field"
            value={profile.depreciationMethod}
            onChange={(e) =>
              update(
                "depreciationMethod",
                e.target.value as AthleteProfile["depreciationMethod"],
              )
            }
          >
            <option value="none">None</option>
            <option value="section179">Section 179</option>
            <option value="bonus">Bonus + MACRS</option>
            <option value="macrs">MACRS only</option>
          </select>
        </Field>
        <Field label="Tax year">
          <select
            className="input-field"
            value={profile.taxYear}
            onChange={(e) => update("taxYear", Number(e.target.value))}
          >
            {SUPPORTED_TAX_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
            {!SUPPORTED_TAX_YEARS.includes(profile.taxYear as SupportedTaxYear) && (
              <option value={profile.taxYear}>
                {profile.taxYear} (uses nearest tables)
              </option>
            )}
          </select>
        </Field>
      </div>

      <LineEditor
        title="Income lines (cash + FMV)"
        rows={profile.incomes}
        onChange={(incomes) => patchProfile({ incomes })}
        addLabel="Add income"
        makeRow={() => ({
          id: uid(),
          label: "New income",
          amount: 0,
          isNonCash: false,
        })}
      />

      <LineEditor
        title="Expenses"
        rows={profile.expenses}
        onChange={(expenses) => patchProfile({ expenses })}
        addLabel="Add expense"
        makeRow={() => ({ id: uid(), label: "New expense", amount: 0 })}
      />

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold text-foam">Depreciable assets</h3>
          <button
            type="button"
            className="text-xs font-semibold text-mint"
            onClick={() =>
              patchProfile((p) => ({
                ...p,
                assets: [
                  ...p.assets,
                  {
                    id: uid(),
                    label: "New asset",
                    cost: 0,
                    recoveryYears: 7,
                    placedInServiceYear: p.taxYear,
                  },
                ],
              }))
            }
          >
            + Add asset
          </button>
        </div>
        <div className="space-y-2">
          {profile.assets.map((a, idx) => (
            <div
              key={a.id}
              className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3 sm:grid-cols-5"
            >
              <input
                className="input-field sm:col-span-2"
                value={a.label}
                onChange={(e) => {
                  const assets = [...profile.assets];
                  assets[idx] = { ...a, label: e.target.value };
                  patchProfile({ assets });
                }}
              />
              <input
                type="number"
                className="input-field"
                value={a.cost}
                onChange={(e) => {
                  const assets = [...profile.assets];
                  assets[idx] = { ...a, cost: Number(e.target.value) };
                  patchProfile({ assets });
                }}
              />
              <select
                className="input-field"
                value={a.recoveryYears}
                onChange={(e) => {
                  const assets = [...profile.assets];
                  assets[idx] = {
                    ...a,
                    recoveryYears: Number(e.target.value),
                  };
                  patchProfile({ assets });
                }}
              >
                {[5, 7, 15, 39].map((y) => (
                  <option key={y} value={y}>
                    {y}-yr
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="text-xs text-coral"
                onClick={() =>
                  patchProfile((p) => ({
                    ...p,
                    assets: p.assets.filter((x) => x.id !== a.id),
                  }))
                }
              >
                Remove
              </button>
            </div>
          ))}
          {profile.assets.length === 0 && (
            <p className="text-xs text-muted">No assets - skip depreciation.</p>
          )}
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-line p-4">
        <h3 className="font-semibold text-foam">Goals & NIL rules</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Year-1 cash need (after tax)">
            <input
              type="number"
              min={0}
              className="input-field"
              value={goals.shortTermCashNeed}
              onChange={(e) =>
                patchProfile({
                  goals: { ...goals, shortTermCashNeed: Number(e.target.value) },
                })
              }
            />
          </Field>
          <Field label="Planning horizon">
            <select
              className="input-field"
              value={goals.horizonYears}
              onChange={(e) =>
                patchProfile({
                  goals: { ...goals, horizonYears: Number(e.target.value) },
                })
              }
            >
              {[1, 2, 3, 4, 5].map((y) => (
                <option key={y} value={y}>
                  {y} {y === 1 ? "year" : "years"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Optimize for">
            <select
              className="input-field"
              value={goals.priority}
              onChange={(e) =>
                patchProfile({
                  goals: {
                    ...goals,
                    priority: e.target.value as GoalPriority,
                  },
                })
              }
            >
              <option value="balanced">Balanced</option>
              <option value="cash_now">Cash now (year 1)</option>
              <option value="long_term">Long term (cumulative)</option>
            </select>
          </Field>
        </div>

        <label className="flex items-start gap-2 text-xs text-muted">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={nilRules.athleteSstb}
            onChange={(e) =>
              patchProfile({
                nilRules: { ...nilRules, athleteSstb: e.target.checked },
              })
            }
          />
          <span>
            Athletics is a specified service trade (SSTB), so the QBI deduction
            phases out at higher income. Turn off only if your advisor says the
            income is not SSTB income.
          </span>
        </label>

        <OutOfStateEditor
          rows={nilRules.outOfStateAppearances}
          states={states}
          residency={profile.taxResidencyState}
          filingStatus={profile.filingStatus}
          nilIncome={profile.incomes.reduce((s, i) => s + i.amount, 0)}
          onChange={(outOfStateAppearances) =>
            patchProfile({
              nilRules: { ...nilRules, outOfStateAppearances },
            })
          }
        />

        <MerchNexusEditor
          rows={nilRules.merchSalesByState ?? []}
          states={states}
          residency={profile.taxResidencyState}
          onChange={(merchSalesByState) =>
            patchProfile({
              nilRules: { ...nilRules, merchSalesByState },
            })
          }
        />
      </div>

      <Field label="Advisor notes">
        <textarea
          className="input-field min-h-[80px]"
          value={profile.notes ?? ""}
          onChange={(e) => update("notes", e.target.value)}
        />
      </Field>
    </div>
  );
}

function OutOfStateEditor({
  rows,
  states,
  residency,
  filingStatus,
  nilIncome,
  onChange,
}: {
  rows: OutOfStateAppearance[];
  states: StateTaxInfo[];
  residency: string;
  filingStatus: FilingStatus;
  nilIncome: number;
  onChange: (rows: OutOfStateAppearance[]) => void;
}) {
  const total = Math.max(1, nilIncome);
  const dealRows = rows
    .filter((r) => r.state && r.amount > 0)
    .map((r) => {
      const activity = r.activity ?? "appearance";
      const info = states.find((s) => s.code === r.state);
      const drivesNr = activityGetsNonresidentIncomeTax(activity);
      const hasIncomeTax = info?.hasIncomeTax ?? false;
      const share = Math.min(1, r.amount / total);
      const estimatedTax =
        drivesNr && hasIncomeTax
          ? nonresidentIncomeTax(r.state, filingStatus, r.amount, share)
          : 0;
      return {
        id: r.id,
        state: r.state,
        name: info?.name ?? r.state,
        activity,
        amount: r.amount,
        drivesNr,
        hasIncomeTax,
        estimatedTax,
        returnLikely: drivesNr && hasIncomeTax,
      };
    });
  const awayIncome = dealRows.reduce((s, r) => s + r.amount, 0);
  const awayTax = dealRows.reduce((s, r) => s + r.estimatedTax, 0);
  const returnCount = new Set(
    dealRows.filter((r) => r.returnLikely).map((r) => r.state),
  ).size;
  const homeName =
    states.find((s) => s.code === residency)?.name ?? residency;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foam">
          Away-state income-tax calculator
        </h4>
        <button
          type="button"
          className="text-xs font-semibold text-mint"
          onClick={() => {
            const other =
              states.find((s) => s.code !== residency)?.code ?? "TX";
            onChange([
              ...rows,
              {
                id: uid(),
                state: other,
                amount: 0,
                activity: "appearance",
              },
            ]);
          }}
        >
          + Add deal / state
        </button>
      </div>
      <p className="mb-2 text-[11px] leading-relaxed text-muted">
        Enter deals outside {homeName}. Appearance / social-ads estimate
        nonresident income tax; licensing stays at residence. Merch income tax
        is at home—use the sales-tax calculator below for nexus.
      </p>
      <div className="space-y-3">
        {rows.map((row, idx) => {
          const activity = row.activity ?? "appearance";
          const deal = dealRows.find((d) => d.id === row.id);
          const stateName =
            states.find((s) => s.code === row.state)?.name ?? row.state;
          const drivesNr = activityGetsNonresidentIncomeTax(activity);
          const hasIncomeTax =
            states.find((s) => s.code === row.state)?.hasIncomeTax ?? false;
          return (
            <div
              key={row.id}
              className="space-y-2 rounded-lg border border-line/60 p-2.5"
            >
              <div className="flex flex-wrap items-end gap-2">
                <label className="block min-w-[9rem] flex-1 text-xs text-muted">
                  Activity
                  <select
                    className="input-field mt-1"
                    value={activity}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = {
                        ...row,
                        activity: e.target.value as NilIncomeActivity,
                      };
                      onChange(next);
                    }}
                  >
                    {NIL_INCOME_ACTIVITIES.map((a) => (
                      <option key={a} value={a}>
                        {ACTIVITY_LABEL[a]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block min-w-[9rem] flex-1 text-xs text-muted">
                  Source state
                  <select
                    className="input-field mt-1"
                    value={row.state}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...row, state: e.target.value };
                      onChange(next);
                    }}
                  >
                    {states.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} {s.hasIncomeTax ? "" : "(no income tax)"}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block w-28 text-xs text-muted">
                  Amount ($)
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input-field mt-1"
                    value={row.amount ? String(row.amount) : ""}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, "");
                      const next = [...rows];
                      next[idx] = {
                        ...row,
                        amount: raw === "" ? 0 : Number(raw),
                      };
                      onChange(next);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="mb-2 px-2 text-xs text-coral"
                  onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                <span>
                  {stateName}:{" "}
                  <span className="font-semibold text-foam">
                    {money(row.amount)}
                  </span>
                </span>
                <span>
                  Est. NR tax{" "}
                  <span className="font-semibold text-foam">
                    {money(deal?.estimatedTax ?? 0)}
                  </span>
                </span>
                {deal?.returnLikely ? (
                  <span className="rounded bg-sun/15 px-1.5 py-0.5 text-[10px] font-semibold text-sun">
                    Possible return
                  </span>
                ) : row.amount > 0 && drivesNr && !hasIncomeTax ? (
                  <span>No wage income tax</span>
                ) : row.amount > 0 && !drivesNr ? (
                  <span>Residence / N/A</span>
                ) : null}
              </div>
              <p className="text-[11px] text-muted">
                {ACTIVITY_SOURCING_NOTE[activity]}
              </p>
            </div>
          );
        })}
        {rows.length === 0 && (
          <p className="text-xs text-muted">
            None. Add each away-state deal: appearances, social/ads filmed
            elsewhere, licensing, or merch income you want to tag.
          </p>
        )}
        {dealRows.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-lg border border-line/60">
              <table className="w-full min-w-[28rem] text-left text-xs">
                <thead className="bg-ink-2 text-[10px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-2 py-1.5 font-medium">State</th>
                    <th className="px-2 py-1.5 font-medium">Activity</th>
                    <th className="px-2 py-1.5 font-medium">Amount</th>
                    <th className="px-2 py-1.5 font-medium">Est. NR tax</th>
                    <th className="px-2 py-1.5 font-medium">Return?</th>
                  </tr>
                </thead>
                <tbody>
                  {dealRows.map((r) => (
                    <tr key={r.id} className="border-t border-line/50">
                      <td className="px-2 py-1.5 text-foam">{r.name}</td>
                      <td className="px-2 py-1.5 text-muted">
                        {ACTIVITY_LABEL[r.activity]}
                      </td>
                      <td className="px-2 py-1.5 font-semibold text-foam">
                        {money(r.amount)}
                      </td>
                      <td className="px-2 py-1.5 font-semibold text-foam">
                        {money(r.estimatedTax)}
                      </td>
                      <td className="px-2 py-1.5 text-muted">
                        {r.returnLikely ? (
                          <span className="text-sun">Likely</span>
                        ) : r.drivesNr && !r.hasIncomeTax ? (
                          "No tax"
                        ) : (
                          "N/A"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted">
              Away income {money(awayIncome)} · Est. NR tax {money(awayTax)} ·{" "}
              {returnCount === 0
                ? "no nonresident returns flagged"
                : `${returnCount} state${returnCount === 1 ? "" : "s"} may need a return`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function MerchNexusEditor({
  rows,
  states,
  residency,
  onChange,
}: {
  rows: MerchStateSales[];
  states: StateTaxInfo[];
  residency: string;
  onChange: (rows: MerchStateSales[]) => void;
}) {
  const summary = estimateMerchSalesTax(rows);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-foam">
          Merchandise sales-tax calculator
        </h4>
        <button
          type="button"
          className="text-xs font-semibold text-mint"
          onClick={() => {
            const other =
              states.find((s) => s.code !== residency)?.code ?? "CA";
            onChange([
              ...rows,
              { id: uid(), state: other, sales: 0, transactions: 0 },
            ]);
          }}
        >
          + Add customer state
        </button>
      </div>
      <p className="mb-2 text-[11px] leading-relaxed text-muted">
        Estimates sales tax with Tax Foundation combined state + average local
        rates ({SALES_TAX_RATES_AS_OF}). Flags educational nexus near{" "}
        {money(COMMON_NEXUS_SALES)} sales and/or {COMMON_NEXUS_TRANSACTIONS}{" "}
        transactions. Marketplace facilitators may already collect.
      </p>
      <div className="space-y-3">
        {rows.map((row, idx) => {
          const rate = combinedSalesTaxRate(row.state);
          const estimatedTax = Math.round(row.sales * rate);
          const over =
            row.sales >= COMMON_NEXUS_SALES ||
            row.transactions >= COMMON_NEXUS_TRANSACTIONS;
          return (
            <div
              key={row.id}
              className="space-y-2 rounded-lg border border-line/60 p-2.5"
            >
              <div className="flex flex-wrap items-end gap-2">
                <label className="block min-w-[9rem] flex-1 text-xs text-muted">
                  Customer state
                  <select
                    className="input-field mt-1"
                    value={row.state}
                    onChange={(e) => {
                      const next = [...rows];
                      next[idx] = { ...row, state: e.target.value };
                      onChange(next);
                    }}
                  >
                    {states.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block w-28 text-xs text-muted">
                  Sales ($)
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input-field mt-1"
                    value={row.sales ? String(row.sales) : ""}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, "");
                      const next = [...rows];
                      next[idx] = {
                        ...row,
                        sales: raw === "" ? 0 : Number(raw),
                      };
                      onChange(next);
                    }}
                  />
                </label>
                <label className="block w-24 text-xs text-muted">
                  # transactions
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input-field mt-1"
                    value={row.transactions ? String(row.transactions) : ""}
                    placeholder="0"
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, "");
                      const next = [...rows];
                      next[idx] = {
                        ...row,
                        transactions: raw === "" ? 0 : Number(raw),
                      };
                      onChange(next);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="mb-2 px-2 text-xs text-coral"
                  onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
                >
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
                <span>
                  Sales {money(row.sales)} · Rate {pct(rate, 2)} · Est. tax this
                  state{" "}
                  <span className="font-semibold text-foam">
                    {money(estimatedTax)}
                  </span>
                </span>
                {over ? (
                  <span className="rounded bg-sun/15 px-1.5 py-0.5 text-[10px] font-semibold text-sun">
                    Possible nexus
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
        {rows.length === 0 && (
          <p className="text-xs text-muted">
            No merch destination states yet. Add states where customers buy your
            product (not where you live).
          </p>
        )}
        {summary.rows.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-lg border border-line/60">
              <table className="w-full min-w-[28rem] text-left text-xs">
                <thead className="bg-ink-2 text-[10px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-2 py-1.5 font-medium">State</th>
                    <th className="px-2 py-1.5 font-medium">Sales</th>
                    <th className="px-2 py-1.5 font-medium">Est. tax</th>
                    <th className="px-2 py-1.5 font-medium">Nexus</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((r) => (
                    <tr
                      key={`${r.state}-${r.sales}-${r.transactions}`}
                      className="border-t border-line/50"
                    >
                      <td className="px-2 py-1.5 text-foam">
                        {states.find((s) => s.code === r.state)?.name ?? r.state}
                      </td>
                      <td className="px-2 py-1.5 text-foam">{money(r.sales)}</td>
                      <td className="px-2 py-1.5 font-semibold text-foam">
                        {money(r.estimatedTax)}
                      </td>
                      <td className="px-2 py-1.5 text-muted">
                        {r.flagged ? (
                          <span className="text-sun">Possible</span>
                        ) : (
                          "Under"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted">
              All destinations: {money(summary.estimatedTaxAll)} est. · Nexus
              flagged: {money(summary.estimatedTaxIfNexus)} est. (
              {summary.flaggedCount} state
              {summary.flaggedCount === 1 ? "" : "s"})
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function LineEditor<T extends { id: string; label: string; amount: number }>({
  title,
  rows,
  onChange,
  addLabel,
  makeRow,
}: {
  title: string;
  rows: T[];
  onChange: (rows: T[]) => void;
  addLabel: string;
  makeRow: () => T;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold text-foam">{title}</h3>
        <button
          type="button"
          className="text-xs font-semibold text-mint"
          onClick={() => onChange([...rows, makeRow()])}
        >
          + {addLabel}
        </button>
      </div>
      <div className="space-y-2">
        {rows.map((row, idx) => (
          <div key={row.id} className="flex gap-2">
            <input
              className="input-field min-w-0 flex-1"
              value={row.label}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...row, label: e.target.value };
                onChange(next);
              }}
            />
            <input
              type="number"
              className="input-field shrink-0 basis-32"
              value={row.amount}
              onChange={(e) => {
                const next = [...rows];
                next[idx] = { ...row, amount: Number(e.target.value) };
                onChange(next);
              }}
            />
            <button
              type="button"
              className="px-2 text-xs text-coral"
              onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
