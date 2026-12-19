// Движение взгляда: быстрый «скачок» + мягкая инерция + микродрожание
window.Gaze = () => {
  const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
  let jitter = { x: 0, y: 0 }, next = 0;
  return (cursor, t, dt, speed) => {
    const d = Math.hypot(cursor.x, cursor.y) || 1e-6;
    const k = Math.tanh(d / 0.45) / d;              // мягкое ограничение
    const tx = cursor.x * k * 0.135, ty = cursor.y * k * 0.065;
    if (Math.hypot(tx - goal.x, ty - goal.y) > 0.004) { goal.x = tx; goal.y = ty; }
    if (t > next) {
      next = t + 0.3 + Math.random() * 1.4;
      jitter = { x: (Math.random() - 0.5) * 0.006, y: (Math.random() - 0.5) * 0.004 };
    }
    const w = 14 * speed;                            // критически демпфированная пружина
    for (const a of ['x', 'y']) {
      vel[a] += ((goal[a] + jitter[a] - pos[a]) * w * w - 2 * w * vel[a]) * dt;
      pos[a] += vel[a] * dt;
    }
    return pos;
  };
};
