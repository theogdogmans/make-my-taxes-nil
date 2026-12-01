import {
  NIL_LAWS_AS_OF,
  SCHOOL_PAY_LABEL,
  STATUS_LABEL,
  getStateNilLaw,
  type NilVerification,
} from "@/lib/nil/state-nil-laws";

const VERIFICATION_LABEL: Record<NilVerification, { text: string; tone: string }> = {
  primary: {
    text: "Checked against the legislature or official text",
    tone: "text-mint",
  },
  cross_checked: {
    text: "Two trackers agree",
    tone: "text-mint",
  },
  conflict: {
    text: "Sources disagree. Confirm before relying on it.",
    tone: "text-sun",
  },
};

/** Plain-language NIL law summary for one state. Used on both planning pages. */
export function NilLawCard({ code }: { code: string }) {
  const law = getStateNilLaw(code);
  if (!law) {
    return (
      <p className="text-sm text-muted">No NIL law summary for this state yet.</p>
    );
  }
  const verification = VERIFICATION_LABEL[law.verification];

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            law.status === "in_force"
              ? "bg-mint/15 text-mint"
              : law.status === "agent_only"
                ? "bg-sun/15 text-sun"
                : "bg-line text-muted"
          }`}
        >
          {STATUS_LABEL[law.status]}
        </span>
        <span className="text-xs text-muted">{SCHOOL_PAY_LABEL[law.schoolPay]}</span>
      </div>

      {law.citation && (
        <p className="text-xs text-muted">
          <span className="text-foam">Citation:</span> {law.citation}
        </p>
      )}

      <p className="text-muted leading-relaxed">{law.summary}</p>

      {law.taxNote && (
        <p className="rounded-lg border border-sun/40 bg-sun/10 p-3 text-xs text-sun">
          Tax note: {law.taxNote}
        </p>
      )}

      <p className={`text-xs ${verification.tone}`}>
        {verification.text}
        {law.verification === "conflict" && law.conflictNote
          ? ` ${law.conflictNote}`
          : ""}
      </p>

      <p className="text-[11px] text-muted/80">
        Summaries current as of {NIL_LAWS_AS_OF}. Source: College Football
        Business state-law table, cross-checked with The Drake Group Education
        Fund database, Athlete Agent Labs, MultiState and state legislature sites.
      </p>
    </div>
  );
}
