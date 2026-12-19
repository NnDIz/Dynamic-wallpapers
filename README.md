# Live Wallpaper Engine

A modular Windows desktop application for interactive live wallpapers.

## Current status

- Electron desktop app with a Windows wallpaper host.
- Modular wallpaper catalog: each wallpaper lives in its own folder.
- Mystic Eye is the first included wallpaper module.
- Wallpaper settings are described by each module's manifest.
- System tray controls, Windows startup option, pause controls and persistent settings.
- Windows NSIS installer.

## Build and update on Windows

Requirements:
- Windows 10 or Windows 11 (64-bit).
- Node.js 22 LTS or newer, including npm.
- Internet connection for the first dependency installation.

1. Clone or download this repository.
2. Run `BUILD.bat`.
3. Confirm the clean build and update.

The script removes only the previous build output in `dist\`, installs the exact locked dependencies, runs tests, builds the installer, and launches it.

If an older version is installed, the NSIS installer performs the upgrade using the same stable application ID. It replaces the installed program files and keeps the user's application data and wallpaper settings. The script does not erase the user's settings directory.

The generated installer is written to:

`dist/Live-Wallpaper-Engine-Setup-<version>.exe`

Manual commands:

```powershell
npm ci
npm test
npm run build
```

## Add a wallpaper module

1. Copy `wallpapers/_template` to `wallpapers/<module-id>`.
2. Edit `manifest.json` and `module.js`.
3. Follow the [Wallpaper API](docs/API.md).

Folders beginning with an underscore are templates and are ignored by the catalog.

## CI

GitHub Actions runs on Windows and checks:
- locked dependency installation;
- production dependency advisories;
- catalog tests;
- Koffi loading inside Electron;
- Windows NSIS installer build.

The installer is uploaded as a workflow artifact.

## Project structure

- `main.js` — Electron main process and app lifecycle.
- `src/` — wallpaper host, catalog and Win32 integration.
- `ui/` — desktop control panel.
- `wallpapers/` — independently loadable wallpaper modules.
- `tests/` — automated checks.
- `docs/API.md` — wallpaper module API.
