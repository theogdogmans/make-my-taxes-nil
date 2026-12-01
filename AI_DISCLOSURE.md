# AI Disclosure :  NIL (Make My Taxes NIL)

## 1. What AI was used for

- Interpreting the Issues in Accounting Education NIL case study
- Researching TY2025 federal tax parameters (brackets, SE tax, QBI, standard deduction)
- Building the Next.js application (tax engine, UI, presets, documentation)
- Branding ideation around the NIL acronym / “Make My Taxes NIL” tagline
- Drafting educational primer and athlete-facing copy
- Dec 1 update: verifying TY2026 figures against IRS Rev. Proc. 2025-32 and the §179 / bonus depreciation rules; correcting outdated TY2025 §179 and bonus values; moving tax values into per-year tables; adding goals (year-1 cash need, horizon, priority), a multi-year projection, the SSTB toggle, out-of-state appearance tax, and the related UI and results
- Dec 1 state tax pass: replaced flat state rates with 2026 state brackets, state corporate tax, average local tax, nonresident brackets, a state summary with sources, and a compare-states panel; fixed an S-corp nonresident tax double count
- Dec 1 Excel + accuracy check: workbook now exports goals, multi-year projection, NIL rules, state corporate tax, retained earnings, and a State & NIL Law tab; state brackets re-checked against Tax Foundation
- Dec 1 school and NIL law pages: added Choosing a School (rank states on a sample deal, list Division I schools by state) and Already Committed (state returns, quarterly estimates, structure, checklist), with state NIL-law summaries
- Dec 1 school offer comparison: Choosing a School accepts per-school yearly or total NIL offers with per-school filing status, ranks schools separately by year-1 after-tax cash, and commits the chosen school into Already Committed
- Dec 1 nexus & multi-state NIL: activity tags (appearance / social-ads / licensing / merch), merch sales-tax nexus checklist, primer and Already Committed explainers; nonresident income tax only on service rows

## 2. Chain of prompting / iteration log

1. **Kickoff** :  Build a portable NIL tax-planning website; local + GitHub; later Vercel; chase both completeness and UX bonus points; use attached case PDF.
2. **Scope** :  Dual Advisor/Athlete UX; entity comparison; federal+state; case presets; AI disclosure required.
3. **Naming v1** :  Funny NIL acronym ideas (Never Invite Levies, etc.).
4. **Naming v2** :  Human idea: “make my taxes NIL” (nil = zero).
5. **Brand lock** :  Short brand **NIL**, tagline **Make My Taxes NIL**, expansion **Nullify Income Levies**; repo `make-my-taxes-nil`.
6. **Tax research** :  Agent retrieved IRS TY2025 parameters for the model.
7. **Build iterations** :  Domain types → tax modules → scenarios → pages → GitHub.
8. **Repo access** :  User asked whether a GitHub invitation had arrived; AI checked GitHub, cloned the project, and created a branch named Luke. Nothing on the live site was changed.
9. **Brainstorm** :  User asked for improvement ideas; AI reviewed the planner and engine and listed ideas.
10. **Assignment brief + local install** :  User pasted the assignment brief and asked for local editing; AI ran `npm install`, confirmed build and lint.
11. **Full improvement pass (Dec 1)** :  User asked for all four improvement areas done locally on Luke with a change list. AI pulled the IRS TY2026 figures and §179 rules; found that the first draft's 2025 §179 limits and 40% bonus rate were wrong; moved tax values into per-year tables; added goals, NIL rules, and the multi-year view; compared results before and after. Starr and Alex results did not change. Rob Year 1 and Year 2 changed because of the corrected §179 and TY2026 rules.
12. **State tax pass (Dec 1)** :  User asked whether Florida has rules for every state, then asked for the seven state-tax ideas to be built with a Word change list. AI loaded 2026 state tables from Tax Foundation, wrote the state data and engine changes, verified the figures with hand checks and a run over all 51 jurisdictions, and compared sample scenario results before and after. Recommendations stayed the same for all six sample scenarios.
13. **School and NIL law pages (Dec 1)** :  User asked for a page to compare states before choosing a school (tax and NIL law, with the Division I schools in each selected state) and a page for athletes already committed. AI parsed the Wikipedia Division I list (365 schools), wrote the NIL-law summaries from a College Football Business table current to Oct. 15, 2026, and built both pages on the existing tax engine.
14. **Excel + accuracy check (Dec 1)** :  Excel download updated to include goals, multi-year projection, out-of-state appearances, state corporate tax, retained earnings, and a State & NIL Law tab. State tax brackets re-checked against Tax Foundation Jan. 1, 2026; Arkansas school-pay tax note and S. 4668 House status tightened.
15. **School offer comparison (Dec 1)** :  User asked to enter NIL offers when selecting schools, with yearly and total options, after-tax ranking, per-school filing settings, separate rows even when amounts match, and a commit handoff to Already Committed. AI built the offer model and UI.
16. **Nexus & multi-state NIL (Dec 1)** :  User asked how to handle merch sales nexus and social/ads across states after class. AI added activity tags, merch sales-tax nexus checklist, primer/Already Committed explainers, and limited nonresident income tax to appearance/social service rows.

## 3. Output classification

### a) Purely AI generated

- Initial constant tables from published IRS figures (spot-checked)
- First-pass Next.js components and visual theme
- Athlete-view language simplifications
- First draft of disclosure structure
- Initial 2025 §179 limits ($1.25M / $3.13M) and 40% bonus rate. Found outdated on Dec 1 review; corrected to $2.5M / $4.0M and 100%

### b) Hybrid AI / human generated

- Brand: human “make my taxes NIL” + AI packaging (Nullify Income Levies)
- Tax engine: AI implementation directed by human case requirements
- Starr / Rob / Alex presets: AI-encoded from human-provided PDF
- Dec 1 update: human chose the four improvement areas and asked for a change list; AI wrote the code and retrieved TY2026 IRS figures. The group must still check the figures against the IRS sources and confirm the model choices
- Dec 1 state tax pass: human chose the state-tax ideas; AI pulled the 2026 state tables and wrote the data and engine changes. Notes marked not modeled are limits; the group should check state figures before relying on them.
- Dec 1 school and NIL law pages: human chose the layout, the sample-deal comparison and the checklist; AI parsed the school list and wrote the NIL-law summaries. NIL-law entries come from secondary trackers, and some are marked as conflicting; check the statute before relying on them.
- Dec 1 school offer comparison: human chose yearly/total offers, per-school filing status, after-tax ranking, separate equal-offer rows, and commit into Already Committed; AI wrote the ranking and UI
- Dec 1 nexus & multi-state NIL: human raised class questions on merch nexus and multi-state social/ads; AI added activity tags, merch checklist, and explainers. Sales-tax flags use common educational thresholds only.
- README / submission packaging

### c) Purely human generated

- Assignment requirements and bonus criteria
- Choice of website + GitHub + Vercel path
- Final confirmation of NIL brand + tagline
- Student names, live demo talk track, and any post-scaffold edits by teammates

## 4. Which AI(s) were used

| AI | Purpose |
| --- | --- |
| **Cursor agent (Composer)** | Primary architecture, coding, UI, docs, git workflow |
| **Agent web/IRS retrieval tools** | Pull TY2025 tax parameters into the model |

No other generative AI was required for the core submission. Add an addendum if teammates use additional tools later.
