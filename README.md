# NIL - Make My Taxes NIL

Student-athlete NIL tax planning program for **Windows**. It opens in its own window. No browser needed.

## What you need

- Windows 10 or 11
- Git: https://git-scm.com/download/win
- Node.js 20.9 or newer (LTS): https://nodejs.org

Close and reopen Command Prompt after installing Git or Node.

## Setup (one time)

1. Press the Windows key, type `cmd`, and press Enter.
2. Copy and paste these lines into Command Prompt, one at a time:

```bat
cd %USERPROFILE%
git clone -b desktop-app https://github.com/theogdogmans/make-my-taxes-nil.git
cd make-my-taxes-nil
npm install --include=dev
npm run desktop:pack
"Create Desktop Shortcut.bat"
```

`npm install` and `npm run desktop:pack` each take a few minutes. Wait for each one to finish before running the next line.

3. Double-click **NIL Make My Taxes NIL** on your Desktop.

## If Windows says "Windows protected your PC"

Click **More info**, then click **Run anyway**. The app is not code-signed yet, so Windows asks you to confirm it.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `git` or `npm` is not recognized | Install Git and Node.js, then close and reopen Command Prompt. |
| The shortcut says it cannot find the program | Run `npm run desktop:pack` first. |
| A build says a file is in use | Close NIL (the window and any copy in Task Manager), then run `npm run desktop:pack` again. |
| The shortcut opens an old version after an update | Run the update steps below. |

## Updating to the newest version

```bat
cd %USERPROFILE%\make-my-taxes-nil
git pull
npm install --include=dev
npm run desktop:pack
"Create Desktop Shortcut.bat"
```

---

Educational tool for coursework only. Not tax, legal, or accounting advice.
