// Зашагивания на ящик: на одной ноге без помощи второй и с подъёмом колена наверху.
import { V, lerp } from './kit.mjs';
import { SIDES, Y, cm, flip, other, sign } from './body.mjs';
import { cycle } from './cycle.mjs';
import { curve } from './jumps-air.mjs';
import { flow, footing, halve, legLevels, reachOf, sway } from './lunge-kit.mjs';
import { chest, floorOf, hipUnder, kneeRow, pose, put, tellHeld } from './lunges2-step.mjs';
import { thighTilt } from './lungesb-split.mjs';

const xyz = (p) => p.toArray().map(cm).join(' '), val = (p, u) => (typeof p === 'function' ? p(u) : lerp(p[0], p[1], u));

/**
 * Правая нога стоит на ящике, левая висит за его краем: вниз — левая стопа почти у пола, вверх — правая выпрямляется.
 * foot — правая стопа (y — верх ящика); T — [внизу, наверху] или функции: knee (первое число находится само по gap — сколько от левой стопы до пола), lean, neck, spine,
 * leg — левое бедро вперёд от отвеса, bend — её колено, toe — стопа; over — центр тяжести: x и [внизу, наверху] вдоль z от середины стопы. set() ставит руки. back — задний край ящика.
 */
export function oneLegStep(fig, log, { b, set, foot, T, over, gap, back, rhythm, levels, gear }) {
  const mid = b.arch(foot), h = V(-0.04, foot.y + 0.6, foot.z - 0.15), sole = b.patch('free_sole', /^(foot|toes)_l/), limb = b.patch('free_leg', /^(thigh|shin|foot|toes)(_ease\d)?_l$/);
  const body = (u, n = 9) => {
    b.pitch = val(T.lean, u); b.spine = { flexion: chest(val(T.spine, u)) }; b.neck = { flexion: val(T.neck, u) };
    b.leg.l = { thigh: { flexion: val(T.leg, u) + b.pitch, abduction: 1, rotation: 2 }, shin: { flexion: val(T.bend, u) }, foot: { dorsiflexion: val(T.toe, u) }, toes: {} };
    let r;
    for (let i = 0; i < n; i++) {
      b.hipsAt(h);
      const a = b.joint('thigh_r'), p = r?.p ?? (b.step('r', foot), b.joint('foot_r')), d = reachOf(val(T.knee, u));
      h.y += p.y + Math.sqrt(Math.max(0.01, d * d - (a.x - p.x) ** 2 - (a.z - p.z) ** 2)) - a.y;
      b.hipsAt(h); r = { ...b.step('r', foot), p: b.joint('foot_r') }; set();
      if (i < n - 1) { const c = b.com(); h.x += -foot.x + over.x - c.x; h.z += mid + val(over.z, u) - c.z; }
    }
    return r;
  };
  const free = () => b.gap(sole, Y, 0);
  /** Левая нога до ящика: пока она ниже верха — до заднего края. */
  const clear = (w) => { const P = b.surface(limb, w); let m = Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1] < foot.y) m = Math.min(m, back - P[i + 2]); return m; };
  body(1, 30);
  T.knee[0] = halve((k) => { T.knee[0] = k; body(0, 14); return -(free() - gap); }, 95, 135);
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const r = body(u, 14), c = b.com(); log(`u ${u}: таз ${xyz(b.hips())}, колено ${r.knee.toFixed(0)}° ${xyz(b.joint('shin_r'))}, бедро ${thighTilt(b, 'r').toFixed(0)}° к полу, не достаёт ${r.miss.toFixed(1)}, левая стопа над полом ${cm(free())}, до ящика ${cm(clear())}, ц.т. ${cm(c.x)} ${cm(c.z)} (середина стопы ${cm(-foot.x)} ${cm(mid)}), левое плечо ${xyz(b.joint('upper_arm_l'))}`); }
  const res = cycle(b, log, { rhythm, grips: 'l', levels, gear, pose: (u) => { body(u); return {}; } });
  log(`левая нога до ящика не ближе ${cm(Math.min(...res.frames.map((f) => clear(f.world))))} см`);
  footing(b, res.frames, 0, log, { floors: [foot.y], load: () => [] });
  return res;
}

/**
 * Шаг на платформу, подъём второго колена, шаг обратно; ноги по очереди. Повтор начинается наверху: левая стоит на платформе, правое колено поднято.
 * top — верх платформы, floor — на сколько стопы позади неё стоят на полу, up — где голеностоп поднятой ноги { z, y } от места стоящей стопы; edge — задний край платформы. set(руки) — как у swinging.
 * W — моменты половины повтора, с: hold — до какого колено поднято, down — стопа на полу, off, land — ведущая сходит с платформы и встаёт на пол, step, on — следующая шагает на платформу, lift — задняя отрывается, end.
 */
export function stepDrive(fig, log, { b, set, top, floor, up, edge, W, lean, knee = 6, levels, gear, phases }) {
  const H = W.end, D = 2 * H, mod = (t) => ((t % D) + D) % D, x = 0.1, yaw = 6;
  const F0 = { x, z: -floor, y: 0, yaw }, B0 = { x, z: 0, y: top, yaw }, K0 = { x: x - 0.005, z: up.z, y: up.y, yaw: 3 };
  // стопа, которая в начале повтора стоит на платформе: сходит, стоит на полу, поднимается вместе с коленом, снова на пол, снова на платформу
  const tilt = curve([[W.off - 0.32, 0, 0], [W.off, 30], [(W.off + W.land) / 2, 22], [W.land, 24], [W.land + 0.28, 0, 0], [W.lift - 0.42, 0, 0], [W.lift, 50], [lerp(W.lift, H, 0.55), 26], [H, 12, 0], [H + W.hold, 12, 0], [lerp(H + W.hold, H + W.down, 0.5), 22], [H + W.down, 44], [H + W.down + 0.34, 0, 0], [H + W.step - 0.3, 0, 0], [H + W.step, 24], [lerp(H + W.step, H + W.on, 0.55), 14], [H + W.on, -3], [H + W.on + 0.2, 0, 0]], D);
  // путь стопы в воздухе: [доля полёта, подушечка над полом, голеностоп вдоль z]; над краем платформы подушечка идёт чуть выше верха
  const on = top + 0.045, legs = [
    { air: [W.off, W.land], way: [[0, top, 0], [0.42, on, -0.2], [0.68, top * 0.62, -floor * 0.88], [1, 0, -floor]], from: B0, to: F0 },
    { air: [W.lift, H], way: [[0, 0, -floor], [0.3, top * 0.86, -0.34], [0.46, on + 0.02, -0.17], [0.64, top + 0.13, 0.05], [1, up.y, up.z]], from: F0, to: K0 },
    { air: [H + W.hold, H + W.down], way: [[0, up.y, up.z], [0.36, top + 0.13, 0.05], [0.54, on + 0.02, -0.17], [0.7, top * 0.86, -0.34], [1, 0, -floor]], from: K0, to: F0 },
    { air: [H + W.step, H + W.on], way: [[0, 0, -floor], [0.32, top * 0.62, -floor * 0.88], [0.58, on, -0.2], [1, top, 0]], from: F0, to: B0 },
  ].map(({ air: [off, land], way, from, to }) => {
    const y = flow(way.map(([k, v]) => [k, v])), z = flow(way.map(([k, , v]) => [k, v]));
    return { air: [off, land], go: (v) => { if (v <= off || v >= land) return pose(fig, v <= off ? from : to, tilt(v)); const k = (v - off) / (land - off), high = y(k), base = z(k) > edge - 0.19 ? Math.min(top, high) : 0; return pose(fig, { x: lerp(from.x, to.x, k), z: z(k), y: base, yaw: lerp(from.yaw, to.yaw, k) }, tilt(v), high - base); } }; // base — над чем стопа сейчас: пальцы не свисают ниже опоры
  });
  const foot = (t) => { const v = mod(t), s = legs.find((k) => v < k.air[1]) ?? null; return s ? s.go(v) : pose(fig, B0, tilt(v)); };
  // куда человек давит на пол: [время, x к левой ноге, z]
  const A = 0.045, near = -floor + A, one = [
    [0, x, A], [W.hold, x, A], [W.down - 0.02, x - 0.01, A - 0.04], [W.down + 0.16, -x, near + 0.02], [W.land - 0.03, -x, near], [W.land + 0.1, 0, near], [W.step - 0.1, 0, near],
    [W.step + 0.02, x, near], [W.on, x, near], [W.on + 0.12, x * 0.6, near + 0.05], [W.lift + 0.02, -x, A - 0.03], [H - 0.2, -x, A],
  ];
  const press = [...one, ...one.map(([t, a, z]) => [t + H, -a, z])], cx = sway(press.map(([t, a]) => [t, a]), D, 2.9), cz = sway(press.map(([t, , z]) => [t, z]), D, 2.9);
  const high = top + 0.88, ys = [[W.hold, high], [W.down, top + 0.5], [W.off, 0.855], [W.land + 0.05, 0.868], [W.step, 0.868], [W.on, 0.852], [W.lift, top + 0.51], [H, high]], y = flow(ys), ln = flow([[W.hold, lean[0]], [W.down, lean[1]], [W.land, lean[2]], [W.step, lean[2]], [W.lift - 0.05, lean[1]], [H, lean[0]]]);
  const half = (t) => { const v = mod(t); return v < H ? v : v - H; }, swayArm = curve([[0, 1, 0], [W.hold, 1, 0], [W.land, 0.04], [W.step, 0, 0], [H, -1, 0], [H + W.hold, -1, 0], [H + W.land, -0.04], [H + W.step, 0, 0]], D);
  const h = V(0, high, 0), rows = [], note = [];
  let miss = 0;
  const body = (t) => {
    const v = half(t), a = swayArm(mod(t)), l = foot(t), r = foot(t + H), side = (s, p) => (s === 'r' ? p : flip(p));
    b.pitch = ln(v); b.spine = { flexion: chest(lerp(-0.3, 0.4, (b.pitch - lean[0]) / (lean[1] - lean[0]))), rotation: -a * 5 / 5 }; b.pelvis = { rotation: a * 3 }; b.neck = { flexion: lerp(-1, -5, (b.pitch - lean[0]) / (lean[1] - lean[0])) };
    const arm = (k) => [k > 0 ? lerp(3, 46, k) : lerp(3, -34, -k), lerp(20, k > 0 ? 86 : 62, Math.abs(k))];
    set({ l: arm(a), r: arm(-a) });
    let L, R;
    for (let i = 0; i < 6; i++) {
      b.hipsAt(h); h.y = hipUnder(b, y(v), { l: [side('l', l.p), knee], r: [r.p, knee] }, h, i === 5 && note, t); b.hipsAt(h);
      L = put(b, 'l', l); R = put(b, 'r', r);
      if (i < 5) { const c = b.com(); h.x += cx(mod(t)) - c.x; h.z += cz(mod(t)) - c.z; }
    }
    miss = Math.max(miss, L.miss, R.miss); rows.push([R.knee, L.knee]);
    return {};
  };
  body(0); body(0);
  log(`наверху: таз ${xyz(b.hips())}, колено стоящей ${b.leg.l.shin.flexion.toFixed(0)}°, поднятое бедро ${thighTilt(b, 'r').toFixed(0)}° к полу, колено ${b.leg.r.shin.flexion.toFixed(0)}° ${xyz(b.joint('shin_r'))}`);
  let from = 0;
  const list = [0, 1].flatMap(() => phases(W).map(([id, dur]) => ({ id, from: Math.round(from * 1e4) / 1e4, to: Math.round((from += dur) * 1e4) / 1e4 })));
  const res = cycle(b, log, { rhythm: { total: D, phases: list, u: () => 0 }, pose: (_, t) => body(t), levels: legLevels(levels), gear });
  kneeRow(rows.slice(-res.frames.length), log, 3);
  tellHeld(note, log);
  if (miss > 0.5) log(`НОГА НЕ ДОСТАЁТ ${miss.toFixed(1)} мм`);
  footing(b, res.frames, 0, log, { floors: [0, top], load: () => [] });
  floorOf(b, res.frames, log);
  // стопа и голень проходят над краем платформы, не задевая его
  let over = Infinity, away = Infinity, at = [0, 0];
  for (const f of res.frames) for (const s of SIDES) {
    const P = b.surface(b.patch('low_' + s, new RegExp(`^(foot|toes|shin|thigh)(_ease\\d)?_${s}`)), f.world);
    for (let i = 0; i < P.length; i += 3) if (P[i + 2] > edge) { if (P[i + 1] - top < over) { over = P[i + 1] - top; at[0] = f.t; } } else if (P[i + 1] < top && edge - P[i + 2] < away) { away = edge - P[i + 2]; at[1] = f.t; }
  }
  log(`над платформой ноги не ниже ${(over * 1000).toFixed(1)} мм (в ${at[0].toFixed(2)} с), до её края не ближе ${(away * 1000).toFixed(0)} мм (в ${at[1].toFixed(2)} с)`);
  return res;
}
export { other, sign };
