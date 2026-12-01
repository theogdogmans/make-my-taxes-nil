# Creates a Windows Desktop shortcut for NIL - Make My Taxes NIL.
# Safe to run on a new computer after you copy the app folder (or build it).

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$Desktop = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $Desktop "NIL Make My Taxes NIL.lnk"

$Candidates = @(
  (Join-Path $Root "dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe"),
  (Join-Path $Root "dist-desktop\NIL-Portable-0.1.0.exe"),
  (Join-Path $Root "dist-desktop\NIL-Make-My-Taxes-NIL-0.1.0-win.exe"),
  (Join-Path $Root "dist-desktop\NIL-Setup-0.1.0.exe")
)

$Target = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
$Args = ""
$WorkDir = $Root

if (-not $Target) {
  # Fallback: launch via npm desktop script if Node is installed
  $npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $npmCmd) {
    Write-Host "Could not find a built NIL .exe under dist-desktop\." -ForegroundColor Red
    Write-Host "On this machine run:  npm run desktop:pack" -ForegroundColor Yellow
    Write-Host "Or copy the win-unpacked folder from a built machine, then run this script again." -ForegroundColor Yellow
    exit 1
  }
  $Target = $npmCmd.Source
  $Args = "run desktop"
  $WorkDir = $Root
  Write-Host "No packaged .exe found - shortcut will run 'npm run desktop' from the project folder." -ForegroundColor Yellow
}

$Wsh = New-Object -ComObject WScript.Shell
$Shortcut = $Wsh.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $Target
$Shortcut.Arguments = $Args
$Shortcut.WorkingDirectory = if ($Target -like "*.exe" -and $Target -like "*win-unpacked*") {
  Split-Path -Parent $Target
} else {
  $WorkDir
}
$Shortcut.WindowStyle = 1
$Shortcut.Description = "NIL - Make My Taxes NIL (desktop software)"
$Shortcut.IconLocation = if ($Target -like "*.exe") { "$Target,0" } else { "shell32.dll,24" }
$Shortcut.Save()

Write-Host ""
Write-Host "Desktop shortcut created:" -ForegroundColor Green
Write-Host "  $ShortcutPath"
Write-Host "Opens:" -ForegroundColor Green
Write-Host "  $Target $Args"
Write-Host ""
Write-Host "Double-click 'NIL Make My Taxes NIL' on your Desktop to launch." -ForegroundColor Cyan
