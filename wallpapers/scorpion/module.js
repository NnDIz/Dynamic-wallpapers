// Скорпион: сегментированный панцирь, клешни, дугообразный хвост с жалом
(() => {
  const legs = [];
  const foot = [[.13, .17], [.03, .21], [-.09, .21], [-.2, .18]];
  for (const side of [-1, 1]) foot.forEach(([f, l], i) => legs.push({
    hip: [.04 - i * .03, side * .04], foot: [f, side * l], bend: side * (i < 2 ? 1 : -1),
    group: (i + (side > 0 ? 1 : 0)) % 2 }));
  registerWallpaper(() => Creature.module({
    legs, reach: .46, keep: .24, cracks: true,
    speed: c => (c.follow || 2.8) * .08,
    look: () => ({ base: [.2, .095, .03], tint: [1, .6, .22] }),
    parts(w, t, attack) {
      const k = w.scale, P = [], at = (f, l) => w.world(f, l);
      const add = (a, b, ra, rb, z, m = 0) => P.push([a, b, ra * k, rb * k, z, m]);
      legs.forEach((g, i) => {
        const s = w.leg(i, .11, .13), z = .015 + s.lift * .02;
        const m = [(s.knee[0] + s.foot[0]) / 2, (s.knee[1] + s.foot[1]) / 2];
        add(s.hip, s.knee, .015, .011, z); add(s.knee, m, .01, .007, z); add(m, s.foot, .006, .0022, z - .01, 1);
      });
      add(at(.085, 0), at(.02, 0), .042, .056, .03);                  // головогрудь
      for (let i = 0; i < 6; i++) {                                    // тергиты
        const f = -.005 - i * .027, wd = .055 - Math.abs(i - 2) * .006;
        add(at(f, -wd * .45), at(f, wd * .45), wd * .56, wd * .56, .02 + i * .006);
      }
      for (const s of [-1, 1]) {
        const snap = .5 + .5 * Math.sin(t * 1.3 + s), sw = Math.sin(t * .8 + s * 2) * .012;
        const e = at(.11, s * .11), h = at(.2, s * (.105 + sw)), j = at(.235, s * (.1 + sw));
        add(at(.075, s * .035), e, .016, .019, .035); add(e, h, .02, .022, .04);
        add(h, j, .034, .027, .045);                                   // ладонь клешни
        const open = .012 + snap * .022 * (1 - attack);
        for (const [q, len] of [[1, .315], [-1, .295]]) {
          const mid = at(.275, s * (.1 + sw + q * (open + .008)));
          add(at(.24, s * (.1 + sw + q * .012)), mid, .012, .008, .05);
          add(mid, at(len, s * (.1 + sw + q * open * .25)), .008, .0018, .05);
        }
        add(at(.095, s * .014), at(.125, s * .01), .011, .005, .05);  // хелицеры
        add(at(.072, s * .011), at(.072, s * .011), .006, .006, .1, 3); // глаза
      }
      // хвост: в покое загнут над спиной, при ударе выбрасывается вперёд
      const hitK = Math.sin(Math.PI * attack), sway = Math.sin(t * 1.1) * .018;
      const tail = [[-.15, 0], [-.2, .005], [-.245, .025], [-.265, .068], [-.235, .108], [-.18, .118]]
        .map(([f, l], i) => { const q = i / 5; return at(f + hitK * q * q * .42, l * (1 - hitK * .8) + sway * q); });
      for (let i = 0; i < 5; i++) {
        const r = .024 - i * .0012;
        add(tail[i], tail[i + 1], r * .8, r, .06 + i * .022);
      }
      const bulb = at(-.13 + hitK * .45, .108 * (1 - hitK * .8) + sway);
      add(tail[5], bulb, .018, .027, .185);
      const tip = at(-.085 + hitK * .47, .088 * (1 - hitK * .8) + sway);
      add(bulb, at(-.095 + hitK * .465, .108 * (1 - hitK * .8) + sway), .012, .006, .19);
      add(at(-.095 + hitK * .465, .108 * (1 - hitK * .8) + sway), tip, .006, .001, .19, 3);
      return P;
    }
  }));
})();
