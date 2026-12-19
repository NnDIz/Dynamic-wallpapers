// Встраивание окна в слой обоев (за значками рабочего стола)
const koffi = require('koffi');
const user32 = koffi.load('user32.dll'), shell32 = koffi.load('shell32.dll');
const f = s => user32.func(s);
const FindWindow = f('intptr_t FindWindowW(str16 cls, str16 title)');
const FindWindowEx = f('intptr_t FindWindowExW(intptr_t parent, intptr_t after, str16 cls, str16 title)');
const Send = f('intptr_t SendMessageTimeoutW(intptr_t h, uint32 msg, intptr_t w, intptr_t l, uint32 flags, uint32 timeout, void *result)');
const SetParent = f('intptr_t SetParent(intptr_t child, intptr_t parent)');
const SetWindowPos = f('bool SetWindowPos(intptr_t h, intptr_t after, int x, int y, int cx, int cy, uint32 flags)');
const GetLong = f('intptr_t GetWindowLongPtrW(intptr_t h, int i)');
const SetLong = f('intptr_t SetWindowLongPtrW(intptr_t h, int i, intptr_t v)');
const SetLayered = f('bool SetLayeredWindowAttributes(intptr_t h, uint32 key, uint8 alpha, uint32 flags)');
const Metric = f('int GetSystemMetrics(int i)');
const Foreground = f('intptr_t GetForegroundWindow()');
const IsZoomed = f('bool IsZoomed(intptr_t h)');
const Monitor = f('intptr_t MonitorFromWindow(intptr_t h, uint32 flags)');
const NotifyState = shell32.func('int SHQueryUserNotificationState(_Out_ int *state)');

const handle = win => Number(win.getNativeWindowHandle().readBigUInt64LE(0));

let layerHandle = 0;
function findLayer() {
  const progman = FindWindow('Progman', null);
  Send(progman, 0x052C, 0xD, 1, 0, 1000, null); // просим Explorer создать WorkerW
  // Windows 11 24H2+: значки и обои лежат внутри Progman
  const icons = FindWindowEx(progman, 0, 'SHELLDLL_DefView', null);
  if (icons && FindWindowEx(progman, 0, 'WorkerW', null)) return { parent: progman, after: icons };
  let top = 0;
  while ((top = FindWindowEx(0, top, 'WorkerW', null))) {
    if (FindWindowEx(top, 0, 'SHELLDLL_DefView', null))
      return { parent: FindWindowEx(0, top, 'WorkerW', null), after: 0 };
  }
  return {};
}

exports.attach = (win, r) => {
  const { parent, after } = findLayer();
  if (!parent) throw new Error('Слой обоев не найден');
  const h = handle(win);
  if (after) { // в 24H2 дочернее окно должно быть layered, иначе его не видно
    SetLong(h, -20, Number(GetLong(h, -20)) | 0x80000);
    SetLayered(h, 0, 255, 2);
  }
  SetParent(h, parent); layerHandle = parent;
  // под значками; координаты отсчитываются от угла виртуального экрана
  SetWindowPos(h, after, r.x - Metric(76), r.y - Metric(77), r.width, r.height, after ? 0x0010 : 0x0014);
};

exports.desktopHidden = win => {
  const state = [0];
  NotifyState(state);
  if (state[0] >= 2 && state[0] <= 4) return true; // полноэкранная игра / презентация
  const fg = Foreground();
  return !!fg && IsZoomed(fg) && Monitor(fg, 2) === Monitor(handle(win), 2);
};

// --- ввод и устойчивость ---
const GetAsyncKeyState = f('int16 GetAsyncKeyState(int k)');
const POINT = koffi.struct('POINT', { x: 'int32', y: 'int32' });
const WindowFromPoint = f('intptr_t WindowFromPoint(POINT p)');
const GetClassName = f('int GetClassNameW(intptr_t h, void *buf, int n)');
const IsWindow = f('bool IsWindow(intptr_t h)');
const DESKTOP = ['SysListView32', 'SHELLDLL_DefView', 'WorkerW', 'Progman'];
// Окно обоев не получает мышь, поэтому читаем её глобально; клик считается,
// только если курсор над рабочим столом (а не над другим окном)
exports.mouse = pt => {
  const down = (GetAsyncKeyState(1) & 0x8000) !== 0;
  const buf = Buffer.alloc(128);
  GetClassName(WindowFromPoint(pt), buf, 64);
  return { down, over: DESKTOP.includes(buf.toString('utf16le').split('\0')[0]) };
};
exports.layerAlive = () => !layerHandle || IsWindow(layerHandle);
exports.detach = () => (layerHandle = 0);
