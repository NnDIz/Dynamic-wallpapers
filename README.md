# Live Wallpapers

A modular Windows desktop application for interactive live wallpapers. The first included wallpaper is Mystic Eye.

## Current status

- Electron desktop app with a Windows wallpaper host.
- Modular wallpaper catalog: each wallpaper lives in its own folder.
- Wallpaper settings are described by each module's manifest.
- System tray controls, Windows startup option, pause controls and persistent settings.
- Windows NSIS installer.

## Build and update on Windows

Requirements:
- Windows 10 or Windows 11 (64-bit).
- Node.js 22 LTS or newer, including npm.
- Internet connection for dependency installation.

1. Clone or download this repository.
2. Run `BUILD.bat`.
3. Confirm the clean build and update.

The script removes only the previous build output in `dist\`, installs the exact locked dependencies, runs tests, builds a fresh installer, and launches it.

If Mystic Eye is already installed, the NSIS installer upgrades it using the existing stable application ID and product identity. It replaces the installed program files while preserving the user's application data and wallpaper settings. The previous installation is not removed until the new installer has been built successfully.

For upgrade compatibility with existing Mystic Eye installations, the internal NSIS product identity and `appId` are intentionally retained until an in-place migration has been tested on Windows. Do not change those identifiers independently. The updater accepts both legacy Mystic Eye release assets and the new Live Wallpapers asset name.\n\nThe generated installer is:

`dist/Live-Wallpapers-Setup-<version>.exe`

## In-app updates

Packaged builds periodically check the latest public GitHub Release. When a newer version is published, the control panel shows an update notice, downloads the matching Windows installer with progress, and offers **Install and restart**. The installer upgrades the existing app; the stable application identity keeps user settings and wallpaper state in place.

To publish an update:

1. Increase `version` in `package.json` and synchronize the root version in `package-lock.json`.
2. Commit and merge the change to `main`.
3. Create and push a matching version tag, for example `v1.0.3`.
4. GitHub Actions builds the Windows installer and attaches `Live-Wallpapers-Setup-1.0.3.exe` to the GitHub Release.

The updater reads only the latest public release and requires the installer asset name to match the release tag. Do not publish a release without the matching `.exe` asset.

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
