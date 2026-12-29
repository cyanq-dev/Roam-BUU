@echo off
setlocal DisableDelayedExpansion
set "GAME=%~dp0index.html"
if not exist "%GAME%" (
  echo Please extract the whole ZIP first. index.html needs to be next to this launcher.
  pause
  exit /b 2
)
set "BROWSER="
for %%P in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
) do if not defined BROWSER if exist "%%~P" set "BROWSER=%%~P"
if /i "%~1"=="--check" (
  echo Game "%GAME%"
  echo Browser "%BROWSER%"
  exit /b 0
)
if defined BROWSER (
  start "" "%BROWSER%" --new-window --start-fullscreen --use-angle=d3d11 --force-high-performance-gpu "%GAME%"
) else (
  start "" "%GAME%"
)
endlocal
