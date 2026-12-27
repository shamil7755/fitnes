// Шаг в сторону одной ногой с петлёй над щиколотками: нога уходит наружу и растягивает ленту, стопа встаёт, потом медленно возвращается к центру; опорная стопа стоит на месте. Затем то же другой ногой.
import { V, lerp, rad, s5, tempo } from './kit.mjs';
import { Body, SIDES, cm, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { inside, press, walk } from './bands-steps.mjs';
import { ring, strap } from './bands-ring.mjs';
import { onWaist } from './calves3-hold.mjs';

/**
 * half — голеностоп от середины, когда стопы вместе (лента уже натянута); pace — длина шага, м; hip — высота таза: стопы вместе и врозь;
 * out, wide, back, rest — шаг, остановка, возврат, остановка, с; free — насколько центр тяжести в движении может выйти за край опорной стопы, м.
 */
export function sideStep(fig, log, levels, { half = 0.115, pace = 0.26, hip = [0.812, 0.768], out = 0.8, wide = 0.4, back = 1.07, rest = 0.4, yaw = 8, knee = 13, lean = 17, free = 0.035 } = {}) {
  const H = out + wide + back + rest, total = 2 * H, b = new Body(fig), fps = 15;
  // кисти ложатся на пояс в прямой стойке; дальше корпус держится как одно целое, и они едут вместе с ним
  b.pitch = 1; b.hipsAt(V(0, 0.87, 0));
  b.setArms({ flexion: 0, abduction: 8, elbow: 12, supination: -80 });
  onWaist(b, 'r', { wrist: -20 }, log)(100);
  b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
  b.pitch = lean; b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: [-4, -4, -4] };
  // круг начинается на широкой стойке: правая стопа уже отставлена; место стопы — от середины наружу
  const moves = [
    { side: 'r', to: [half, 0], from: wide, till: wide + back }, { side: 'l', to: [half + pace, 0], from: H - out, till: H },
    { side: 'l', to: [half, 0], from: H + wide, till: H + wide + back }, { side: 'r', to: [half + pace, 0], from: total - out, till: total },
  ];
  const W = walk(b, { total, yaw, lift: 0.036, tilt: 2, feet: { r: [half + pace, 0], l: [half, 0] }, moves, margin: -free }), poles = Object.fromEntries(SIDES.map((s) => [s, V(sign(s) * Math.sin(rad(knee)), 0, Math.cos(rad(knee)))]));
  const n = W.com.length, stats = { knee: [], miss: 0 };
  const place = (t) => {
    const i = ((Math.round(t * fps) % n) + n) % n, f = W.feet(i / fps), [cx, cz] = W.com[i], open = (f.l.p.x - f.r.p.x - 2 * half) / pace, y = lerp(...hip, s5(Math.min(1, Math.max(0, open))));
    let L;
    const legs = () => { L = SIDES.map((s) => b.legTo(s, { ...f[s], pole: poles[s] })); };
    for (let k = 0; k < 6; k++) { b.shift.y += y - b.hips().y; legs(); const c = b.com(); b.shift.x += cx - c.x; b.shift.z += cz - c.z; }
    b.shift.y += y - b.hips().y; legs();
    L.forEach((l) => { stats.knee.push(l.knee); stats.miss = Math.max(stats.miss, l.miss); });
    return L;
  };
  place(Math.round((wide + back + rest / 2) * fps) / fps);
  const loop = strap('ankle', SIDES.map((s) => ring(b, s, 'shin', { above: 0.075, reach: 0.036 })), { width: 0.046, tight: 1.12 }), rows = [];
  const one = [{ id: 'touch', dur: wide }, { id: 'down', dur: back }, { id: 'hold', dur: rest }, { id: 'up', dur: out }];
  const res = cycle(b, log, {
    rhythm: tempo([...one, ...one]), levels, gear: (_, tracks) => [loop.gear(tracks, log)],
    pose: (_, t) => {
      const L = place(t), c = b.com();
      rows.push(`${t.toFixed(2)} ц.т. ${cm(c.x)} ${cm(c.y)}, таз ${cm(b.hips().x)}; стопы ${cm(b.joint('foot_r').x)} ${cm(b.joint('foot_l').x)}, колени ${L.map((l) => l.knee.toFixed(0)).join(' ')}${L.some((l) => l.miss > 0.5) ? ' НОГА НЕ ДОСТАЁТ' : ''}`);
      return { tracks: loop.tracks(b.world()) };
    },
  });
  rows.slice(-res.frames.length).forEach((r, i) => { if (i % 4 === 0 || /НЕ ДОСТ/.test(r)) log(r); });
  const off = W.com.map((_, i) => inside(W.poly[i], W.com[i])), push = W.com.map((_, i) => inside(W.poly[i], press(W.com, i)));
  loop.drift(res.frames, log);
  log(`колени ${Math.min(...stats.knee).toFixed(0)}–${Math.max(...stats.knee).toFixed(0)}°, не достаёт ${stats.miss.toFixed(1)} мм; центр тяжести внутри опоры на ${(Math.min(...off) * 1000).toFixed(0)} мм, давление — на ${(Math.min(...push) * 1000).toFixed(0)} мм`);
  return res;
}
