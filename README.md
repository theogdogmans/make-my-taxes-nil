# NIL - Make My Taxes NIL

**Nullify Income Levies** · Student-athlete NIL tax planning **desktop software** for Windows

NIL is a native Windows program. It opens in its own application window (like Excel), not in a web browser, and it does not run a web server.

Source code branch for the desktop program: **`desktop-app`**
Prebuilt installers: see the [latest release](https://github.com/theogdogmans/make-my-taxes-nil/releases/latest)
Repository: https://github.com/theogdogmans/make-my-taxes-nil

---

## Option 1 - Paste this into Cursor on a new computer (easiest)

1. Install the prerequisites below (Git, Node.js, Cursor).
2. Open Cursor, open a new empty folder, and open the Agent chat.
3. Paste this whole block into the chat and send it:

```text
Set up the NIL desktop app on this Windows computer and open it for me.

This computer runs PowerShell. Use the PowerShell commands below exactly as written.
Use npm.cmd (not npm) because PowerShell can block npm.ps1.

1. Clone the repo into my user folder:
   cd $env:USERPROFILE
   git clone -b desktop-app https://github.com/theogdogmans/make-my-taxes-nil.git
   (If GitHub asks me to sign in, help me sign in. The repo is private and my GitHub account must be a collaborator.)
2. cd $env:USERPROFILE\make-my-taxes-nil
3. Install dependencies, including dev tools and the Electron app runtime:
   npm.cmd install --include=dev
4. Build the Windows program (takes a few minutes):
   npm.cmd run desktop:pack
5. Create the Desktop shortcut by running the batch file in this folder:
   cmd /c "Create Desktop Shortcut.bat"
6. Confirm "NIL Make My Taxes NIL" is on my Desktop, then open it by double-clicking it.
7. Tell me when the NIL window is open. If any step fails, read the error, fix it, and continue. The troubleshooting section of README.md lists common fixes.
Do not run npm run dev, do not open a browser, and do not change the master branch.
```

---

## Option 2 - Manual setup (step by step)

### What you need first

| Program | Where to get it | Check it installed |
| --- | --- | --- |
| Windows 10 or 11 (64-bit) | - | - |
| **Git for Windows** | https://git-scm.com/download/win | `git --version` |
| **Node.js 20.9+ (LTS)** | https://nodejs.org | `node --version` and `npm --version` |
| A GitHub account that is a collaborator on the repo | Ask the repo owner | - |

Close and reopen any terminal after installing Git or Node so the commands are found.

### Step 1 - Open Command Prompt

Press the Windows key, type `cmd`, and press Enter.

Use **Command Prompt** (cmd) for the steps below. Windows PowerShell can block `npm` with a "running scripts is disabled" error on some computers.

### Step 2 - Download the code

```bat
cd %USERPROFILE%
git clone -b desktop-app https://github.com/theogdogmans/make-my-taxes-nil.git
cd make-my-taxes-nil
```

If GitHub opens a sign-in window or asks for a login, sign in with your GitHub account. The repo is private.

### Step 3 - Install the required packages

```bat
npm install --include=dev
```

This takes a few minutes. It also downloads the Electron runtime (the engine that runs the window). Wait for it to finish with no red errors.

### Step 4 - Build the Windows program

```bat
npm run desktop:pack
```

This creates:

- `dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe` (the program the shortcut opens)
- `dist-desktop\NIL-Setup-0.1.0.exe` (installer)
- `dist-desktop\NIL-Portable-0.1.0.exe` (portable, no install needed)

### Step 5 - Create the Desktop shortcut

Double-click **`Create Desktop Shortcut.bat`** in the `make-my-taxes-nil` folder. A window says "Desktop shortcut created". Press any key to close it.

A shortcut named **NIL Make My Taxes NIL** now appears on your Desktop.

### Step 6 - Open NIL

Double-click **NIL Make My Taxes NIL** on your Desktop. The NIL window opens by itself. You should see the NIL header at the top, with the minimize, maximize, and close buttons at the top right and no scrollbar.

---

## Install on a Mac (free download, no setup)

Download **[NIL-Mac-0.1.0.dmg](https://github.com/theogdogmans/nil-downloads/releases/latest/download/NIL-Mac-0.1.0.dmg)**. Works on Apple Silicon and Intel Macs (macOS 11 or newer).

1. Open the downloaded `NIL-Mac-0.1.0.dmg`.
2. Drag **NIL Make My Taxes NIL** into the **Applications** folder.
3. Open Applications, **right-click** (or Control-click) **NIL Make My Taxes NIL**, choose **Open**, then click **Open** again. Do this only the first time.

If macOS still blocks it, open **System Settings > Privacy & Security**, scroll to the message about NIL, and click **Open Anyway**. The app is not notarized by Apple yet, which is why macOS asks.

To build the Mac app yourself, run the **Build Mac app** workflow on the Actions tab (or `npm run desktop:mac` on a Mac). Windows cannot build Mac apps.

## Opening NIL later

- **Desktop shortcut:** double-click **NIL Make My Taxes NIL** on your Desktop.
- **Without the shortcut:** open `make-my-taxes-nil\dist-desktop\win-unpacked\` and double-click `NIL Make My Taxes NIL.exe`.
- **Installer:** run `dist-desktop\NIL-Setup-0.1.0.exe` to install NIL into the Start Menu like any program.

## Updating to the newest version

```bat
cd %USERPROFILE%\make-my-taxes-nil
git pull
npm install --include=dev
npm run desktop:pack
"Create Desktop Shortcut.bat"
```

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `git` or `npm` is not recognized | Install Git (Prerequisites), then close and reopen Command Prompt. |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Use Command Prompt (cmd), not PowerShell. Or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in PowerShell once. |
| `cross-env` or `next` or `electron-builder` is not recognized | Run `npm install --include=dev` again. |
| Electron error, or `electron.exe` is missing | Run `node node_modules\electron\install.js`, then `npm run desktop:pack` again. |
| `Create Desktop Shortcut.bat` says it cannot find the program | Run `npm run desktop:pack` first (Step 4). |
| Shortcut opens an older version after an update | Run `"Create Desktop Shortcut.bat"` again. |
| Build says a file is in use or cannot be deleted | Close NIL (the window and any copy from Task Manager), then run `npm run desktop:pack` again. |
| Windows SmartScreen says "Windows protected your PC" | Click **More info**, then **Run anyway**. The app is not code-signed yet. |
| `git clone` asks for a login and fails | Sign in to GitHub, or ask the repo owner to add your account as a collaborator. |
| Excel export | Click the Excel workbook button in the app and choose where to save. |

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

```bat
npm run desktop        :: builds the app and opens it in the NIL window
npm run desktop:pack   :: builds the .exe, installer, and portable program
npm run dev            :: website-style dev server (not needed for the desktop app)
```

The website version is deployed from the `master` branch and is separate from the desktop program.

---

## Important disclaimer

Educational model for coursework only. **Not tax, legal, or accounting advice.** Confirm with a CPA/EA before filing or forming an entity.
