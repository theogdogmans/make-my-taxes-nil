# NIL Desktop Software

**NIL - Make My Taxes NIL** ships as native **Windows desktop software** that looks and acts exactly like the existing app UI. The Electron shell only opens a window around the same Next.js product — no separate redesign.

This is the submission path that avoids a “hosted website” maintenance model while keeping the full interface (Planner, Choosing a School, Already Committed, Primer, AI Disclosure, Excel export).

## Create a Desktop shortcut (new computer)

After you copy this project (or the built `dist-desktop` folder) onto a new Windows PC:

1. Double-click **`Create Desktop Shortcut.bat`** in the project root  
   (or run `scripts\Create-Desktop-Shortcut.ps1`)
2. A shortcut named **NIL Make My Taxes NIL** appears on the Desktop
3. Double-click that shortcut anytime to open the software

The script prefers a packaged `.exe` under `dist-desktop\`. If none exists yet, it falls back to `npm run desktop` (requires Node).

## Run in development (identical UI)

```bash
npm install
npm run desktop
```

This starts the same app on port 3000 and opens it in a desktop window.

## Build Windows installers

```bash
npm install
npm run desktop:pack
```

Outputs (in `dist-desktop/`):

- `NIL-Make-My-Taxes-NIL-0.1.0-win.exe` — installer (NSIS)
- `NIL-Make-My-Taxes-NIL-0.1.0-win.exe` portable variant from electron-builder portable target

Requires Node **20.9+** and Windows x64.

## How tax-law updates work (professor concern)

Tax parameters still live in versioned code modules (`src/lib/tax/…`, tax-year packs). Updating for a new year is a parameter update + rebuild of the desktop app — same as any professional planning tool, without needing a public website.

## Branch policy

- **`master`** — Luke / live shared line (do not use this branch for desktop packaging commits unless the team agrees)
- **`josh`** — desktop software packaging work
- **`Luke`** — Luke’s branch

## Note

Browser-based `npm run dev` still works for development. The graded deliverable for the “no website” constraint is the **desktop build**.
