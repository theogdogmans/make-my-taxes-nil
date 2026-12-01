# Creates a Windows Desktop shortcut that opens NIL - Make My Taxes NIL directly.
# The shortcut points straight at the built program (no browser, no launcher script).

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Desktop = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $Desktop "NIL Make My Taxes NIL.lnk"

$ExeCandidates = @(
  (Join-Path $Root "dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe"),
  (Join-Path $Root "dist-desktop\NIL-Portable-0.1.0.exe")
)

$Exe = $ExeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $Exe) {
  Write-Host "Could not find a built NIL program under dist-desktop\." -ForegroundColor Red
  Write-Host "Build it first by running:  npm run desktop:pack" -ForegroundColor Yellow
  exit 1
}

$Wsh = New-Object -ComObject WScript.Shell
$Shortcut = $Wsh.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $Exe
$Shortcut.WorkingDirectory = Split-Path -Parent $Exe
$Shortcut.Description = "NIL - Make My Taxes NIL (desktop software)"
$Shortcut.IconLocation = "$Exe,0"
$Shortcut.Save()

Write-Host ""
Write-Host "Desktop shortcut created:" -ForegroundColor Green
Write-Host "  $ShortcutPath"
Write-Host "Program:" -ForegroundColor Green
Write-Host "  $Exe"
Write-Host ""
Write-Host "Double-click 'NIL Make My Taxes NIL' on your Desktop to launch." -ForegroundColor Cyan
