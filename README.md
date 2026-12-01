# NIL  -  Make My Taxes NIL

**Nullify Income Levies** · Student-athlete NIL tax planning workspace

Web app for advisors and athletes to compare **sole proprietorship**, **single-member LLC**, **S corporation**, and **C corporation** outcomes on NIL fact patterns  -  including the Starr Jackson, Rob Benson, and Alex Carroll case scenarios.

## Quick start (any computer)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build && npm start   # production
```

Works anywhere Node.js 20+ and npm are installed. No Excel/Alteryx license required.

## What’s inside

| Area | Features |
| --- | --- |
| **Planner** | Dual **Advisor** / **Athlete** views, live side-by-side entity comparison |
| **Excel export** | Branded multi-tab workbook (Cover, Athlete Snapshot, Scoreboard, Workpapers, Fact Pattern, Plan & Tips) |
| **Case presets** | Starr (50% / full distribution), Rob (Year 1 §179 / Year 2), Alex (40% salary / split salary) |
| **Custom inputs** | Income (cash + FMV), expenses, assets, depreciation method, residency, filing status, spouse wages, distribution & salary % |
| **Tax model (TY2025)** | Federal brackets, SE tax, FICA, corporate 21%, QBI (simplified SSTB phase-out), additional Medicare, NIIT on dividends, 50-state simplified rates |
| **Primer** | Assignment Requirement 1  -  entity legal/tax overview, forms |
| **AI Disclosure** | Tools, prompt chain, a/b/c output classes |

## Deploy (Vercel later)

1. Push this repo to GitHub (already supported).
2. Import the repo in Vercel → Framework Preset **Next.js** → Deploy.
3. No env vars required for the educational calculator.

## Important disclaimer

Educational model for coursework only. **Not tax, legal, or accounting advice.** Simplified state rates and QBI/SSTB treatment; confirm with a CPA/EA before filing or forming an entity.

## Project layout

```
src/
  app/           # Routes: home, planner, primer, disclosure
  components/    # UI + planner
  lib/tax/       # Engine, federal, state, depreciation
  lib/scenarios/ # Starr / Rob / Alex presets
```

## Submission zip

Zip the repo (excluding `node_modules` and `.next`) or clone from GitHub and run `npm install`. Include this README and `/disclosure`.
