"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DesktopWindowControls } from "@/components/DesktopWindowControls";
import { TaxLogicBridge, TaxLogicButton } from "@/components/TaxLogicControls";

const links = [
  { href: "/choosing-a-school", label: "Choosing a School" },
  { href: "/already-committed", label: "Already Committed" },
  { href: "/planner", label: "Planner" },
  { href: "/primer", label: "Tax Primer" },
  { href: "/disclosure", label: "AI Disclosure" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/80 bg-ink/80 backdrop-blur-md">
      <TaxLogicBridge />
      {/* Desktop only: right padding keeps nav clear of the window buttons */}
      <div className="nil-header-inner mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <DesktopWindowControls />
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
          <TaxLogicButton />
          {links.map((l) => {
            const active =
              pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-mint text-ink"
                    : "text-muted hover:bg-mint/10 hover:text-foam"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
