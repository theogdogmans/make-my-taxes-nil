# Creates a Windows Desktop shortcut for NIL - Make My Taxes NIL.
# Points at a reliable launcher so the app opens cleanly on a new PC.

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Desktop = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $Desktop "NIL Make My Taxes NIL.lnk"
$Launcher = Join-Path $PSScriptRoot "Launch-NIL.cmd"

$ExeCandidates = @(
  (Join-Path $Root "dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe"),
  (Join-Path $Root "dist-desktop\NIL-Portable-0.1.0.exe"),
  (Join-Path $Root "dist-desktop\NIL-Make-My-Taxes-NIL-0.1.0-win.exe"),
  (Join-Path $Root "dist-desktop\NIL-Setup-0.1.0.exe")
)

$Exe = $ExeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $Exe -and -not (Test-Path $Launcher)) {
  Write-Host "Could not find a built NIL .exe under dist-desktop\." -ForegroundColor Red
  Write-Host "On this machine run:  npm run desktop:pack" -ForegroundColor Yellow
  exit 1
}

if (-not (Test-Path $Launcher)) {
  Write-Host "Missing scripts\Launch-NIL.cmd" -ForegroundColor Red
  exit 1
}

# Prefer the .cmd launcher (sets working directory correctly).
# Fallback icon from the .exe when available.
$Wsh = New-Object -ComObject WScript.Shell
$Shortcut = $Wsh.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $Launcher
$Shortcut.Arguments = ""
$Shortcut.WorkingDirectory = Split-Path -Parent $Launcher
$Shortcut.WindowStyle = 1
$Shortcut.Description = "NIL - Make My Taxes NIL (desktop software)"
if ($Exe) {
  $Shortcut.IconLocation = "$Exe,0"
} else {
  $Shortcut.IconLocation = "shell32.dll,24"
}
$Shortcut.Save()

# Also drop a copy of the launcher next to the unpacked exe for portability
if ($Exe -and ($Exe -like "*win-unpacked*")) {
  $dest = Join-Path (Split-Path -Parent $Exe) "Launch NIL.cmd"
  Copy-Item -Force $Launcher $dest
}

Write-Host ""
Write-Host "Desktop shortcut created:" -ForegroundColor Green
Write-Host "  $ShortcutPath"
if ($Exe) {
  Write-Host "App found:" -ForegroundColor Green
  Write-Host "  $Exe"
} else {
  Write-Host "No packaged .exe yet - build with npm run desktop:pack first." -ForegroundColor Yellow
}
Write-Host ""
Write-Host "Double-click 'NIL Make My Taxes NIL' on your Desktop to launch." -ForegroundColor Cyan
