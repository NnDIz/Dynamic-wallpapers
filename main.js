const { app, BrowserWindow, screen, Tray, Menu, nativeImage, powerMonitor, ipcMain } = require('electron');
const fs = require('fs'), path = require('path');
const win32 = require('./src/windows'), { scan } = require('./src/catalog');
const updater = require('./src/updater');

const debug = process.argv.includes('--window'), quiet = process.argv.includes('--hidden');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
if (!app.requestSingleInstanceLock()) app.quit();

const defaults = { active: null, previous: null, paused: false, fps: 60, startMinimized: true,
  pauseFullscreen: true, pauseLocked: true, modules: {} };
let st, catalog = [], ui, wp, tray, locked = false, covered = false, quitting = false, lastWpRestart = 0;
const disabled = {};
let updateInfo = null, updateFile = null, updateBusy = false, lastUpdateStatus = null;
const updateStatus = data => { lastUpdateStatus = data; if (ui && !ui.isDestroyed()) ui.webContents.send('update-status', data); };
async function checkForUpdates() {
  if (!app.isPackaged) {
    const message = 'Проверка обновлений доступна в установленной версии приложения.';
    updateStatus({ state: 'error', message });
    return { error: message };
  }
  updateStatus({ state: 'checking' });
  try {
    updateInfo = await updater.check(app.getVersion());
    if (!updateInfo.available || (updateFile && !updateFile.endsWith(`Live-Wallpapers-Setup-${updateInfo.version}.exe`))) updateFile = null;
    const result = { ...updateInfo, downloadUrl: undefined };
    updateStatus({ state: updateInfo.available ? 'available' : 'current', ...result });
    return result;
  } catch (error) {
    log('update check: ' + error.message);
    updateStatus({ state: 'error', message: error.message });
    return { error: error.message };
  }
}
const dataFile = n => path.join(app.getPath('userData'), n);
const log = m => { try { fs.appendFileSync(dataFile('log.txt'), `${new Date().toISOString()} ${m}\n`); } catch {} };

function load() {
  try { st = { ...defaults, ...JSON.parse(fs.readFileSync(dataFile('state.json'), 'utf8')) }; }
  catch (e) { // повреждённый файл: сохраняем копию и начинаем с настроек по умолчанию
    if (fs.existsSync(dataFile('state.json'))) fs.renameSync(dataFile('state.json'), dataFile('state.bad.json'));
    st = { ...defaults };
  }
}
const save = () => fs.writeFileSync(dataFile('state.json'), JSON.stringify(st, null, 2));
const find = id => catalog.find(m => m.id === id);
const usable = m => m && !m.errors.length && !disabled[m.id];
const settingsFor = m => ({ ...Object.fromEntries(m.settings.map(s => [s.key, s.default])), ...st.modules[m.id] });
const loginArgs = () => [...(app.isPackaged ? [] : [`"${app.getAppPath()}"`]), '--hidden'];
const autostart = () => app.getLoginItemSettings({ args: loginArgs() }).openAtLogin;
const effPaused = () => st.paused || (st.pauseLocked && locked) || (st.pauseFullscreen && covered);

function snapshot() {
  return {
    catalog: catalog.map(({ dir, scripts, ...m }) => ({ ...m, disabled: disabled[m.id] })),
    values: Object.fromEntries(catalog.map(m => [m.id, settingsFor(m)])),
    st: { ...st, autostart: autostart() }
  };
}
function push() { if (ui && !ui.isDestroyed()) ui.webContents.send('ui', snapshot()); updateTray(); }
const toWp = (c, d) => wp && !wp.isDestroyed() && wp.webContents.send(c, d);

function stopWp() { if (wp && !wp.isDestroyed()) wp.destroy(); wp = null; win32.detach(); }
function startWp() {
  stopWp();
  const m = find(st.active);
  if (!usable(m)) return;
  const d = screen.getPrimaryDisplay();
  wp = new BrowserWindow({ ...d.bounds, frame: debug, show: false, skipTaskbar: !debug, focusable: debug,
    resizable: debug, backgroundColor: '#000000',
    webPreferences: { preload: path.join(__dirname, 'src/preload.js'), backgroundThrottling: false } });
  const wallpaperWindow = wp;
  wp.on('closed', () => { if (wp === wallpaperWindow) wp = null; });
  wp.webContents.on('did-fail-load', (_event, code, description) => {
    log(`wallpaper load failed (${code}): ${description}`);
    if (wp === wallpaperWindow && !wp.isDestroyed()) wp.destroy();
  });
  wp.loadFile('src/host.html');
  wallpaperWindow.once('ready-to-show', () => {
    if (wp !== wallpaperWindow || wallpaperWindow.isDestroyed()) return;
    wallpaperWindow.showInactive();
    if (debug) return;
    wallpaperWindow.setIgnoreMouseEvents(true);
    try { win32.attach(wallpaperWindow, screen.dipToScreenRect(null, d.bounds)); }
    catch (e) { log('attach: ' + e); stopWp(); }
  });
  wp.webContents.on('did-finish-load', () => toWp('load', {
    manifest: { id: m.id, scripts: m.scripts }, base: require('url').pathToFileURL(m.dir).href + '/',
    settings: settingsFor(m), state: { paused: effPaused(), fps: st.fps } }));
}

const actions = {
  apply(id) {
    if (!usable(find(id))) return;
    if (st.active !== id) st.previous = st.active;
    Object.assign(st, { active: id, paused: false }); save(); startWp();
  },
  stop() { st.active = null; save(); stopWp(); },
  prev() { if (usable(find(st.previous))) actions.apply(st.previous); },
  next() {
    const ok = catalog.filter(usable); if (!ok.length) return;
    actions.apply(ok[(ok.findIndex(m => m.id === st.active) + 1) % ok.length].id);
  },
  pause() { st.paused = !st.paused; save(); },
  set({ id, key, value }) {
    st.modules[id] = { ...st.modules[id], [key]: value }; save();
    if (id === st.active) toWp('settings', settingsFor(find(id)));
    return 'quiet';
  },
  sys({ key, value }) {
    if (key === 'autostart') app.setLoginItemSettings({ openAtLogin: value, args: loginArgs() });
    else { st[key] = value; save(); }
  },
  rescan() { catalog = scan(path.join(__dirname, 'wallpapers')); }
};
ipcMain.handle('get', snapshot);
ipcMain.handle('get-version', () => app.getVersion());
ipcMain.handle('update-check', checkForUpdates);
ipcMain.handle('update-download', async () => {
  if (!updateInfo || !updateInfo.available || updateBusy) return { error: 'Обновление сейчас недоступно.' };
  updateBusy = true; updateStatus({ state: 'downloading', progress: 0, version: updateInfo.version });
  try {
    updateFile = await updater.download(updateInfo, progress => updateStatus({ state: 'downloading', progress, version: updateInfo.version }));
    updateStatus({ state: 'downloaded', version: updateInfo.version });
    return { success: true };
  } catch (error) {
    log('update download: ' + error.message);
    updateStatus({ state: 'error', message: error.message });
    return { error: error.message };
  } finally { updateBusy = false; }
});
ipcMain.handle('update-install', async () => {
  if (!updateFile) return { error: 'Сначала скачайте обновление.' };
  try { await updater.install(updateFile, () => app.quit()); return { success: true }; }
  catch (error) { log('update install: ' + error.message); updateStatus({ state: 'error', message: error.message }); return { error: error.message }; }
});
ipcMain.handle('act', (_, name, arg) => {
  if (actions[name]?.(arg) !== 'quiet') { toWp('state', { paused: effPaused(), fps: st.fps }); push(); }
});
ipcMain.on('module-error', (_, id, msg) => { // неисправный модуль отключаем, приложение живёт дальше
  disabled[id] = msg.split('\n')[0]; log(`модуль ${id}: ${msg}`); stopWp(); push();
});

function openUI() {
  if (ui && !ui.isDestroyed()) { ui.show(); ui.focus(); return; }
  ui = new BrowserWindow({ width: 1060, height: 700, minWidth: 820, minHeight: 560, backgroundColor: '#141416',
    autoHideMenuBar: true, title: 'Live Wallpaper Engine',
    webPreferences: { preload: path.join(__dirname, 'src/preload.js') } });
  ui.loadFile('ui/index.html');
  ui.webContents.on('did-finish-load', () => { if (lastUpdateStatus) updateStatus(lastUpdateStatus); });
  ui.on('close', e => { if (!quitting) { e.preventDefault(); ui.hide(); } }); // сворачиваем в трей
}
function updateTray() {
  if (!tray) return;
  const run = a => () => { actions[a](); toWp('state', { paused: effPaused(), fps: st.fps }); push(); };
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Открыть приложение', click: openUI }, { type: 'separator' },
    { label: 'Следующие обои', click: run('next') }, { label: 'Предыдущие обои', click: run('prev') },
    { label: st.paused ? 'Возобновить' : 'Приостановить', click: run('pause') }, { type: 'separator' },
    { label: 'Выход', click: () => app.quit() }]));
}
function createTray() {
  const px = Buffer.alloc(16 * 16 * 4);
  for (let i = 0; i < 256; i++) {
    const r = Math.hypot((i % 16) - 7.5, Math.floor(i / 16) - 7.5);
    if (r < 7) px.set(r < 3 ? [20, 5, 10, 255] : [200, 180, 80, 255], i * 4);
  }
  tray = new Tray(nativeImage.createFromBitmap(px, { width: 16, height: 16 }));
  tray.setToolTip('Live Wallpaper Engine'); tray.on('double-click', openUI); updateTray();
}

app.whenReady().then(() => {
  load(); actions.rescan(); createTray();
  if (app.isPackaged) {
    setTimeout(checkForUpdates, 2500);
    setInterval(checkForUpdates, 6 * 60 * 60 * 1000);
  }
  if (!(quiet && st.startMinimized)) openUI();
  startWp();
  setInterval(() => {
    if (!wp || wp.isDestroyed()) return;
    const p = screen.getCursorScreenPoint(), b = wp.getBounds(), m = debug ? { down: false, over: true } : win32.mouse(screen.dipToScreenPoint(p));
    toWp('input', { x: (p.x - b.x - b.width / 2) / b.height, y: -(p.y - b.y - b.height / 2) / b.height, ...m });
  }, 33);
  setInterval(() => {
    if (!debug && wp && !wp.isDestroyed()) covered = win32.desktopHidden(wp);
    toWp('state', { paused: effPaused(), fps: st.fps });
    const wallpaperMissing = !wp || wp.isDestroyed();
    const desktopLayerMissing = !debug && wp && !wp.isDestroyed() && !win32.layerAlive();
    if (!debug && st.active && (wallpaperMissing || desktopLayerMissing) && Date.now() - lastWpRestart > 3000) {
      lastWpRestart = Date.now();
      log(wallpaperMissing ? 'wallpaper window missing; restarting' : 'desktop layer missing; restarting');
      startWp();
    }
  }, 1000);
  powerMonitor.on('lock-screen', () => (locked = true));
  powerMonitor.on('unlock-screen', () => (locked = false));
  screen.on('display-metrics-changed', startWp);
});
app.on('second-instance', openUI);
app.on('before-quit', () => { quitting = true; stopWp(); }); // обои Windows при этом не менялись
app.on('window-all-closed', () => {});
