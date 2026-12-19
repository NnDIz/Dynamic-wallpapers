// Reliable module host: guarded lifecycle, stale-load protection and bounded frame loop.
const canvas = document.getElementById('c');
let mod = null, id = null, paused = false, fps = 60, last = 0, raf = 0;
let press = null, wasDown = false, tags = [], generation = 0, failed = false;

window.registerWallpaper = factory => { window.__factory = factory; };

function unload() {
  generation++;
  cancelAnimationFrame(raf);
  raf = 0;
  const current = mod;
  mod = null;
  if (current) {
    try { current.stop?.(); } catch {}
    try { current.dispose?.(); } catch {}
  }
  for (const tag of tags) tag.remove();
  tags = [];
  window.__factory = null;
  press = null;
  wasDown = false;
}

function fail(error, token = generation) {
  if (token !== generation || failed) return;
  failed = true;
  const message = String(error?.stack || error || 'Unknown wallpaper error');
  const failedId = id;
  unload();
  host.error(failedId, message);
}

function call(method, ...args) {
  if (!mod || typeof mod[method] !== 'function') return true;
  try {
    mod[method](...args);
    return true;
  } catch (error) {
    fail(error);
    return false;
  }
}

function resize() {
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  const scale = Math.min(ratio, 1440 / Math.max(1, window.innerHeight));
  canvas.width = Math.max(1, Math.round(window.innerWidth * scale));
  canvas.height = Math.max(1, Math.round(window.innerHeight * scale));
}
window.addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  fail(new Error('WebGL context lost'));
});

host.on('load', async payload => {
  unload();
  const token = generation;
  failed = false;
  id = payload.manifest.id;
  resize();

  try {
    for (const script of payload.manifest.scripts) {
      if (token !== generation) return;
      await new Promise((resolve, reject) => {
        const element = document.createElement('script');
        element.src = new URL(script, payload.base).href;
        element.onload = resolve;
        element.onerror = () => reject(new Error('Не удалось загрузить модульный скрипт: ' + script));
        tags.push(element);
        document.head.append(element);
      });
    }
    if (token !== generation) return;
    if (typeof window.__factory !== 'function') {
      throw new Error('Модуль не зарегистрировал фабрику registerWallpaper().');
    }
    mod = window.__factory();
    if (!mod || typeof mod.initialize !== 'function') {
      throw new Error('Модуль должен предоставлять initialize().');
    }
    mod.initialize({ canvas });
    if (token !== generation || failed) return;
    mod.applySettings?.(payload.settings || {});
    if (token !== generation || failed) return;
    mod.start?.();
    if (token !== generation || failed) return;

    paused = Boolean(payload.state?.paused);
    fps = Math.max(10, Math.min(60, Number(payload.state?.fps) || 60));
    last = 0;
    raf = requestAnimationFrame(loop);
  } catch (error) {
    fail(error, token);
  }
});

host.on('settings', settings => call('applySettings', settings || {}));
host.on('state', state => {
  const nextPaused = Boolean(state?.paused);
  if (mod && nextPaused !== paused) {
    if (!call(nextPaused ? 'onPause' : 'onResume')) return;
  }
  paused = nextPaused;
  fps = Math.max(10, Math.min(60, Number(state?.fps) || 60));
});

host.on('input', input => {
  if (!mod) return;
  if (!call('onMouseMove', input.x, input.y)) return;

  if (input.down && !wasDown && input.over) {
    let zone = null;
    if (typeof mod.hitTest === 'function') {
      try { zone = mod.hitTest(input.x, input.y); }
      catch (error) { fail(error); return; }
    }
    press = { startedAt: performance.now(), zone };
    if (!call('onMouseDown', input.x, input.y, zone)) return;
  } else if (!input.down && wasDown && press) {
    const previousPress = press;
    press = null;
    if (!call('onMouseUp', input.x, input.y, previousPress.zone)) return;
    if (performance.now() - previousPress.startedAt < 350) {
      if (!call('onMouseClick', input.x, input.y, previousPress.zone)) return;
    }
  }
  wasDown = Boolean(input.down);
});

function loop(now) {
  if (!mod) return;
  raf = requestAnimationFrame(loop);
  if (paused) { last = now; return; }
  if (now - last < 1000 / fps) return;
  const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / fps;
  last = now;
  if (!call('update', dt)) return;
  call('render');
}
