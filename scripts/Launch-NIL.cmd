@echo off
setlocal
title NIL - Make My Taxes NIL

rem Always launch from this script's folder so relative paths stay valid.
cd /d "%~dp0"

set "EXE="
if exist "%~dp0..\dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe" (
  set "EXE=%~dp0..\dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe"
  set "WORKDIR=%~dp0..\dist-desktop\win-unpacked"
)
if not defined EXE if exist "%~dp0dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe" (
  set "EXE=%~dp0dist-desktop\win-unpacked\NIL Make My Taxes NIL.exe"
  set "WORKDIR=%~dp0dist-desktop\win-unpacked"
)
if not defined EXE if exist "%~dp0NIL Make My Taxes NIL.exe" (
  set "EXE=%~dp0NIL Make My Taxes NIL.exe"
  set "WORKDIR=%~dp0"
)

if not defined EXE (
  echo NIL desktop app not found.
  echo Build it with:  npm run desktop:pack
  echo Or keep this launcher next to the .exe / win-unpacked folder.
  pause
  exit /b 1
)

cd /d "%WORKDIR%"
start "" "%EXE%"
exit /b 0
