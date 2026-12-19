@echo off
setlocal
title Mystic Eye - Build

cd /d "%~dp0"

echo ========================================
echo          MYSTIC EYE BUILD
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or is not in PATH.
  echo Install Node.js 22 LTS or newer, then run this file again.
  goto :fail
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js with npm included.
  goto :fail
)

echo [1/3] Checking Node.js and npm...
node --version
npm --version
echo.

if not exist "node_modules" (
  echo [2/3] Installing project dependencies...
  call npm ci
  if errorlevel 1 goto :fail
) else (
  echo [2/3] Dependencies already installed. Skipping npm ci.
)

echo.
echo [3/3] Building Windows installer...
call npm run build
if errorlevel 1 goto :fail

echo.
echo ========================================
echo BUILD COMPLETED SUCCESSFULLY
echo Installer location:
echo %~dp0dist
echo ========================================
explorer "%~dp0dist"
pause
exit /b 0

:fail
echo.
echo ========================================
echo BUILD FAILED. Read the error above.
echo ========================================
pause
exit /b 1
