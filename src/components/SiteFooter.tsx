import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-line mt-auto">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display text-foam">NIL</span> · Nullify Income
          Levies · Educational tax-planning demo for student-athlete NIL.
        </p>
        <div className="flex gap-4">
          <Link href="/disclosure" className="hover:text-mint">
            AI Disclosure
          </Link>
          <Link href="/primer" className="hover:text-mint">
            Primer
          </Link>
        </div>
      </div>
      <p className="mx-auto max-w-7xl px-5 pb-8 text-xs text-muted/80">
        Not tax, legal, or accounting advice. TY2025 and TY2026 educational model with
        simplified state rates. Confirm with a licensed professional before
        filing or forming an entity.
      </p>
    </footer>
  );
}
