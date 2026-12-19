// Пробуждение и моргание
window.Lids = () => {
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  let blinkAt = 9, start = -1;
  const fn = (t, cfg) => {
    const glow = ease((t - 1) / 2.5);
    // веки приоткрываются, замирают и открываются полностью
    let open = 0.3 * ease((t - 3) / 1.3) + 0.7 * ease((t - 4.8) / 2);
    if (start < 0 && t > blinkAt) start = t;
    if (start >= 0) {
      const p = t - start;                           // закрытие быстрее открытия
      open *= p < 0.09 ? 1 - ease(p / 0.09) : ease((p - 0.12) / 0.2);
      if (p > 0.32) {
        start = -1;
        const gap = cfg.blinkMin + Math.random() * Math.max(0, cfg.blinkMax - cfg.blinkMin);
        blinkAt = t + (Math.random() < 0.12 ? 0.15 : gap); // иногда двойное
      }
    }
    return { open, glow, awake: ease((t - 6.3) / 1.2) };
  };
  fn.kick = () => (blinkAt = 0); // быстрое моргание по клику
  return fn;
};
