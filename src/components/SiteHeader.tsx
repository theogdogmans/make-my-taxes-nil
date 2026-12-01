import Link from "next/link";

const links = [
  { href: "/planner", label: "Planner" },
  { href: "/primer", label: "Tax Primer" },
  { href: "/disclosure", label: "AI Disclosure" },
];

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/80 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="group flex items-baseline gap-2">
          <span className="font-display text-2xl font-extrabold tracking-tight text-foam">
            NIL
          </span>
          <span className="hidden text-xs font-medium uppercase tracking-[0.18em] text-muted sm:inline">
            Make My Taxes{" "}
            <span className="text-mint group-hover:underline">NIL</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-muted transition hover:bg-mint/10 hover:text-foam"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/planner"
            className="btn-primary ml-1 hidden !px-4 !py-2 text-sm sm:inline-flex"
          >
            Open workspace
          </Link>
        </nav>
      </div>
    </header>
  );
}
