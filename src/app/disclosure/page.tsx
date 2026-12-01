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
            Researching TY2025 and TY2026 federal brackets, standard deduction,
            SE tax, SS wage base, QBI thresholds, §179 and bonus depreciation
            limits, and simplified state rate tables.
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
          <li>
            Checking the model against IRS guidance and correcting errors,
            then adding TY2026 tables, goal-based ranking, a multi-year
            projection, SSTB treatment, and out-of-state appearance tax.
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
          <li>
            <strong className="text-foam">Repo access and branch:</strong> User
            asked whether a GitHub invitation had arrived, then asked for a
            personal branch. AI checked GitHub, cloned the project, and created
            a branch named Luke. Nothing on the live site was changed.
          </li>
          <li>
            <strong className="text-foam">Improvement brainstorm:</strong> User
            asked for improvement ideas and whether instructions were needed.
            AI reviewed the planner and engine code and listed ideas.
          </li>
          <li>
            <strong className="text-foam">Assignment brief and local install:</strong>{" "}
            User pasted the assignment brief and asked for local editing. AI
            installed dependencies and confirmed the build and lint pass.
          </li>
          <li>
            <strong className="text-foam">Full improvement pass (Dec 1):</strong>{" "}
            User asked for all four improvement areas, done locally on Luke, with
            a change list. AI pulled the IRS TY2026 figures and §179 rules,
            found that the 2025 §179 limits and bonus rate in the first draft
            were wrong, moved tax values into per-year tables, added the goals,
            NIL rules, and multi-year view, and compared results before and
            after. Starr and Alex results did not change. Rob Year 1 and Year 2
            changed because of the corrected §179 and TY2026 rules.
          </li>
          <li>
            <strong className="text-foam">State tax pass (Dec 1):</strong>{" "}
            User asked for the state-tax ideas to be built, including whether
            Florida has rules for every state. AI replaced flat state rates with
            2026 brackets for all 50 states and DC from Tax Foundation tables,
            added state corporate tax, average local tax, nonresident brackets,
            a state summary with sources, and a compare-states panel. AI also
            fixed a double count of S-corp nonresident tax. Recommendations for
            the six sample scenarios stayed the same; dollar results moved
            slightly.
          </li>
          <li>
            <strong className="text-foam">School and NIL law pages (Dec 1):</strong>{" "}
            User asked for a page to compare states before choosing a school
            (tax and NIL law, with any states selected and their Division I
            schools) and a page for athletes already committed (state returns,
            quarterly estimates, structure, checklist). AI parsed the Wikipedia
            Division I list (365 schools), wrote a state NIL-law summary from a
            College Football Business table current to Oct. 15, 2026, and built
            both pages on the existing tax engine. Where sources disagree, the
            page says so.
          </li>
          <li>
            <strong className="text-foam">Excel + accuracy check (Dec 1):</strong>{" "}
            Excel download now includes goals, multi-year projection, out-of-state
            appearances, state corporate tax, retained earnings, and a State &amp;
            NIL Law tab. State tax brackets were re-checked against the Tax
            Foundation Jan. 1, 2026 table; Arkansas school-pay tax note and the
            S. 4668 House status were tightened.
          </li>
          <li>
            <strong className="text-foam">School offer comparison (Dec 1):</strong>{" "}
            Choosing a School now lets you check schools inside a selected state,
            enter each school&apos;s NIL offer as yearly or total package money,
            set filing status per school, and rank every school separately by
            year-1 after-tax cash. Commit carries that school into Already
            Committed planning.
          </li>
          <li>
            <strong className="text-foam">Nexus &amp; multi-state NIL (Dec 1):</strong>{" "}
            Away-state deals can be tagged as appearance, social/ads, licensing, or
            merch. Only service rows drive nonresident income tax. A merch sales-tax
            nexus checklist flags common thresholds. Primer and Already Committed
            explain sourcing vs sales-tax nexus for class.
          </li>
        </ol>
      </Section>

      <Section title="3. Output classification">
        <div className="space-y-4">
          <Class
            kind="a) Purely AI generated"
            items={[
              "Initial tax-constant tables drafted from published IRS figures (then spot-checked). Dec 1 review found the 2025 §179 limits ($1.25M / $3.13M) and 40% bonus rate were outdated; corrected to $2.5M / $4.0M and 100%.",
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
              "Dec 1 update (hybrid): human selected the four improvement areas and asked for a change list; AI wrote the code and retrieved TY2026 IRS figures; the group still needs to check the figures against the IRS sources.",
              "Dec 1 state tax pass (hybrid): human chose the state-tax ideas; AI pulled the 2026 state tables from Tax Foundation and wrote the data and engine changes. Notes marked not modeled are limits, not verified features; the group should check state figures before relying on them.",
              "Dec 1 school and NIL law pages (hybrid): human chose the layout, the sample-deal comparison, and the post-decision checklist; AI parsed the Division I school list and wrote the NIL-law summaries. NIL-law entries are secondary summaries and some are marked as conflicting; check your state's statute before relying on them.",
              "Dec 1 Excel + accuracy check (hybrid): human asked that planner changes flow into Excel and that state tax / NIL rules be re-checked; AI updated the workbook and re-verified Tax Foundation brackets.",
              "Dec 1 school offer comparison (hybrid): human chose per-school yearly/total offers, per-school filing status, after-tax ranking, separate rows for equal offers, and commit into Already Committed; AI built the UI and ranking math.",
              "Dec 1 nexus & multi-state NIL (hybrid): human asked about merch nexus and multi-state social/ads after class; AI added activity tags, merch checklist, and primer/Already Committed explainers. Sales-tax flags use common educational thresholds only.",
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
            Used to pull TY2025 and TY2026 bracket, §179, bonus, and SE/QBI
            parameters into the model (not a separate chat product).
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
