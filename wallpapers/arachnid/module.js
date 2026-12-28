// Чёрная вдова
(() => {
  const legs = [];
  const foot = [[.27, .10], [.14, .23], [-.07, .22], [-.24, .13]];
  const len = [[.14, .19], [.12, .16], [.11, .15], [.14, .18]];
  for (const side of [-1, 1]) foot.forEach(([f, l], i) => legs.push({
    hip: [.05 - i * .022, side * .025], foot: [f, side * l], bend: side * (i < 2 ? 1 : -1),
    group: (i + (side > 0 ? 1 : 0)) % 2, len: len[i] }));
  registerWallpaper(() => Creature.module({
    legs, reach: .4, keep: .12,
    speed: c => (c.speed || 5) * .045,
    look: c => ({ base: [.028, .026, .032], mark: [.62, .015, .01], tint: Creature.rgb(c.glow || '#8739d7'), web: 1 }),
    parts(w, t, attack, mouse) {
      const k = w.scale, P = [], at = (f, l) => w.world(f, l);
      const add = (a, b, ra, rb, z, m) => P.push([a, b, ra * k, rb * k, z, m]);
      legs.forEach((g, i) => {
        const s = w.leg(i, ...g.len), z = .03 + s.lift * .02;
        const mid = (a, b, q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
        const m1 = mid(s.hip, s.knee, .45), m2 = mid(s.knee, s.foot, .6);
        add(s.hip, m1, .014, .011, z, 0); add(m1, s.knee, .012, .009, z + .02, 0);
        add(s.knee, m2, .0085, .006, z, 0); add(m2, s.foot, .0055, .0022, z - .02, 1);
      });
      const breathe = 1 + .025 * Math.sin(t * 2.1);
      add(at(-.088, 0), at(-.13, 0), .066 * breathe, .078 * breathe, .04, 2);
      add(at(0, 0), at(-.04, 0), .012, .014, .05, 0);                 // талия
      add(at(.045, 0), at(.005, 0), .028, .04, .045, 0);              // головогрудь
      const tw = Math.max(0, Math.sin(t * 3.7) * Math.sin(t * .9)) * .012 + attack * .03;
      for (const s of [-1, 1]) {
        add(at(.07, s * .012), at(.095 + attack * .02, s * .007), .011, .004, .055, 0); // хелицеры
        add(at(.055, s * .025), at(.10, s * .048), .008, .006, .05, 1);                 // педипальпы
        add(at(.10, s * .048), at(.13 + tw, s * .03), .006, .0035, .04, 1);
        for (const [f, l, r] of [[.066, .008, .0052], [.057, .02, .0038]])
          add(at(f, s * l), at(f, s * l), r, r, .09, 3);              // глаза
      }
      return P;
    }
  }));
})();
