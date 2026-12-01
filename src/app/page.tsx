import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:pt-24">
          <div>
            <p className="animate-rise mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-mint">
              Nullify Income Levies
            </p>
            <h1 className="animate-rise-delay-1 font-display text-5xl font-extrabold leading-[0.95] text-foam sm:text-7xl">
              NIL
              <span className="block text-mint">Make My Taxes NIL</span>
            </h1>
            <p className="animate-rise-delay-2 mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Entity choice, SE tax, QBI, salary vs distributions, depreciation,
              and state residency - modeled for student-athlete NIL deals so
              advisors and athletes can see the after-tax story fast.
            </p>
            <div className="animate-rise-delay-2 mt-8 flex flex-wrap gap-3">
              <Link href="/planner" className="btn-primary animate-pulse-mint">
                Launch planner
              </Link>
              <Link href="/primer" className="btn-ghost">
                Read the tax primer
              </Link>
              <a
                href="https://github.com/theogdogmans/nil-downloads/releases/latest/download/NIL-Setup-0.1.0.exe"
                className="btn-primary"
                download
              >
                Download for Windows
              </a>
              <a
                href="https://github.com/theogdogmans/nil-downloads/releases/latest/download/NIL-Mac-0.1.0.dmg"
                className="btn-ghost"
                download
              >
                Download for Mac
              </a>
            </div>
          </div>

          <div className="animate-rise-delay-2 panel relative p-6 sm:p-8">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-mint/20 blur-2xl" />
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              Dual workspace
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-foam">
              Advisor depth. Athlete clarity.
            </h2>
            <ul className="mt-6 space-y-4 text-sm text-muted">
              <li className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-mint" />
                Side-by-side sole prop, LLC, S-corp, and C-corp cash results
              </li>
              <li className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sun" />
                Case presets: Starr, Rob, and Alex - plus custom fact patterns
              </li>
              <li className="flex gap-3">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-coral" />
                Federal + state exposure with plain-language recommendations
              </li>
            </ul>
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-line pt-6 text-center">
              <div>
                <p className="font-display text-2xl text-mint">4</p>
                <p className="text-xs text-muted">Entities</p>
              </div>
              <div>
                <p className="font-display text-2xl text-sun">50</p>
                <p className="text-xs text-muted">State models</p>
              </div>
              <div>
                <p className="font-display text-2xl text-foam">2</p>
                <p className="text-xs text-muted">UX modes</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-ink-2/40">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 md:grid-cols-3">
          {[
            {
              title: "Short-term cash",
              body: "Compare what the athlete actually keeps this year under each entity and distribution policy.",
            },
            {
              title: "Long-term posture",
              body: "See how retention, depreciation timing, and residency shift Year 1 vs Year 2 (and beyond).",
            },
            {
              title: "Client-ready story",
              body: "Toggle Athlete View for a non-jargon summary they can actually use in a meeting.",
            },
          ].map((card) => (
            <div key={card.title} className="panel p-6">
              <h3 className="font-display text-xl font-bold text-foam">
                {card.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {card.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
