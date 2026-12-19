registerWallpaper(() => {
  let c, ctx, cfg = {}, cur = { x: 0, y: 0 }, orb = { x: 0, y: 0 }, t = 0;
  return {
    initialize({ canvas }) { c = canvas; ctx = c.getContext('2d'); },
    applySettings(s) { cfg = s; },
    onMouseMove(x, y) { cur = { x, y }; },
    update(dt) { t += dt; const k = 1 - Math.pow(cfg.lag || .08, dt); orb.x += (cur.x - orb.x) * k; orb.y += (cur.y - orb.y) * k; },
    render() {
      const h = c.height, cx = c.width / 2 + orb.x * h, cy = h / 2 - orb.y * h;
      ctx.fillStyle = '#05050a'; ctx.fillRect(0, 0, c.width, h);
      for (let i = 0; i < 5; i++) {
        const r = h * (.12 + .05 * i), a = t * (.4 + i * .15) + i;
        const x = cx + Math.cos(a) * r * .5, y = cy + Math.sin(a) * r * .5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, (cfg.color || '#ff6a3d') + 'aa'); g.addColorStop(1, '#00000000');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    dispose() { ctx = null; }
  };
});
