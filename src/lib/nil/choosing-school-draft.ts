import type { FilingStatus } from "@/lib/types";
import type { OfferBasis, SchoolOffer } from "@/lib/nil/offers";

export const CHOOSING_SCHOOL_DRAFT_KEY = "nil-choosing-school-draft";

export interface ChoosingSchoolDraft {
  selected: string[];
  offers: Record<string, SchoolOffer>;
  amountDrafts: Record<string, string>;
  expandedState: string | null;
  savedAt: string;
}

const DRAFT_EVENT = "nil-choosing-school-draft-changed";

function notifyDraftChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DRAFT_EVENT));
}

let cachedRaw: string | null = null;
let cachedValue: ChoosingSchoolDraft | null = null;

function sanitizeOffer(raw: unknown): SchoolOffer | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Partial<SchoolOffer>;
  if (!o.key || !o.schoolName || !o.state) return null;
  const basis: OfferBasis = o.basis === "total" ? "total" : "yearly";
  const filingStatus: FilingStatus = o.filingStatus === "mfj" ? "mfj" : "single";
  return {
    key: String(o.key),
    schoolName: String(o.schoolName),
    state: String(o.state),
    conference: String(o.conference || ""),
    transitioning: o.transitioning ? true : undefined,
    amount: Math.max(0, Number(o.amount) || 0),
    basis,
    years: Math.max(1, Math.round(Number(o.years) || 4)),
    filingStatus,
  };
}

export function readChoosingSchoolDraft(): ChoosingSchoolDraft | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(CHOOSING_SCHOOL_DRAFT_KEY);
  if (!raw) {
    cachedRaw = null;
    cachedValue = null;
    return null;
  }
  if (raw === cachedRaw) return cachedValue;
  try {
    const parsed = JSON.parse(raw) as Partial<ChoosingSchoolDraft>;
    if (!parsed || typeof parsed !== "object") return null;

    const offersIn =
      parsed.offers && typeof parsed.offers === "object" ? parsed.offers : {};
    const offers: Record<string, SchoolOffer> = {};
    for (const [key, value] of Object.entries(offersIn)) {
      const offer = sanitizeOffer(value);
      if (offer) offers[key] = offer;
    }

    const amountDraftsIn =
      parsed.amountDrafts && typeof parsed.amountDrafts === "object"
        ? parsed.amountDrafts
        : {};
    const amountDrafts: Record<string, string> = {};
    for (const [key, value] of Object.entries(amountDraftsIn)) {
      if (typeof value === "string") amountDrafts[key] = value;
    }

    const selected = Array.isArray(parsed.selected)
      ? parsed.selected.filter((c): c is string => typeof c === "string")
      : [];

    cachedRaw = raw;
    cachedValue = {
      selected,
      offers,
      amountDrafts,
      expandedState:
        typeof parsed.expandedState === "string" || parsed.expandedState === null
          ? parsed.expandedState
          : null,
      savedAt: parsed.savedAt || new Date().toISOString(),
    };
    return cachedValue;
  } catch {
    cachedRaw = null;
    cachedValue = null;
    return null;
  }
}

export function saveChoosingSchoolDraft(
  draft: Omit<ChoosingSchoolDraft, "savedAt">,
): void {
  if (typeof window === "undefined") return;
  const payload: ChoosingSchoolDraft = {
    ...draft,
    savedAt: new Date().toISOString(),
  };
  const raw = JSON.stringify(payload);
  sessionStorage.setItem(CHOOSING_SCHOOL_DRAFT_KEY, raw);
  cachedRaw = raw;
  cachedValue = payload;
  notifyDraftChange();
}

export function clearChoosingSchoolDraft(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(CHOOSING_SCHOOL_DRAFT_KEY);
  cachedRaw = null;
  cachedValue = null;
  notifyDraftChange();
}
