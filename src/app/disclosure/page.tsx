export default function DisclosurePage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mint">
        Required · AI disclosure
      </p>
      <h1 className="font-display mt-3 text-4xl font-extrabold text-foam sm:text-5xl">
        How AI was used on this project
      </h1>
      <p className="mt-4 text-muted leading-relaxed">
        This page satisfies the assignment&apos;s AI disclosure: tools used,
        prompting chain, and classification of submitted outputs.
      </p>

      <Section title="1. What AI was used for">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            Interpreting the Issues in Accounting Education NIL case (entity
            choice, Starr / Rob / Alex fact patterns).
          </li>
          <li>
            Researching TY2025 federal brackets, standard deduction, SE tax, SS
            wage base, QBI thresholds, and simplified state rate tables.
          </li>
          <li>
            Designing and implementing the Next.js web app (tax engine, UI,
            presets, primer, docs).
          </li>
          <li>
            Branding workshop for the NIL / “Make My Taxes NIL” product name.
          </li>
          <li>
            Drafting educational explanations (primer language, athlete-view
            copy, recommendation narratives).
          </li>
        </ul>
      </Section>

      <Section title="2. Chain of prompting / iteration log">
        <ol className="list-decimal space-y-4 pl-5 text-muted">
          <li>
            <strong className="text-foam">Kickoff:</strong> User asked to build
            a portable website for NIL tax planning, run locally, push to
            GitHub, later Vercel; target both completeness and UX bonus points;
            attached the AAA NIL case PDF.
          </li>
          <li>
            <strong className="text-foam">Scope plan:</strong> AI proposed dual
            Advisor/Athlete UX, entity comparison, federal+state model, case
            presets, and AI disclosure - asked for project name / repo prefs.
          </li>
          <li>
            <strong className="text-foam">Naming v1:</strong> User requested a
            funny NIL acronym (“like no more taxes”). AI offered expansions
            (Never Invite Levies, Not IRS’s Lunch, etc.).
          </li>
          <li>
            <strong className="text-foam">Naming v2:</strong> User proposed
            “make my taxes NIL” (nil = zero). AI suggested brand NIL + tagline
            “Make My Taxes NIL” + expansion Nullify Income Levies.
          </li>
          <li>
            <strong className="text-foam">Lock brand:</strong> User confirmed
            short brand NIL with that tagline. AI created{" "}
            <code className="text-mint">make-my-taxes-nil</code>, scaffolded
            Next.js, built tax engine + UI.
          </li>
          <li>
            <strong className="text-foam">
              Tax research prompts (tooling):
            </strong>{" "}
            Looked up 2025 federal brackets, standard deduction, SE tax / wage
            base, and QBI instructions to parameterize the model.
          </li>
          <li>
            <strong className="text-foam">Implementation iterations:</strong>{" "}
            Typed domain model → federal/state/depreciation modules → comparison
            engine → Starr/Rob/Alex presets → landing + planner + primer + this
            disclosure → GitHub publish.
          </li>
        </ol>
      </Section>

      <Section title="3. Output classification">
        <div className="space-y-4">
          <Class
            kind="a) Purely AI generated"
            items={[
              "Initial tax-constant tables drafted from published IRS figures (then spot-checked).",
              "First-pass React/Next.js component structure and CSS theme.",
              "Athlete-view plain-language rewrites of recommendation bullets.",
              "This disclosure page’s first draft structure.",
            ]}
          />
          <Class
            kind="b) Hybrid AI / human generated"
            items={[
              "Product brand: human concept (“make my taxes NIL”) + AI acronym packaging (Nullify Income Levies).",
              "Tax engine formulas: AI-coded from human case requirements + textbook/entity-choice logic; human directed scenarios and bonus-point goals.",
              "Case presets (Starr / Rob / Alex): AI encoded arithmetic from the PDF; human supplied the source case.",
              "README / submission packaging shaped for instructor evaluation.",
            ]}
          />
          <Class
            kind="c) Purely human generated"
            items={[
              "Assignment requirements and grading dimensions (completeness + UX).",
              "Decision to ship as a website (not Excel-only) with GitHub + future Vercel.",
              "Final brand choice confirming NIL short name + tagline.",
              "Any group member names, personal reflections, or live demo narration added by students after this scaffold.",
            ]}
          />
        </div>
      </Section>

      <Section title="4. Which AI(s) were used">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <strong className="text-foam">Cursor agent (Composer):</strong>{" "}
            Primary build partner - architecture, coding, UI, docs, git/GitHub
            workflow, and iteration on the live codebase.
          </li>
          <li>
            <strong className="text-foam">
              Web / IRS source retrieval via agent tools:
            </strong>{" "}
            Used to pull current TY2025 bracket and SE/QBI parameters into the
            model (not a separate chat product).
          </li>
        </ul>
        <p className="mt-4 text-sm text-muted">
          No other generative AI systems were required for the core submission.
          If teammates later use ChatGPT / Copilot / etc. for polish, add a
          dated addendum below with purpose per tool.
        </p>
        <div className="panel mt-4 p-4 text-sm text-muted">
          <p className="font-semibold text-foam">Addendum (optional)</p>
          <p className="mt-2">Date · Tool · Purpose · Output class (a/b/c):</p>
          <p className="mt-2 italic">none yet</p>
        </div>
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 border-t border-line pt-8">
      <h2 className="font-display text-2xl font-bold text-foam">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Class({ kind, items }: { kind: string; items: string[] }) {
  return (
    <div className="panel p-5">
      <h3 className="font-display text-lg text-mint">{kind}</h3>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
