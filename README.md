# NIL - Make My Taxes NIL

**Nullify Income Levies** · Student-athlete NIL tax planning **desktop software** for Windows

NIL is a native Windows program. It opens in its own application window (like Excel), not in a web browser, and it does not run a web server.

---

## How to open NIL on your Desktop (start here)

### Step 1 - Build the program (one time per computer)

1. Install **Node.js 20.9 or newer** from https://nodejs.org (LTS version).
2. Open this project folder (`make-my-taxes-nil`).
3. Click the address bar at the top of the folder window, type `powershell`, and press Enter.
4. In the blue PowerShell window, run:

```bash
npm install
npm run desktop:pack
```

Wait until it finishes (a few minutes the first time). This creates the program at:

`dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe`

### Step 2 - Create the Desktop shortcut

1. In the project folder, double-click **`Create Desktop Shortcut.bat`**.
2. A window says "Desktop shortcut created". Press any key to close it.
3. A new icon named **NIL Make My Taxes NIL** appears on your Desktop.

### Step 3 - Open the software

Double-click **NIL Make My Taxes NIL** on your Desktop. The NIL window opens by itself.

---

## Other ways to open it

- **Without a shortcut:** open `dist-desktop\win-unpacked\` and double-click `NIL Make My Taxes NIL.exe`.
- **Installer:** run `dist-desktop\NIL-Setup-0.1.0.exe` to install NIL into Start Menu and Desktop like any program.
- **Portable:** `dist-desktop\NIL-Portable-0.1.0.exe` runs without installing.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Create Desktop Shortcut.bat` says it cannot find the program | Run Step 1 (`npm run desktop:pack`) first. |
| `npm` is not recognized | Install Node.js (Step 1), then close and reopen the folder window. |
| Shortcut does nothing after a rebuild | Run `Create Desktop Shortcut.bat` again so it points at the newest program. |
| Excel export | Click **Excel workbook** in the app and choose where to save. |

---

## What is included

| Area | Features |
| --- | --- |
| **Planner** | Advisor and Athlete views, entity comparison (sole prop, LLC, S corp, C corp) |
| **Choosing a School / Already Committed** | School and NIL-law planning tools |
| **Excel export** | Branded multi-tab workbook saved with a Save As dialog |
| **Case presets** | Starr, Rob, Alex (plus a custom athlete) |
| **Tax model** | Federal and state estimates, entity choice, planning tips |
| **Primer + AI Disclosure** | Required coursework materials |

More technical detail: see **`SOFTWARE.md`**.

---

## For developers (optional)

```bash
npm install
npm run desktop        # builds the app and opens it in the NIL window
npm run desktop:pack   # builds the .exe, installer, and portable program
```

The website version (`npm run dev`, Vercel on `master`) is kept separate and is not used for the desktop program.

---

## Important disclaimer

Educational model for coursework only. **Not tax, legal, or accounting advice.** Confirm with a CPA/EA before filing or forming an entity.
