@echo off
setlocal EnableExtensions
cd /d "%~dp0" || goto :fail

title Live Wallpaper Engine - Build and Update
color 0B

echo.
echo  ==========================================================
echo           LIVE WALLPAPER ENGINE - BUILD ^& UPDATE
echo  ==========================================================
echo.
echo  This script will:
echo    1. Remove the previous build output in dist\
echo    2. Install the exact dependencies from package-lock.json
echo    3. Run the project tests
echo    4. Build a fresh Windows installer
echo    5. Launch the installer to update the installed app
echo.
echo  Your wallpaper settings and app data are kept during update.
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found.
  echo Install Node.js 22 LTS or newer, then run BUILD.bat again.
  goto :fail
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js with npm included.
  goto :fail
)

for /f "usebackq delims=" %%V in (`node -p "require('./package.json').version"`) do set "APP_VERSION=%%V"
if not defined APP_VERSION (
  echo [ERROR] Could not read the app version from package.json.
  goto :fail
)

echo  App version: %APP_VERSION%
echo.
choice /C YN /N /M "Start clean build and update? [Y/N]: "
if errorlevel 2 (
  echo.
  echo Cancelled. Nothing was changed.
  exit /b 0
)

echo.
echo [1/5] Removing previous build output...
if exist "dist" (
  rmdir /s /q "dist"
  if exist "dist" (
    echo [ERROR] Could not remove dist. Close programs using files in that folder.
    goto :fail
  )
)
mkdir "dist"
if errorlevel 1 goto :fail
rmdir "dist"

echo.
echo [2/5] Installing locked dependencies...
call npm ci
if errorlevel 1 goto :fail

echo.
echo [3/5] Running tests...
call npm test
if errorlevel 1 goto :fail

echo.
echo [4/5] Building the Windows installer...
call npm run build
if errorlevel 1 goto :fail

set "INSTALLER=%CD%\dist\Live-Wallpaper-Engine-Setup-%APP_VERSION%.exe"
if not exist "%INSTALLER%" (
  echo [ERROR] Installer was not created:
  echo %INSTALLER%
  goto :fail
)

echo.
echo [5/5] Starting the new installer...
echo The NSIS installer will replace the previous app version.
echo Existing app data and wallpaper settings will be preserved.
echo.
start /wait "" "%INSTALLER%"
if errorlevel 1 (
  echo [ERROR] Installer returned an error.
  goto :fail
)

echo.
echo  ==========================================================
echo   SUCCESS - Live Wallpaper Engine %APP_VERSION% is ready.
echo   Installer: %INSTALLER%
echo  ==========================================================
echo.
pause
exit /b 0

:fail
echo.
echo  ==========================================================
echo   BUILD / UPDATE FAILED
echo   Read the error above. The previous installed app was not
echo   removed before a successful new installer was produced.
echo  ==========================================================
echo.
pause
exit /b 1
