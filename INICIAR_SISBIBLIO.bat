@echo off
setlocal
cd /d "%~dp0"
set "SISBIBLIO_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%SISBIBLIO_NODE%" (
  "%SISBIBLIO_NODE%" scripts\start-local.mjs
) else (
  node scripts\start-local.mjs
)
pause
