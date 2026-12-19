// Хост модулей: общий цикл, взаимодействие (клик/удержание), изоляция ошибок
const canvas = document.getElementById('c');
let mod = null, id = null, paused = false, fps = 60, last = 0, raf = 0, press = null, was = false, tags = [];
window.registerWallpaper = factory => (window.__factory = factory);

function fail(e) { host.error(id, String((e && e.stack) || e)); unload(); }
function guard(fn) { try { return fn(); } catch (e) { fail(e); } }
function unload() {
  cancelAnimationFrame(raf);
  const m = mod; mod = null;
  if (m) { try { m.stop?.(); m.dispose?.(); } catch {} }
  tags.forEach(t => t.remove()); tags = [];
}
function resize() {
  const s = Math.min(1, 1440 / innerHeight / devicePixelRatio) * devicePixelRatio;
  canvas.width = innerWidth * s; canvas.height = innerHeight * s;
}
addEventListener('resize', resize);

host.on('load', async ({ manifest, base, settings, state }) => {
  unload(); id = manifest.id; resize(); window.__factory = null;
  try {
    for (const s of manifest.scripts) await new Promise((ok, no) => {
      const el = document.createElement('script');
      el.src = base + s; el.onload = ok; el.onerror = () => no(new Error('не загрузился ' + s));
      document.head.append(el); tags.push(el);
    });
    mod = window.__factory();
  } catch (e) { return fail(e); }
  guard(() => mod.initialize({ canvas }));
  guard(() => mod.applySettings?.(settings));
  guard(() => mod.start?.());
  paused = state.paused; fps = state.fps; last = 0;
  raf = requestAnimationFrame(loop);
});
host.on('settings', s => mod && guard(() => mod.applySettings?.(s)));
host.on('state', s => {
  if (mod && s.paused !== paused) guard(() => (s.paused ? mod.onPause?.() : mod.onResume?.()));
  paused = s.paused; fps = s.fps;
});
host.on('input', i => {
  if (!mod) return;
  guard(() => mod.onMouseMove?.(i.x, i.y));
  if (i.down && !was && i.over) {
    const zone = mod.hitTest ? guard(() => mod.hitTest(i.x, i.y)) : null;
    press = { t: performance.now(), zone };
    guard(() => mod.onMouseDown?.(i.x, i.y, zone));
  } else if (!i.down && was && press) {
    const p = press; press = null;
    guard(() => mod.onMouseUp?.(i.x, i.y, p.zone));
    if (performance.now() - p.t < 350) guard(() => mod.onMouseClick?.(i.x, i.y, p.zone));
  }
  was = i.down;
});
function loop(now) {
  if (!mod) return;
  raf = requestAnimationFrame(loop);
  if (paused) { last = now; return; }
  if (now - last < 1000 / fps - 2) return;
  const dt = last ? Math.min((now - last) / 1000, .033) : .016;
  last = now;
  guard(() => mod.update?.(dt));
  if (mod) guard(() => mod.render?.());
}
