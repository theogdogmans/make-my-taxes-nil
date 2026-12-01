# NIL Desktop Software

**NIL - Make My Taxes NIL** is packaged as a native Windows desktop program. It is not a website: it has no web server, no port, and no browser tab.

## How it works

| Piece | Role |
| --- | --- |
| `next build` with `NIL_DESKTOP=1` (`npm run desktop:build`) | Compiles the same UI into static files in `out/` (`output: "export"`). |
| `electron/main.cjs` | Opens a native application window and loads the files through an internal `app://nil/` address. Nothing is served over the network. |
| `electron-builder` | Packages the program as `dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe`, an NSIS installer, and a portable `.exe`. |
| `scripts\Create-Desktop-Shortcut.ps1` | Creates a Desktop shortcut that targets the program's `.exe` directly. |

Default Electron menu bar is hidden. Links cannot open a browser. Excel exports use the normal Windows Save As dialog.

## Build

```bash
npm install
npm run desktop:pack
```

Outputs in `dist-desktop\`:

- `win-unpacked\NIL Make My Taxes NIL.exe` (run directly, or used by the shortcut)
- `NIL-Setup-0.1.0.exe` (installer)
- `NIL-Portable-0.1.0.exe` (portable)

Requires Node.js 20.9+ and Windows x64.

## Desktop shortcut

1. Double-click `Create Desktop Shortcut.bat` in the project root (or run `scripts\Create-Desktop-Shortcut.ps1`).
2. Double-click **NIL Make My Taxes NIL** on the Desktop.

## Development

```bash
npm run desktop        # build static UI, then open it in the NIL window
npm run dev            # website-style development server (for coding only)
```

## Tax-law updates (professor concern)

Tax parameters live in versioned code modules (`src/lib/tax/...`, tax-year data such as `src/lib/tax/data/state-tax-2026.ts`). A new tax year is a data update followed by `npm run desktop:pack`, which produces a new program. Users do not depend on a hosted site.

## Branch policy

- **`master`**: shared line that Vercel deploys. Not changed by desktop packaging work.
- **`desktop-shortcut`**: desktop program, build scripts, and shortcut tools.
- **`josh`**, **`Luke`**: personal working branches.

## Notes

- The desktop program uses the same screens as the original UI (Planner, Choosing a School, Already Committed, Primer, AI Disclosure, Excel export).
- The app icon is the default Electron icon for now.
- Without code signing, Windows SmartScreen may warn on first launch ("More info" then "Run anyway").
