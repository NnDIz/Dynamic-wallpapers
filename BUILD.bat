@echo off
setlocal EnableExtensions
if /I "%CI%"=="true" (
  set "BUILD_NO_PROMPT=1"
  set "BUILD_SKIP_DEPS=1"
  set "BUILD_SKIP_TESTS=1"
  set "BUILD_SKIP_INSTALL=1"
)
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
echo    2. Install exact dependencies from package-lock.json
echo    3. Run the project tests
echo    4. Build a fresh Windows installer
echo    5. Launch the installer to update the installed app
echo.
echo  The old installation is kept until the new installer is ready.
echo  User data and wallpaper settings are preserved during upgrade.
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

if /I "%BUILD_NO_PROMPT%"=="1" goto :confirmed
choice /C YN /N /M "Start clean build and update? [Y/N]: "
if errorlevel 2 (
  echo.
  echo Cancelled. Nothing was changed.
  exit /b 0
)

:confirmed
echo.
echo [1/5] Removing previous build output...
if exist "dist" (
  rmdir /s /q "dist"
  if exist "dist" (
    echo [ERROR] Could not remove dist. Close programs using files in that folder.
    goto :fail
  )
)

echo.
if /I "%BUILD_SKIP_DEPS%"=="1" (
  echo [2/5] Dependencies were installed by CI. Skipping npm ci.
) else (
  echo [2/5] Installing locked dependencies...
  call npm ci
  if errorlevel 1 goto :fail
)

echo.
if /I "%BUILD_SKIP_TESTS%"=="1" (
  echo [3/5] Tests were run by CI. Skipping duplicate test run.
) else (
  echo [3/5] Running tests...
  call npm test
  if errorlevel 1 goto :fail
)

echo.
echo [4/5] Building the Windows installer...
call npm run build
if errorlevel 1 goto :fail

set "INSTALLER=%CD%\dist\Live-Wallpapers-Setup-%APP_VERSION%.exe"
if not exist "%INSTALLER%" (
  echo [ERROR] Installer was not created:
  echo %INSTALLER%
  goto :fail
)

if /I "%BUILD_SKIP_INSTALL%"=="1" goto :success

echo.
echo [5/5] Starting the new installer...
echo The NSIS installer will replace the previous Live Wallpapers version.
echo Existing app data and wallpaper settings will be preserved.
echo.
start /wait "" "%INSTALLER%"
if errorlevel 1 (
  echo [ERROR] Installer returned an error.
  goto :fail
)

:success
echo.
echo  ==========================================================
echo   SUCCESS - Live Wallpapers %APP_VERSION% is ready.
echo   Installer: %INSTALLER%
echo  ==========================================================
echo.
if /I "%BUILD_SKIP_INSTALL%"=="1" exit /b 0
pause
exit /b 0

:fail
echo.
echo  ==========================================================
echo   BUILD / UPDATE FAILED
echo   The old installed app is not uninstalled before the new
echo   installer has been built successfully.
echo  ==========================================================
echo.
if /I "%BUILD_SKIP_INSTALL%"=="1" exit /b 1
pause
exit /b 1
