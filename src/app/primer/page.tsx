import Link from "next/link";

export default function PrimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-mint">
        Requirement 1 · Broad primer
      </p>
      <h1 className="font-display mt-3 text-4xl font-extrabold text-foam sm:text-5xl">
        NIL tax primer for single-owner entities
      </h1>
      <p className="mt-4 text-muted leading-relaxed">
        This primer is written for any student athlete earning NIL income. It
        does not depend on Starr, Rob, or Alex specifically - those fact
        patterns are modeled in the{" "}
        <Link href="/planner" className="text-mint underline">
          planner
        </Link>
        .
      </p>

      <Section title="(a) Entity options - legal vs tax">
        <Entity
          name="Sole proprietorship"
          legal="No separate legal entity. Athlete operates in their own name (or a DBA). Unlimited personal liability."
          tax="Disregarded for tax. Report on Schedule C. Net profit is self-employment income."
        />
        <Entity
          name="Single-member LLC"
          legal="State-law limited liability company. Generally shields personal assets from business creditors if formalities are respected."
          tax="Default: disregarded entity - same federal tax as a sole prop (Schedule C). Can elect S or C corp taxation later via Form 8832 / 2553."
        />
        <Entity
          name="S corporation"
          legal="Corporation (or LLC electing S) with pass-through taxation. Ownership/eligibility limits apply (including one class of stock)."
          tax="Files Form 1120-S. Issues K-1. Owner-employees need reasonable W-2 wages. Remaining profit can be distributed without SE tax (payroll tax still hits wages)."
        />
        <Entity
          name="C corporation"
          legal="Separate taxable corporation. Strong liability shield and familiar corporate formalities."
          tax="Files Form 1120. Pays 21% corporate tax. Owner salary is deductible wages. Distributions are dividends - often taxed again to the shareholder (double tax). No QBI on C-corp earnings."
        />
      </Section>

      <Section title="(b) How income, pay, and distributions are taxed">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <strong className="text-foam">Sole prop / disregarded LLC:</strong>{" "}
            Net profit → income tax + self-employment tax (Social Security +
            Medicare). Half of SE tax is deductible. May claim QBI (§199A)
            subject to limits; many NIL activities look like SSTBs above the
            taxable-income threshold.
          </li>
          <li>
            <strong className="text-foam">S corp:</strong> Reasonable salary →
            income tax + employee/employer FICA. Pass-through profit → income
            tax (and possible QBI) but not SE tax. Distributions generally
            nontaxable to the extent of basis (not a second wage tax).
          </li>
          <li>
            <strong className="text-foam">C corp:</strong> Corp pays 21% on
            taxable income after deductible wages/expenses. Shareholder pays
            ordinary tax on wages and preferential rates on qualified dividends
            (plus possible NIIT). Retaining earnings avoids current dividend tax
            but traps cash in the corp.
          </li>
          <li>
            <strong className="text-foam">Common NIL deductions:</strong>{" "}
            phones, production gear, travel for appearances, contractor coaches,
            COGS for merch, advertising, and depreciation / §179 / bonus on gyms
            and equipment.
          </li>
          <li>
            <strong className="text-foam">Non-cash deals:</strong> Product,
            lodging, and gear received as compensation are income at FMV.
          </li>
        </ul>
      </Section>

      <Section title="(c) Forms athletes (and their entities) often see">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>Form 1040 - individual return</li>
          <li>Schedule C - sole prop / disregarded LLC profit</li>
          <li>Schedule SE - self-employment tax</li>
          <li>Form 1120-S + Schedule K-1 - S corporation</li>
          <li>Form 1120 + 1099-DIV - C corporation</li>
          <li>Form W-2 / Forms 941 - payroll if paying salary</li>
          <li>Form 1099-NEC - typically received from brands/collectives</li>
          <li>State income / franchise / LLC filings as applicable</li>
          <li>Form 8995 / 8995-A - QBI deduction</li>
        </ul>
      </Section>

      <Section title="Federal vs state exposure (NIL lens)">
        <p className="text-muted leading-relaxed">
          Federal rules set the entity and SE/payroll framework. State residency
          and sourcing can change the answer: Florida and Texas have no
          individual income tax; Alabama and Oklahoma do. Athletes who train in
          one state, attend school in another, and appear nationwide should
          document domicile and ask about nonresident withholding. The planner
          lets you toggle residency to stress-test that lever.
        </p>
      </Section>

      <Section title="Nexus & multi-state NIL (where does the tax go?)">
        <p className="text-muted leading-relaxed">
          Two different questions get mixed together in class: (1){" "}
          <strong className="text-foam">income tax sourcing</strong> — which
          state taxes the dollars you earned; and (2){" "}
          <strong className="text-foam">sales-tax economic nexus</strong> — whether
          selling product into a state creates a duty to collect sales tax.
          Your resident state generally taxes all income. Other states tax income
          sourced to them. Credits often reduce double tax, but thresholds and
          rules differ.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <strong className="text-foam">Appearances / events / shoots:</strong>{" "}
            Usually sourced to the state where you physically performed. Can
            create a nonresident income-tax return even for one day.
          </li>
          <li>
            <strong className="text-foam">Social media or ads:</strong> Often
            sourced where you filmed or created the content. A post made in your
            dorm and a shoot flown into another state are not the same fact
            pattern—tag them separately in the planner.
          </li>
          <li>
            <strong className="text-foam">Pure licensing (name / likeness):</strong>{" "}
            Many states follow the athlete&apos;s residence for intangible / royalty
            style NIL. This site does not add nonresident income tax for licensing
            rows; confirm with a CPA when the contract is mixed.
          </li>
          <li>
            <strong className="text-foam">Merchandise sales:</strong> Business
            profit is usually income-taxed where you are a resident. Selling into
            other states can create sales-tax economic nexus once you cross that
            state&apos;s threshold (commonly discussed around $100,000 of sales
            and/or 200 transactions—exact rules vary; marketplace facilitators may
            already collect). Use the merch checklist in the planner / Already
            Committed page as a flag, not a filing.
          </li>
        </ul>
        <p className="text-muted leading-relaxed">
          IRS guidance also tells athletes to track where NIL services are
          performed for state tax. See the{" "}
          <Link href="/planner" className="text-mint underline">
            planner
          </Link>{" "}
          multi-state deal tags and the{" "}
          <Link href="/already-committed" className="text-mint underline">
            Already Committed
          </Link>{" "}
          nexus notes.
        </p>
      </Section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/planner" className="btn-primary">
          Open the planner
        </Link>
        <Link href="/disclosure" className="btn-ghost">
          AI disclosure
        </Link>
      </div>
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
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Entity({
  name,
  legal,
  tax,
}: {
  name: string;
  legal: string;
  tax: string;
}) {
  return (
    <div className="panel p-5">
      <h3 className="font-display text-xl text-mint">{name}</h3>
      <p className="mt-3 text-sm text-muted">
        <span className="font-semibold text-foam">Legal: </span>
        {legal}
      </p>
      <p className="mt-2 text-sm text-muted">
        <span className="font-semibold text-foam">Tax: </span>
        {tax}
      </p>
    </div>
  );
}
