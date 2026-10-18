@echo off
chcp 65001 >nul
title Cartolina - Kapitelseiten
cd /d "%~dp0"

echo.
echo   ==============================================
echo     Cartolina - Kapitelseiten fuer das Fotobuch
echo   ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js wurde nicht gefunden.
  echo   Bitte installieren: https://nodejs.org/de  ^(Version "LTS" waehlen^)
  echo   Danach dieses Fenster schliessen und Start.bat erneut doppelklicken.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\vite" (
  echo   Erster Start: Programmteile werden einmalig installiert ...
  echo   ^(dauert ca. 1 Minute, braucht nur dieses eine Mal Internet^)
  echo.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo   Installation fehlgeschlagen. Bitte Internetverbindung pruefen und erneut starten.
    pause
    exit /b 1
  )
)

echo   Die App startet gleich im Browser: http://127.0.0.1:5173
echo   Zum Beenden dieses Fenster schliessen.
echo.
call npm run dev
pause
