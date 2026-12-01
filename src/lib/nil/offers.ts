import type { FilingStatus } from "@/lib/types";
import { rankState, type StateRanking } from "./planning";
import type { D1School } from "./d1-schools";

export type OfferBasis = "yearly" | "total";

/** One school on the athlete's shortlist, with its own offer and filing setup. */
export interface SchoolOffer {
  key: string;
  schoolName: string;
  state: string;
  conference: string;
  transitioning?: boolean;
  /** Dollar amount the athlete entered (yearly NIL or total package). */
  amount: number;
  basis: OfferBasis;
  /** Contract length in years. Used to turn a total into a yearly figure. */
  years: number;
  filingStatus: FilingStatus;
}

export interface SchoolOfferRanking {
  offer: SchoolOffer;
  yearlyIncome: number;
  /** Year-1 after-tax cash under the best structure for this school's state. */
  yearOneCash: number;
  /** Approximate package after-tax cash (year-1 × years). */
  totalCash: number;
  ranking: StateRanking;
}

/** New school rows start blank so the athlete must enter the real offer. */
export const DEFAULT_OFFER_AMOUNT = 0;
export const DEFAULT_OFFER_YEARS = 4;

/**
 * Accepts 1200000, 1,200,000, $1,200,000, and European 1.200.000.
 * Rejects negatives. Strips currency junk.
 */
export function parseMoneyInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed || /^-/.test(trimmed)) return 0;
  let s = trimmed.replace(/[^0-9.,]/g, "");
  const dots = (s.match(/\./g) || []).length;
  const commas = (s.match(/,/g) || []).length;
  if (dots > 1 && commas === 0) {
    // 1.200.000 → thousands separators
    s = s.replace(/\./g, "");
  } else if (commas > 0 && dots === 0) {
    // 1,200,000 or decimal comma 1200,50
    if (commas > 1 || /,\d{3}$/.test(s)) s = s.replace(/,/g, "");
    else s = s.replace(",", ".");
  } else if (commas > 0 && dots === 1) {
    if (s.lastIndexOf(",") < s.lastIndexOf(".")) s = s.replace(/,/g, "");
    else s = s.replace(/\./g, "").replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function formatMoneyInput(amount: number): string {
  if (!amount) return "";
  return String(Math.round(amount));
}

export const COMMIT_STORAGE_KEY = "nil-committed-school";

export interface CommittedSchoolPayload {
  schoolName: string;
  state: string;
  conference: string;
  yearlyNilIncome: number;
  filingStatus: FilingStatus;
  offerAmount: number;
  offerBasis: OfferBasis;
  offerYears: number;
  committedAt: string;
}

export function schoolKey(school: Pick<D1School, "name" | "state">): string {
  return `${school.name}|${school.state}`;
}

export function createOffer(
  school: D1School,
  defaults?: Partial<Pick<SchoolOffer, "amount" | "basis" | "years" | "filingStatus">>,
): SchoolOffer {
  return {
    key: schoolKey(school),
    schoolName: school.name,
    state: school.state,
    conference: school.conference,
    transitioning: school.transitioning,
    amount: defaults?.amount ?? DEFAULT_OFFER_AMOUNT,
    basis: defaults?.basis ?? "yearly",
    years: defaults?.years ?? DEFAULT_OFFER_YEARS,
    filingStatus: defaults?.filingStatus ?? "single",
  };
}

/** Converts a yearly or total offer into the year-1 NIL income used by the tax model. */
export function yearlyIncomeFromOffer(offer: Pick<SchoolOffer, "amount" | "basis" | "years">): number {
  const amount = Math.max(0, offer.amount || 0);
  if (offer.basis === "yearly") return amount;
  const years = Math.max(1, Math.round(offer.years || DEFAULT_OFFER_YEARS));
  return amount / years;
}

export function rankSchoolOffer(offer: SchoolOffer): SchoolOfferRanking {
  const yearlyIncome = yearlyIncomeFromOffer(offer);
  const ranking = rankState({
    nilIncome: yearlyIncome,
    filingStatus: offer.filingStatus,
    state: offer.state,
  });
  const years = Math.max(1, Math.round(offer.years || DEFAULT_OFFER_YEARS));
  return {
    offer,
    yearlyIncome,
    yearOneCash: ranking.bestCash,
    totalCash: ranking.bestCash * years,
    ranking,
  };
}

/**
 * Rank shortlisted schools by year-1 after-tax cash.
 * Blank/$0 offers are excluded until an amount is entered.
 * Ties stay as separate rows; school name is the tie-breaker so order is stable.
 */
export function rankSchoolOffers(offers: SchoolOffer[]): SchoolOfferRanking[] {
  return offers
    .filter((offer) => yearlyIncomeFromOffer(offer) > 0)
    .map(rankSchoolOffer)
    .sort((a, b) => {
      if (b.yearOneCash !== a.yearOneCash) return b.yearOneCash - a.yearOneCash;
      return a.offer.schoolName.localeCompare(b.offer.schoolName);
    });
}

export function toCommittedPayload(row: SchoolOfferRanking): CommittedSchoolPayload {
  return {
    schoolName: row.offer.schoolName,
    state: row.offer.state,
    conference: row.offer.conference,
    yearlyNilIncome: row.yearlyIncome,
    filingStatus: row.offer.filingStatus,
    offerAmount: row.offer.amount,
    offerBasis: row.offer.basis,
    offerYears: row.offer.years,
    committedAt: new Date().toISOString(),
  };
}

const COMMIT_EVENT = "nil-committed-school-changed";

function notifyCommittedChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COMMIT_EVENT));
}

export function saveCommittedSchool(payload: CommittedSchoolPayload): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(payload);
  sessionStorage.setItem(COMMIT_STORAGE_KEY, raw);
  cachedCommitRaw = raw;
  cachedCommitValue = payload;
  notifyCommittedChange();
}

/** Cached so useSyncExternalStore getSnapshot stays referentially stable. */
let cachedCommitRaw: string | null = null;
let cachedCommitValue: CommittedSchoolPayload | null = null;

export function readCommittedSchool(): CommittedSchoolPayload | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(COMMIT_STORAGE_KEY);
  if (!raw) {
    cachedCommitRaw = null;
    cachedCommitValue = null;
    return null;
  }
  if (raw === cachedCommitRaw) return cachedCommitValue;
  try {
    cachedCommitRaw = raw;
    cachedCommitValue = JSON.parse(raw) as CommittedSchoolPayload;
    return cachedCommitValue;
  } catch {
    cachedCommitRaw = null;
    cachedCommitValue = null;
    return null;
  }
}

export function clearCommittedSchool(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(COMMIT_STORAGE_KEY);
  cachedCommitRaw = null;
  cachedCommitValue = null;
  notifyCommittedChange();
}

/** Subscribe helper for useSyncExternalStore over the committed-school session value. */
export function subscribeCommittedSchool(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(COMMIT_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(COMMIT_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
