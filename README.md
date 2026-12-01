# NIL - Make My Taxes NIL

**Nullify Income Levies** · Student-athlete NIL tax planning **desktop software**

Windows app for advisors and athletes to compare sole proprietorship, single-member LLC, S corporation, and C corporation outcomes on NIL fact patterns (including Starr Jackson, Rob Benson, and Alex Carroll).

---

## How to launch on a Windows desktop

### Option A - Easiest (Desktop shortcut)

1. Make sure the app has been built once on this computer (see **Build the software** below if `dist-desktop\win-unpacked\` does not exist yet).
2. In this project folder, double-click **`Create Desktop Shortcut.bat`**.
3. On your Desktop, double-click **`NIL Make My Taxes NIL`**.
4. The software window opens (same screens as the original UI: Planner, Choosing a School, Already Committed, Primer, AI Disclosure, Excel export).

That shortcut is the normal day-to-day way to open NIL.

### Option B - Open the app file directly

1. Go to:  
   `dist-desktop\win-unpacked\`
2. Double-click:  
   **`NIL Make My Taxes NIL.exe`**

### Option C - Installer (optional)

After building installers (`npm run desktop:pack`):

1. Run **`dist-desktop\NIL-Setup-0.1.0.exe`** (or the Setup file shown in that folder).
2. Finish the installer.
3. Use the Start Menu / Desktop shortcut it creates: **NIL Make My Taxes NIL**.

---

## Build the software (first time on a computer)

You need **Node.js 20.9+** and Windows x64.

```bash
npm install
npm run desktop:pack
```

This creates:

- `dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe` (ready to run)
- Setup / portable installers under `dist-desktop\`

Then run **`Create Desktop Shortcut.bat`** so you can open it from the Desktop.

### Dev mode (optional, for coding)

```bash
npm install
npm run desktop
```

Opens the same UI in a desktop window while you develop.

---

## What is included

| Area | Features |
| --- | --- |
| **Planner** | Advisor / Athlete views, entity comparison |
| **Choosing a School / Already Committed** | School and NIL-law planning tools |
| **Excel export** | Branded multi-tab workbook |
| **Case presets** | Starr, Rob, Alex (+ custom athlete) |
| **Tax model** | Federal + state estimates, entity choice, planning tips |
| **Primer + AI Disclosure** | Required coursework materials |

More desktop detail: see **`SOFTWARE.md`**.

---

## Important disclaimer

Educational model for coursework only. **Not tax, legal, or accounting advice.** Confirm with a CPA/EA before filing or forming an entity.

---

## Submission note

Primary deliverable on this branch: **Windows desktop software** (not a hosted website). Zip the project (exclude `node_modules`, `.next`, and ideally large `dist-desktop` rebuild artifacts if regenerating) and include this README, `SOFTWARE.md`, `AI_DISCLOSURE.md`, and the built `.exe` / shortcut instructions.
