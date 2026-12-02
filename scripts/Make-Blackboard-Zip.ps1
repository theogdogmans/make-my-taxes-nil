# Builds the single file to submit on Blackboard:
#   dist-desktop\NIL-Make-My-Taxes-NIL.zip
#     NIL Make My Taxes NIL.exe   (portable app, no install)
#     OPEN-ME.txt                 (three steps for the professor)
# Run after: npm run desktop:pack
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist-desktop"

$portable = Get-ChildItem -Path $dist -Filter "NIL-Portable-*.exe" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1
if (-not $portable) {
  throw "No NIL-Portable-*.exe found in $dist. Run: npm run desktop:pack"
}

$stamp = Get-Date -Format "yyyyMMddHHmmss"
$stage = Join-Path $dist "blackboard-$stamp"
New-Item -ItemType Directory -Path $stage -Force | Out-Null

Copy-Item -LiteralPath $portable.FullName -Destination (Join-Path $stage "NIL Make My Taxes NIL.exe") -Force

$openMe = @"
HOW TO OPEN NIL - MAKE MY TAXES NIL
1. Right-click NIL-Make-My-Taxes-NIL.zip, choose Extract All, and pick a folder.
2. Open that folder and double-click "NIL Make My Taxes NIL.exe". No install is needed.
3. If Windows shows "Windows protected your PC", click More info, then Run anyway.
"@
Set-Content -LiteralPath (Join-Path $stage "OPEN-ME.txt") -Value $openMe -Encoding ASCII

$zip = Join-Path $dist "NIL-Make-My-Taxes-NIL.zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $zip

Remove-Item -LiteralPath $stage -Recurse -Force
$size = [math]::Round((Get-Item -LiteralPath $zip).Length / 1MB, 1)
Write-Host "Created $zip ($size MB)"
