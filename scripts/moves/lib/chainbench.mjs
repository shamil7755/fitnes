// Жим с цепями и резиной, пуловеры со штангой, протракция лопаток: как цепь ложится на пол, дуга прямых рук, подъём плеч.
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { chestOn, toesBehind } from './rows-chest.mjs';
import { palmDown } from './still-chest.mjs';

// ---------- цепь на полу ----------
/** Шаг тяжёлой цепи, высота середины лежащего звена и дуга, по которой цепь огибает втулку и карабин, м — как в src/body/gear/chainbench.ts. */
const LINK = 0.044, LIE = 0.0185, OVER = 0.047, IN_SNAP = 0.022;
/** Случайные, но всегда одинаковые числа −1…1. */
const dice = (seed) => { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return (s / 233280) * 2 - 1; }; };
/** Какую долю своей длины проходит вперёд змейка, курс которой качается на ±w радиан, и обратно: на сколько качать курс ради такой доли. */
const forward = (w) => { let s = 0; for (let i = 0; i < 48; i++) s += Math.cos(w * Math.sin(((i + 0.5) / 48) * Math.PI)); return s / 48; };
const swing = (share) => { let lo = 0, hi = 2.3; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (forward(m) > share) lo = m; else hi = m; } return (lo + hi) / 2; };

/**
 * Путь одного конца цепи по полу. hang — откуда он уходит вниз, по кадрам: пока это место опускается и сдвигается, звенья ложатся змейкой под ним.
 * links — звеньев в конце, turn — сколько метров из них лежит на втулке или карабине; shift — полоса [x, z] в стороне от подвеса,
 * tail — куда уходит часть, которая лежит всегда: сдвиг на метр цепи; under — уже лежащая рядом цепь: поверх неё звенья ложатся выше.
 */
function heap({ links, turn = 0, hang, shift = [0, 0], tail, wave = 0.17, seed = 1, under = [] }, log) {
  const L = links * LINK - turn, all = hang.map((p) => ({ s: L - (p.y - LIE) - 0.015, x: p.x + shift[0], z: p.z + shift[1] })).sort((a, b) => a.s - b.s);
  const spots = all.filter((p, i) => !i || p.s - all[i - 1].s > 1e-4), a = spots[0], e = spots.at(-1), near = spots.findLast((p) => p.s < e.s - 0.06) ?? a, end = [(e.x - near.x) / (e.s - near.s), (e.z - near.z) / (e.s - near.s)];
  // где должна лежать цепь на длине s от свободного конца
  const mid = (s) => {
    if (s <= a.s) return [a.x + tail[0] * (a.s - s), a.z + tail[1] * (a.s - s)];
    if (s >= e.s) return [e.x + end[0] * (s - e.s), e.z + end[1] * (s - e.s)];
    const i = spots.findIndex((p) => p.s >= s), p = spots[i - 1], q = spots[i], k = (s - p.s) / (q.s - p.s);
    return [lerp(p.x, q.x, k), lerp(p.z, q.z, k)];
  };
  const ds = 0.0055, n = Math.ceil((e.s + 0.05) / ds), i0 = Math.round(a.s / ds), P = [], rnd = dice(seed);
  const go = (dir) => {
    let [x, z] = mid(a.s), f = Math.PI / 2, long = wave, sway = 1, half = 0;
    if (dir > 0) P[i0] = [x, z];
    for (let i = i0; dir > 0 ? i < n : i > 0; i += dir) {
      const s = (i + dir / 2) * ds, [x1, z1] = mid(s - 0.03), [x2, z2] = mid(s + 0.03), v = [(x2 - x1) / 0.06, (z2 - z1) / 0.06];
      const w = swing(Math.min(0.93, Math.hypot(...v))) * sway, a = Math.atan2(v[0], v[1]) + w * Math.sin(f);
      x += Math.sin(a) * ds * dir; z += Math.cos(a) * ds * dir;
      f += (dir * ds * Math.PI * 2) / long;
      // каждый изгиб чуть другой: длиннее или короче, круче или положе
      const h = Math.floor(f / Math.PI - 0.5);
      if (h !== half) { half = h; long = wave * (1 + 0.2 * rnd()); sway = 1 + 0.12 * rnd(); }
      P[i + dir] = [x, z];
    }
  };
  go(1); go(-1);
  // змейка в среднем идёт там, где надо
  const off = P.map(([x, z], i) => { const [a, b] = mid(i * ds); return [x - a, z - b]; }), r = Math.round(wave / ds / 2);
  const flat = P.map(([x, z], i) => { let sx = 0, sz = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n, i + r); j++) { sx += off[j][0]; sz += off[j][1]; c++; } return [x - sx / c, z - sz / c]; });
  // где цепь ложится поверх уже лежащей, звенья приподняты
  const bump = (d) => (d < 0.034 ? 0.022 * Math.sqrt(1 - (d / 0.034) ** 2) : 0), Yy = [];
  flat.forEach(([x, z], i) => {
    let y = LIE;
    for (let j = 0; j < i - 0.07 / ds; j++) { const d = Math.hypot(x - flat[j][0], z - flat[j][1]); if (d < 0.034) y = Math.max(y, Yy[j] + bump(d)); }
    for (const [a, h, b] of under) { const d = Math.hypot(x - a, z - b); if (d < 0.034) y = Math.max(y, h + bump(d)); }
    Yy.push(y);
  });
  for (let i = 1; i < Yy.length; i++) Yy[i] = Math.max(Yy[i], Yy[i - 1] - ds * 0.6);
  for (let i = Yy.length - 2; i >= 0; i--) Yy[i] = Math.max(Yy[i], Yy[i + 1] - ds * 0.6);
  const away = Math.max(...flat.map(([x, z], i) => { const [a, b] = mid(i * ds); return Math.hypot(x - a, z - b); }));
  log?.(`цепь: ${links} звеньев, лежит от ${round(a.s, 100)} до ${round(e.s, 100)} м, змейка отходит на ${round(away * 100, 10)} см, верх кучки ${round(Math.max(...Yy) * 100, 10)} см`);
  return flat.map(([x, z], i) => [round(x, 1000), round(Yy[i], 1000), round(z, 1000)]).filter((_, i) => i % 4 === 0 || i === flat.length - 1);
}
/** Цепи на втулках: x — место от середины грифа, drop — длина основной цепи (0 — тяжёлая перекинута прямо через втулку), lie — сколько метров каждого конца лежит на полу, когда гриф наверху. */
export function chains(bar, { x, drop = 0, lie = 0.26 }, log) {
  const R = drop ? IN_SNAP : OVER, turn = (R * Math.PI) / 2, top = Math.max(...bar.map(([y]) => y)) - drop - LIE, links = Math.ceil((top + turn + lie + 0.015) / LINK);
  const hang = (e) => bar.map(([y, z]) => V(-x, y - drop, z + e * R)), near = heap({ links, turn, hang: hang(-1), shift: [0.034, -0.01], tail: [0.12, -0.5], seed: 3 }, log);
  const far = heap({ links, turn, hang: hang(1), shift: [-0.042, 0.01], tail: [-0.42, -0.24], seed: 8, under: near }, log);
  return { kind: 'heavychains', x, drop, links, floor: [far, near] };
}
/** Цепь на рукояти блока: hang — низ карабина по кадрам, lie — сколько метров лежит на полу, когда руки наверху. */
export function handleChain(hang, { lie = 0.28, tail, seed = 5 }, log) {
  const links = Math.ceil((Math.max(...hang.map((p) => p.y)) - LIE + lie + 0.015) / LINK);
  return { links, floor: heap({ links, hang, tail, seed }, log) };
}
/** Низ карабина на рукояти блока — как в src/body/gear/chainbench.ts: скоба отклонена от отвеса к голове на lean °. */
export function hookOf(h, lean) {
  const a = (lean * Math.PI) / 180, y = V(0, -Math.cos(a), -Math.sin(a));
  y.addScaledVector(h.dir, -y.dot(h.dir)).normalize();
  return h.hold.clone().addScaledVector(h.dir, 0.009).addScaledVector(y, 0.2335);
}

// ---------- облегчающая резина ----------
/** Петли на перекладине рамы и на грифе: beam — перекладина [высота, z] и её радиус, x — место петли от середины. Гриф для лент — в tracks.loopR и loopL. */
const ACROSS = [0, 0, -Math.SQRT1_2, Math.SQRT1_2]; // ось опоры (местная y) — поперёк тела
export const loopTracks = (p, x) => ({ loopR: [-x, round(p.y), round(p.z), ...ACROSS].map((v) => round(v, 1e5)), loopL: [x, round(p.y), round(p.z), ...ACROSS].map((v) => round(v, 1e5)) });
export const loops = (x, { beam: [y, z], r, bar = 0.014, width = 0.034, thick = 0.0048, rest }) => ['R', 'L'].map((s) => ({ kind: 'band', loop: true, over: [{ at: [s === 'R' ? -x : x, y, z, ...ACROSS].map((v) => round(v, 1e5)), r }, { track: `loop${s}`, r: bar }], width, thick, rest }));

// ---------- прямые руки ----------
const OVER_BAR = V(-1, 0, 0); // хват сверху: от большого пальца к мизинцу — от середины грифа
/** Довести правую руку до почти прямой над плечом: сначала гриф у груди, как в жиме, — иначе у прямой руки кисть при подборе переворачивается. */
function raised(b, half, wrist) {
  b.aim('r', { u: V(-0.8, -0.3, 0.5).normalize(), m: V(0, 1, 0.1), bend: 95, twist: -90 });
  for (let i = 0; i <= 12; i++) b.reach('r', (h) => [at(h.hold, V(-lerp(0.36, half, i / 12), h.shoulder.y + lerp(0.32, 0.55, i / 12), lerp(0.12, 0.02, i / 12))), along(h.dir, OVER_BAR)], { wrist, iters: 80 });
}

/**
 * Повтор, в котором руки ходят вокруг плеч одним куском: сгиб локтя не меняется. way(u) → { a, bend, half, girdle }: a — направление от плеча к грифу, ° (0 — к ногам, 90 — вверх, 180 — за голову),
 * half — от середины грифа до кисти, girdle — лопатка. side — насколько локти смотрят в стороны (0 — точно поперёк хода рук). Руки сгибаются против хода: за головой предплечья чуть свисают.
 * tune(solve, b) — подправить дугу до записи (например, чтобы гриф лёг на бёдра); hang — подбор начинается с рук, висящих внизу (u = 0): человек лежит грудью на скамье.
 */
export function arc(b, log, { way, side = 1, wrist = -10, stiff = 1, tune, hang = false, rhythm, levels, gear, track }) {
  let far = 0.55, r;
  const solve = (u, iters = 50) => {
    const { a, bend, half, girdle } = way(u), t = rad(a), n = V(0, Math.cos(t), -Math.sin(t)), pole = V(-side, 0, 0).sub(n);
    for (const s of SIDES) Object.assign(b.arm[s], girdle);
    r = b.reach('r', (h, [d]) => [at(h.hold, V(-half, h.shoulder.y + d * Math.sin(t), h.shoulder.z + d * Math.cos(t))), along(h.dir, OVER_BAR), (h.a.elbow - bend) * 4, elbowTo(h, pole, 40)], { extra: [[far, 0.3, 0.64]], wrist, stiff, iters });
    far = r.extra[0];
    b.mirror('r', ['arm']);
    return b.hand('r');
  };
  const up = hang ? 0 : Array.from({ length: 41 }, (_, i) => i / 40).reduce((p, u) => (Math.abs(way(u).a - 90) < Math.abs(way(p).a - 90) ? u : p));
  if (hang) b.aim('r', { u: V(-0.15, -1, 0).normalize(), m: V(0, 0, 1), bend: 12, twist: -90 }); else raised(b, way(1).half, wrist);
  for (let i = 0; i < 3; i++) solve(up, 150);
  tune?.(solve, b);
  const say = (name, h) => log(`${name}: гриф ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`);
  for (let i = 0; i <= 12; i++) solve(lerp(tune ? 1 : up, 0, i / 12));
  for (let i = 0; i <= 24; i++) { const h = solve(i / 24); if (i % 12 === 0) say(['начало', 'на полпути', 'конец'][i / 12], h); }
  for (let i = 24; i >= 0; i--) solve(lerp(rhythm.u(0), 1, i / 24));
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => { const h = solve(u, 40); worst = Math.max(worst, r.error); return { at: { r: V(-way(u).half, h.hold.y, h.hold.z) }, tracks: track ? track(h, u) : { bar: [round(h.hold.y), round(h.hold.z)] } }; } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}
/** Гриф ложится на переднюю сторону бёдер: сколько до них ещё, м. */
export const toLap = (b, h, half = 0.24, r = 0.014) => toLine(b.surface(b.patch('lap', /^(thigh|pelvis|spine)/)), V(-half, h.hold.y, h.hold.z), V(half, h.hold.y, h.hold.z)).gap - r;

// ---------- жим с переходом во французский жим ----------
/**
 * Два движения в одном повторе: жим к груди, потом плечо стоит на месте, а предплечья опускают гриф ко лбу. half — от середины грифа до кисти, low.z — где он касается груди,
 * high.z — над чем он стоит на прямых руках; until — касание груди (как в lift), elbow — правило для локтя в жиме. Повтор начинается у лба: lay, rise, top — его пауза, подъём и верх.
 */
export function pressSkull(b, log, { half, low, high, until, elbow, wrist = -12, retract = [-14, -8], raise = -6, back = 1.8, start, rhythm, split, levels, gear }) {
  const over = V(-1, 0, 0), set = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(retract[0], retract[1], u), elevation: raise }); };
  const press = (p, u, { extra = [], more = () => [], iters = 50 } = {}) => b.reach('r', (h, e) => [at(h.hold, p(e)), along(h.dir, over), elbow(h, u), more(h, e)], { extra, wrist, iters });
  set(0);
  b.aim('r', start);
  let y = start.y, r;
  for (let i = 0; i < 9; i++) { r = press(() => V(-half, y, low.z), 0, { iters: 150 }); b.mirror('r', ['arm']); if (i < 8) y -= until(b, V(-half, y, low.z)); }
  const say = (name) => { const h = b.hand('r'); log(`${name}: гриф ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`); return h; };
  say('у груди');
  const spot = (u, top) => V(-half, lerp(y, top, u), lerp(low.z, high.z, Math.max(0, u) ** back)), guess = b.joint('upper_arm_r').y + 0.56;
  for (let k = 1; k <= 10; k++) { set(k / 10); press(() => spot(k / 10, guess), k / 10); }
  r = press(([h]) => spot(1, h), 1, { extra: [[guess, y + 0.05, guess + 0.2]], more: (h) => (h.a.elbow - 9) * 0.5, iters: 150 });
  const top = r.extra[0];
  b.mirror('r', ['arm']);
  const h = say('наверху'), E = h.elbow.clone(), arm = { ...b.arm.r }, dy = h.hold.y - E.y, dz = E.z - h.hold.z, L = Math.hypot(dy, dz), from = Math.atan2(dz, dy);
  // предплечья опускаются, пока гриф не коснётся лба
  const P = b.surface(b.patch('skull', /^(head|neck)/)), on = (a) => V(-half, E.y + L * Math.cos(a), E.z - L * Math.sin(a)), gap = (a) => { const p = on(a); return toLine(P, V(-0.1, p.y, p.z), V(0.1, p.y, p.z)).gap - 0.014; };
  let to = from + 0.3;
  while (gap(to) > 0.002 && to < 2.6) to += 0.002;
  const skull = (u, iters = 50) => { set(1); return b.reach('r', (k) => [at(k.hold, on(lerp(to, from, u))), along(k.dir, over), at(k.elbow, E, 400)], { wrist, iters }); };
  for (let k = 1; k <= 12; k++) r = skull(1 - k / 12);
  b.mirror('r', ['arm']);
  say('у лба');
  log(`у лба: предплечье отклонено на ${((to * 180) / Math.PI).toFixed(0)}°, гриф ${on(to).toArray().map(cm).join(' ')}`);
  let worst = 0;
  const { total } = rhythm, near = (t) => { const x = ((t % total) + total) % total; return x < split[0] || x >= split[1]; };
  b.arm.r = arm;
  for (let k = 0; k <= 12; k++) skull(1 - k / 12);
  const res = cycle(b, log, {
    rhythm, levels, gear: () => gear(top),
    pose: (u, t) => {
      const lob = near(t), p = lob ? on(lerp(to, from, u)) : spot(u, top);
      if (lob) r = skull(u, 40); else { set(u); r = press(() => p, u, { iters: 40 }); }
      worst = Math.max(worst, r.error);
      b.mirror('r', ['arm']);
      return { at: { r: p }, tracks: { bar: [round(p.y), round(p.z)] } };
    },
  });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}

// ---------- лёжа грудью на наклонной скамье ----------
/** Скамья развёрнута к человеку верхним краем. */
export const deskGear = (s) => ({ ...s, kind: 'curlincline', z: 0, turned: true });
/** Лечь на неё грудью: over — на сколько плечевые суставы выше края подушки (вдоль неё), ноги по сторонам сиденья, носки в полу. */
export function onDesk(b, s, { over, spine = [0, -1, -1, -1, 0], neck = [-6, -6, -6], feet }, log) {
  const a = rad(s.tilt);
  chestOn(b, { edge: V(0, s.top + s.back * Math.sin(a), s.back * Math.cos(a)), slope: s.tilt, width: s.width, length: s.back }, { over, spine, neck, sink: 0.008 }, log);
  toesBehind(b, feet, log);
  return b;
}
/**
 * Жим вперёд лёжа грудью на скамье: гриф идёт по горизонтали на высоте плеч (drop — на сколько ниже), руки всё время параллельны полу. near — как далеко он от плеч у груди, дальше всего он на почти прямых руках.
 */
export function pressOut(b, log, { half, near, drop = 0, wrist = 0, girdle: [low, high], pole = V(-1, 0.1, -0.5), rhythm, levels, gear }) {
  const set = (u) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(low[0], high[0], u), elevation: lerp(low[1], high[1], u) }); };
  const solve = (p, u, { extra = [], more = () => [], iters = 50 } = {}) => b.reach('r', (h, e) => [at(h.hold, p(e)), along(h.dir, OVER_BAR), elbowTo(h, pole, 60), more(h, e)], { extra, wrist, iters });
  set(0);
  const s0 = b.joint('upper_arm_r'), y = s0.y - drop, spot = (u, far) => V(-half, y, s0.z + lerp(near, far, u));
  b.aim('r', { u: V(-1, -0.1, -0.35).normalize(), m: V(0.25, 0, 1), bend: 125, twist: -90 });
  let r;
  for (let i = 0; i < 3; i++) r = solve(() => spot(0, 0), 0, { iters: 150 });
  b.mirror('r', ['arm']);
  const say = (name) => { const h = b.hand('r'); log(`${name}: гриф ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`); };
  say('у груди');
  for (let k = 1; k <= 12; k++) { set(k / 12); solve(() => spot(k / 12, 0.54), k / 12); }
  r = solve(([d]) => spot(1, d), 1, { extra: [[0.54, 0.4, 0.66]], more: (h) => (h.a.elbow - 9) * 0.5, iters: 150 });
  const far = r.extra[0];
  b.mirror('r', ['arm']);
  say('впереди');
  for (let k = 12; k >= 0; k--) { const u = lerp(rhythm.u(0), 1, k / 12); set(u); solve(() => spot(u, far), u); }
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => { set(u); const p = spot(u, far); r = solve(() => p, u, { iters: 40 }); worst = Math.max(worst, r.error); b.mirror('r', ['arm']); return { at: { r: p }, tracks: { bar: [round(p.y), round(p.z)] } }; } });
  log(`ход ${cm(far - near)} см, самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}

// ---------- выталкивание плечами ----------
/**
 * Руки прямые и отвесны, рукоять поднимается только потому, что лопатки уходят вперёд и плечи отрываются от скамьи. low и high — лопатка внизу и наверху: [вперёд, вверх к ушам], °.
 * half — от середины до кисти (без него рука стоит точно над плечом), one — работает одна правая рука, левую поза не трогает.
 */
export function punch(b, log, { low, high, half, bend = 5, axis = () => OVER_BAR, wrist = -8, one = false, rhythm, levels, gear, grips = '', track }) {
  const sides = one ? ['r'] : SIDES, set = (u) => { for (const s of sides) Object.assign(b.arm[s], { protraction: lerp(low[0], high[0], u), elevation: lerp(low[1], high[1], u) }); };
  const solve = (u, iters = 50) => {
    set(u);
    const r = b.reach('r', (h) => [((half === undefined ? h.shoulder.x : -half) - h.hold.x) * 1000, (h.hold.z - h.shoulder.z) * 1000, along(h.dir, axis(u)), (h.a.elbow - bend) * 4, elbowTo(h, V(-1, 0, 0.6), 60)], { wrist, iters });
    if (!one) b.mirror('r', ['arm']);
    return r;
  };
  set(0);
  raised(b, half ?? 0.17, wrist);
  let r;
  for (let i = 0; i < 3; i++) r = solve(0, 150);
  const say = (name) => { const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(2)}, ${b.text()}`); return h; };
  const a = say('внизу');
  for (let i = 1; i <= 8; i++) r = solve(i / 8);
  const c = say('наверху');
  log(`плечо поднялось на ${cm(c.shoulder.y - a.shoulder.y)} см, рукоять — на ${cm(c.hold.y - a.hold.y)} см`);
  let worst = 0;
  const res = cycle(b, log, { rhythm, levels, gear, grips, pose: (u) => { worst = Math.max(worst, solve(u, 40).error); const h = b.hand('r'); return { at: { r: h.hold.clone() }, tracks: track?.(h, u) ?? {} }; } });
  log(`самая большая ошибка подбора ${worst.toFixed(1)}`);
  return res;
}
/** Ладонь левой руки лежит на животе: x, z — запястье, dir — куда смотрят пальцы (для правой руки; левая — отражение). Лежачее положение. */
export function palmOnBelly(b, { x = 0.115, z = 0.33, dir = V(0.85, 0, 0.5), pole = V(-1, -0.35, 0.1), press = 0.006 } = {}, log) {
  const P = b.surface(b.patch('belly', /^(spine|pelvis)/)), c = V(-x, 0, z).addScaledVector(dir.clone().normalize(), 0.085);
  let top = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - c.x, P[i + 2] - c.z) < 0.05) top = Math.max(top, P[i + 1]);
  palmDown(b, 'l', { x, z, floor: top - press, dir, pole, wrist: -20 }, log);
}
