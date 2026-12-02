import type {
  FilingStatus,
  MerchStateSales,
  OutOfStateAppearance,
} from "@/lib/types";

export const ALREADY_COMMITTED_DRAFT_KEY = "nil-already-committed-draft";

export interface AlreadyCommittedDraft {
  playState: string;
  nilIncome: number;
  filingStatus: FilingStatus;
  appearances: OutOfStateAppearance[];
  merchSales: MerchStateSales[];
  manual: boolean;
  savedAt: string;
}

const DRAFT_EVENT = "nil-already-committed-draft-changed";

function notifyDraftChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DRAFT_EVENT));
}

let cachedRaw: string | null = null;
let cachedValue: AlreadyCommittedDraft | null = null;

export function readAlreadyCommittedDraft(): AlreadyCommittedDraft | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(ALREADY_COMMITTED_DRAFT_KEY);
  if (!raw) {
    cachedRaw = null;
    cachedValue = null;
    return null;
  }
  if (raw === cachedRaw) return cachedValue;
  try {
    const parsed = JSON.parse(raw) as AlreadyCommittedDraft;
    if (!parsed || typeof parsed !== "object") return null;
    cachedRaw = raw;
    cachedValue = {
      playState: String(parsed.playState || "TX"),
      nilIncome: Math.max(0, Number(parsed.nilIncome) || 0),
      filingStatus: parsed.filingStatus === "mfj" ? "mfj" : "single",
      appearances: Array.isArray(parsed.appearances) ? parsed.appearances : [],
      merchSales: Array.isArray(parsed.merchSales) ? parsed.merchSales : [],
      manual: Boolean(parsed.manual),
      savedAt: parsed.savedAt || new Date().toISOString(),
    };
    return cachedValue;
  } catch {
    cachedRaw = null;
    cachedValue = null;
    return null;
  }
}

export function saveAlreadyCommittedDraft(
  draft: Omit<AlreadyCommittedDraft, "savedAt">,
): void {
  if (typeof window === "undefined") return;
  const payload: AlreadyCommittedDraft = {
    ...draft,
    savedAt: new Date().toISOString(),
  };
  const raw = JSON.stringify(payload);
  sessionStorage.setItem(ALREADY_COMMITTED_DRAFT_KEY, raw);
  cachedRaw = raw;
  cachedValue = payload;
  notifyDraftChange();
}

export function clearAlreadyCommittedDraft(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(ALREADY_COMMITTED_DRAFT_KEY);
  cachedRaw = null;
  cachedValue = null;
  notifyDraftChange();
}

export function subscribeAlreadyCommittedDraft(
  onStoreChange: () => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(DRAFT_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(DRAFT_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
