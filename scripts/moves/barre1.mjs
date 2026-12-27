// Барре: махи у станка — тандю, жете, гранд батман, ронд де жамб, девлопе, арабеск, аттитюд. Общее тело — lib/barre1.mjs.
import { V, lerp, rad, s5 } from './lib/kit.mjs';
import { X } from './lib/body.mjs';
import { loop } from './lib/jumps-air.mjs';
import { course, flow } from './lib/lunge-kit.mjs';
import { AtBarre, HIGH, SECOND, bent, between, curve, dir, glide, kneeOf, ray, soft, spot } from './lib/barre1.mjs';

/** Мышцы одной ноги: q — перед бедра, f — сгибатели бедра, g — большая ягодичная, m — средняя, h — зад бедра, a — внутренняя сторона, c — икра. */
const leg = (s, { q = 0, f = 0, g = 0, m = 0, h = 0, a = 0, c = 0 }) => Object.fromEntries(Object.entries({ quadriceps: q, iliacus: f, psoas_major: f, gluteus_maximus: g, gluteus_medius: m, hamstring: h, abductors: a, calves: c, soleus: c * 0.8 }).filter(([, v]) => v).map(([k, v]) => [`${k}@${s}`, v]));
/** Доля пути внутри отрезка: разгон и торможение без рывков. */
const ease = (x) => s5(Math.min(1, Math.max(0, x)));
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// Куда идёт нога: сторона на карте и выворотность. Вперёд и назад — чуть за середину: носок встаёт напротив пятки опорной ноги.
const FRONT = { az: -8, turn: 50 }, SIDE = { az: 79, turn: 64 }, BACK = { az: 186, turn: 56 };
/** Корпус, когда нога поднята на up ° в сторону az: таз чуть поддаётся, спина остаётся вытянутой. */
function carry(up, az, more = {}) {
  const w = soft((up - 18) / 72), c = Math.cos(az * Math.PI / 180), f = Math.max(0, c) * w, b = Math.max(0, -c) * w, s = Math.abs(Math.sin(az * Math.PI / 180)) * w;
  return { pitch: 0.5 + 10 * b, roll: 11 * s, pelvis: -9 * f, spine: [0.32, 0.28, 0.2, 0.12, 0.08].map((k) => k * (8.5 * f - 8 * b)), neck: 0.5 - b, ...more };
}
/** Рука во второй позиции: на вдохе чуть приподнимается. */
const second = (air = 0) => ({ ...SECOND, u: dir(75 + 1.6 * air, 87), protraction: 2 + air });
const breath = (t, T) => (1 - Math.cos((2 * Math.PI * t) / T)) / 2;

/** Возврат высоко поднятой ноги: at — какая доля пути остаётся, когда носок касается пола; там нога притормаживает и мягко въезжает в позицию. x — доля времени. */
const settle = (at) => { const f = flow([[0, 1], [0.5, at * 1.28], [0.66, at * 0.82], [1, 0]]); return (x) => f(Math.min(1, Math.max(0, x))); };
const REACH = (az) => (Math.abs(az - 180) < 30 ? 43 : 40); // пока нога не отклонилась на столько °, стопа ещё дотягивается: на быстром махе носок отрывается от пола чуть раньше

/** Мах прямой ногой и возврат: high — насколько поднята нога, ° (null — носок остаётся на полу). times — [усилие, вверху, возврат, внизу], с. */
function swing(fig, log, { way, high = null, times: [up, top, down, touch], share = 0, levels, fps = 15 }) {
  const d = new AtBarre(fig, log), { b } = d, { az, turn } = way, over = [0.075, b.arch(d.left) + 0.02], rhythm = course([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]), T = rhythm.total;
  let to = high ?? 25;
  const quick = high === null ? 0 : REACH(az), pose = (s, t) => {
    d.body(carry(to * s, az));
    d.arm(second(breath(t, T)));
    const r = d.stand({ over, share: share * soft(s * 1.3), work: () => d.brush({ to: spot(to, az), s, turn, quick }) });
    r.hand = d.rest(30);
    return r;
  };
  pose(1, 0);
  const floor = d.reachDown(az, { turn });
  if (high === null) to = floor;
  log(`вытянутый носок касается пола при наклоне ноги ${floor.toFixed(1)}°, станок: ошибка ${pose(1, 0).hand.error.toFixed(2)}, ${b.text('l')}`);
  for (const s of [0, 0.15, 0.3, 0.5, 0.75, 1]) d.say(`путь ${s}`, pose(s, 0));
  const slide = high === null ? d.evenly((s) => pose(s, 0).w.k) : (p) => p, back = high === null ? (x) => 1 - ease(x) : settle(floor / to), at = (t) => { const { id, x } = rhythm.find(t); return id === 'top' ? 1 : id === 'touch' ? 0 : slide(id === 'up' ? ease(x) : back(x)); };
  return loop(b, log, { rhythm, levels, fps, pose: (t) => { pose(at(t), t); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
}

/** Удержание у станка: нога сзади держится на весу с лёгким дыханием, медленно опускается через тандю в первую позицию и так же медленно поднимается снова. */
function stay(fig, log, { hold, leg: way, body, arm, levels, share = 0.8, times: [keep, down, touch, up] = [5.2, 2.4, 0.5, 2.6] }) {
  const d = new AtBarre(fig, log, { hold }), { b } = d, over = [0.075, b.arch(d.left) + 0.02], rhythm = course([{ id: 'hold', dur: keep }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]), still = { pitch: 0.5, roll: 0, spine: [0, 0, 0, 0, 0], neck: 0.5 };
  const pose = (s, air = 0) => {
    const k = soft(s), v = (n) => lerp(still[n], body[n], k), lift = arm.u.clone().applyAxisAngle(X, rad(-1.4 * air));
    d.body({ pitch: v('pitch') - 0.5 * air, roll: v('roll'), spine: mix(still.spine, body.spine, k).map((x, i) => x - [0, 0.1, 0.3, 0.5, 0.3][i] * air), neck: v('neck') });
    d.arm(between(second(), { ...arm, u: lift, elevation: arm.elevation + air }, k));
    const up = 1 + 0.012 * air, r = d.stand({ over, share: share * soft(s * 1.2), work: () => d.brush({ ...way, to: way.to.map((x) => x * up), s, quick: 38 }) });
    r.hand = d.rest(30);
    return r;
  };
  pose(1);
  for (const s of [0, 0.3, 0.5, 0.75, 1]) d.say(`путь ${s}`, pose(s));
  log(`станок: ошибка ${pose(1).hand.error.toFixed(2)}, ${b.text('l')}`);
  // дыхание начинается и кончается на середине, вместе с удержанием
  return loop(b, log, { rhythm, fps: 15, levels, pose: (t) => { const { id, x } = rhythm.find(t); pose(id === 'hold' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(x) : 1 - ease(x), id === 'hold' ? (1 - Math.cos(4 * Math.PI * x)) / 2 : 0); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
}

export const moves = {
  // Носок скользит по полу вперёд до вытянутого положения и обратно в первую позицию
  'n100533': (fig, log) => swing(fig, log, { way: FRONT, times: [1.1, 0.5, 1.1, 0.3], levels: { ...leg('r', { q: 1, f: 0.6, c: 0.5 }), ...leg('l', { g: 0.8, m: 0.5, q: 0.4 }) } }),
  'n100534': (fig, log) => swing(fig, log, { way: SIDE, times: [1.1, 0.5, 1.1, 0.3], levels: { ...leg('r', { m: 1, a: 0.8, g: 0.6, c: 0.5 }), ...leg('l', { g: 0.6, m: 0.6, a: 0.4 }) } }),
  // Сильный мах прямой ногой и мягкий возврат через тандю
  'n100539': (fig, log) => swing(fig, log, { way: FRONT, high: 92, times: [0.66, 0.12, 1.5, 0.32], share: 0.6, fps: 30, levels: { ...leg('r', { q: 1, f: 0.6, h: 0.8 }), ...leg('l', { g: 0.6, q: 0.5, m: 0.4 }), abs: 0.4 } }),
  'n100540': (fig, log) => swing(fig, log, { way: { ...SIDE, turn: 72 }, high: 84, times: [0.66, 0.12, 1.5, 0.32], share: 0.6, fps: 30, levels: { ...leg('r', { m: 1, g: 0.8, a: 0.8, q: 0.4 }), ...leg('l', { m: 0.7, g: 0.6 }), obliques: 0.4 } }),

  // Тот же путь, что в тандю, но носок отрывается от пола: в сторону, назад, вперёд
  'n100535': (fig, log) => {
    const d = new AtBarre(fig, log), { b } = d, over = [0.075, b.arch(d.left) + 0.02], up = 0.44, top = 0.12, down = 0.84, touch = 0.2, one = up + top + down + touch;
    const rhythm = course([{ id: 'side', dur: top + down + touch }, { id: 'back', dur: one }, { id: 'front', dur: one }, { id: 'side', dur: up }]), T = rhythm.total, ways = { side: SIDE, back: BACK, front: FRONT };
    const state = (t) => { const k = (((t + up) % T) + T) % T, i = Math.floor(k / one), x = k - i * one; const name = ['side', 'back', 'front'][i]; return [name, x < up + top ? ease(x / up) : settle(low[name] / high[name])((x - up - top) / down)]; };
    const high = {}, low = {};
    const pose = (name, s, t = 0) => {
      const { az, turn } = ways[name], to = high[name] ?? 40;
      d.body(carry(to * s, az));
      d.arm(second(breath(t, T)));
      const r = d.stand({ over, share: 0.5 * soft(s * 1.3), work: () => d.brush({ to: spot(to, az), s, turn, quick: REACH(az) }) });
      r.hand = d.rest(30);
      return r;
    };
    for (const n of ['front', 'side', 'back']) {
      for (let i = 0; i < 3; i++) { pose(n, 1); high[n] = d.reachDown(ways[n].az, { high: 0.22, turn: ways[n].turn }); }
      low[n] = d.reachDown(ways[n].az, { turn: ways[n].turn });
      log(`${n}: нога поднята на ${high[n].toFixed(0)}°, носок в 22 см над полом; касается пола при ${low[n].toFixed(0)}°`);
      for (const s of [0, 0.3, 0.6, 1]) d.say(`  путь ${s}`, pose(n, s));
    }
    return loop(b, log, { rhythm, fps: 30, levels: { ...leg('r', { q: 0.8, f: 0.5, g: 0.9, m: 0.8, h: 0.4, a: 0.3, c: 0.5 }), ...leg('l', { g: 0.7, m: 0.6, q: 0.4 }) }, pose: (t) => { pose(...state(t), t); return { at: { l: d.hold } }; }, gear: () => [d.gear()] });
  },

  // Носок чертит по полу полукруг: вперёд, в сторону, назад — и обратно; через первую позицию нога проходит, не останавливаясь
  'n100536': (fig, log) => {
    const d = new AtBarre(fig, log), { b } = d, A = FRONT.az, Z = BACK.az, open = 0.85, arc = 2.35, lap = 0.15, half = 2 * open + arc - 2 * lap, T = 2 * half;
    const turn = (az) => { const k = (az - A) / (Z - A); return lerp(FRONT.turn, BACK.turn, k) + 11 * Math.sin(Math.PI * k); };
    let up = () => 30;
    const pose = (s, az, t = 0) => {
      const back = Math.max(0, -Math.cos(rad(az))) * soft(s);
      d.body({ pitch: 0.5 + 4 * back, spine: [0.32, 0.28, 0.2, 0.12, 0.08].map((k) => -3.4 * back * k), neck: 0.5 - 0.5 * back });
      d.arm(second(breath(t, T / 2)));
      const r = d.stand({ work: () => d.brush({ to: spot(up(az), az), s, turn: turn(az) }) });
      r.hand = d.rest(30);
      return r;
    };
    // наклон ноги, при котором вытянутый носок еле касается пола, — для каждой стороны
    const list = Array.from({ length: 34 }, (_, i) => lerp(A - 1, Z + 1, i / 33)).map((az) => { pose(1, az); return [az, d.reachDown(az, { turn: turn(az) }) + 0.1]; });
    up = curve(list);
    const way = list.map(([az]) => { pose(1, az); const p = d.tipNow(); return [p.x, p.z].map((v) => Math.round(v * 1e3) / 1e3); });
    log(`носок касается пола при ${list.filter((_, i) => i % 11 === 0).map(([az, v]) => `${az.toFixed(0)}: ${v.toFixed(1)}°`).join(', ')}; дуга от ${way[0]} до ${way.at(-1)}`);
    const slide = { [A]: d.evenly((s) => pose(s, A).w.k), [Z]: d.evenly((s) => pose(s, Z).w.k) };
    // один ход: выдвинуть ногу у from, провести дугу, закрыть у to; x — время от начала
    const one = (x, from, to) => { const az = lerp(from, to, glide((x - open + lap) / arc)); return [x < half / 2 ? slide[from](ease(x / open)) : slide[to](ease((half - x) / open)), az]; };
    const first = open - lap + arc * 0.36, state = (t) => { const x = (t + first) % T; return x < half ? one(x, A, Z) : one(x - half, Z, A); };
    for (const t of [0, 1, 2, 2.7, 3.4, 4.5, 6]) d.say(`${t} с`, pose(...state(t), t));
    const rhythm = course([{ id: 'out', dur: half - first }, { id: 'in', dur: half }, { id: 'out', dur: first }]);
    return loop(b, log, { rhythm, fps: 20, levels: { ...leg('r', { g: 0.9, m: 0.9, a: 0.8, q: 0.4, c: 0.5 }), ...leg('l', { g: 0.8, m: 0.6, a: 0.4 }) }, pose: (t) => { pose(...state(t), t); return { at: { l: d.hold } }; }, gear: () => [d.gear(), { kind: 'barrearc', way }] });
  },

  // Бедро неподвижно держится в стороне на высоте таза, а голень описывает овал: от прямой ноги к опорному колену и снова наружу
  'n100537': (fig, log) => {
    const d = new AtBarre(fig, log), { b } = d, over = [0.075, b.arch(d.left) + 0.02], ring = 2.25, rest = 0.35, T = 2 * (ring + rest), thigh = spot(78, 74);
    let hips = d.hips;
    const pose = (phi, way, t = 0, share = 0) => {
      const knee = lerp(4, 114, (1 - Math.cos(phi)) / 2);
      d.body(carry(78, 74));
      d.arm(second(breath(t, T / 2)));
      const r = d.stand({ hips, over, share, work: () => d.brush({ ...bent({ thigh, knee, turn: 72 - 14 * way * Math.sin(phi) }), s: 1 }) });
      r.hand = d.rest(30);
      return r;
    };
    const { off } = pose(1.8, 1, 0, 0.6);
    hips = d.hips.map((v, i) => v + off[i]); // таз стоит на одном месте, пока голень рисует круг
    for (const k of [0, 0.25, 0.5, 0.75]) d.say(`круг ${k}`, pose(2 * Math.PI * k, 1));
    const rhythm = course([{ id: 'out', dur: (ring + rest) / 2 }, { id: 'in', dur: ring + rest }, { id: 'out', dur: (ring + rest) / 2 }]);
    return loop(b, log, {
      rhythm, fps: 20, levels: { ...leg('r', { m: 1, g: 0.8, a: 0.8, q: 0.8, f: 0.4, h: 0.4 }), ...leg('l', { m: 0.7, g: 0.6 }) },
      pose: (t) => { const x = (t + (ring + rest) / 2) % T, first = x < ring + rest, u = (first ? x : x - ring - rest) - rest / 2; pose(2 * Math.PI * glide(u / ring, 0.35), first ? 1 : -1, t); return { at: { l: d.hold } }; }, gear: () => [d.gear()],
    });
  },

  // Носок скользит по опорной ноге до колена, нога разворачивается вперёд и прямой опускается через тандю
  'n100543': (fig, log) => {
    const d = new AtBarre(fig, log), { b } = d, over = [0.075, b.arch(d.left) + 0.02], { az, turn } = FRONT, TOP = 88, S = 0.6, side = (v) => V(-Math.sin(rad(v)), 0, Math.cos(rad(v)));
    const times = { open: [0.92, 0.68], top: 0.5, down: 1.7, touch: 0.3, pull: 1.35 }, rhythm = course([{ id: 'open', dur: times.open[1] }, { id: 'top', dur: times.top }, { id: 'down', dur: times.down }, { id: 'touch', dur: times.touch }, { id: 'pull', dur: times.pull }, { id: 'open', dur: times.open[0] }]), T = rhythm.total;
    const calm = carry(0, 0), up = { ...carry(62, 74), pitch: 0.5 }, out = carry(TOP, az), blend = (p, q, k) => ({ pitch: lerp(p.pitch, q.pitch, k), roll: lerp(p.roll, q.roll, k), pelvis: lerp(p.pelvis, q.pelvis, k), spine: mix(p.spine, q.spine, k), neck: lerp(p.neck, q.neck, k) });
    const put = (body, share, t, work) => { d.body(body); d.arm(second(breath(t, T))); const r = d.stand({ over, share, work }); r.hand = d.rest(30); return r; };
    // подтянуть: носок от первой позиции к лодыжке и вверх по голени до колена
    let start, path;
    put(calm, 0, 0, () => { const r = d.brush({ to: [0, 0], s: 0 }); start = d.tipNow(); return r; });
    const pull = (k, t = 0) => put(blend(calm, up, ease(k)), S * soft(k), t, () => {
      const low = d.beside(0.1), high = d.beside(0.45), q = ease(k), u = 1.32 * q; // первая четверть пути — до лодыжки
      path = curve([[0, 0, 0], [0.32, 1], [1.32, 2, 0]]);
      const v = path(u), p = v < 1 ? start.clone().lerp(low, v) : low.clone().lerp(high, v - 1).add(V(0, 0, 0));
      if (v > 1) { const n = d.beside(p.y); p.x = n.x; p.z = n.z; }
      return d.toeTo(p, { pole: side(lerp(48, 78, soft(k * 1.2))), k: soft(k * 3) });
    });
    const from = { knee: pull(1).w.knee, ...d.read() };
    log(`у колена: сгиб ${from.knee.toFixed(0)}°, голеностоп — ${from.to.map((v) => v.toFixed(0))}, колено наружу на ${from.turn.toFixed(0)}°`);
    // стопа идёт вперёд и вверх по середине: сначала поднимается бедро, колено остаётся в стороне, за ним разгибается голень
    const open = (x, t = 0) => put(blend(up, out, ease(x)), S, t, () => d.brush({ to: mix(from.to, spot(TOP, az), ease(x / 0.85)), knee: lerp(from.knee, 3, ease((x - 0.14) / 0.86)), turn: lerp(from.turn, turn, ease((x - 0.2) / 0.8)), s: 1 }));
    const floor = d.reachDown(az, { turn }), back = settle(floor / TOP), down = (x, t = 0) => { const s = back(x); return put(carry(TOP * s, az), S * soft(s * 1.3), t, () => d.brush({ to: spot(TOP, az), s, turn, quick: REACH(az) })); };
    for (const k of [0, 0.2, 0.4, 0.7, 1]) d.say(`подтянуть ${k}`, pull(k));
    for (const k of [0, 0.25, 0.5, 0.75, 1]) d.say(`раскрыть ${k}`, open(k));
    const [a, z] = times.open;
    return loop(b, log, {
      rhythm, fps: 20, levels: { ...leg('r', { q: 1, f: 0.6, h: 0.8, g: 0.4 }), ...leg('l', { g: 0.6, q: 0.5, m: 0.5 }), abs: 0.4 }, gear: () => [d.gear()],
      pose: (t) => { const { id, x } = rhythm.find(t); if (id === 'open') open(t < z ? (a + x * z) / (a + z) : (x * a) / (a + z), t); else if (id === 'top') open(1, t); else if (id === 'down') down(x, t); else pull(id === 'touch' ? 0 : x, t); return { at: { l: d.hold } }; },
    });
  },

  // Удержание с прямой ногой сзади: корпус чуть наклонён вперёд, таз ровный
  'n100541': (fig, log) => stay(fig, log, {
    hold: V(0.5, HIGH, 0.33), leg: { to: spot(62, 184), knee: 3, turn: 46 }, body: { pitch: 28, roll: 2, spine: [-5, -4.5, -3.2, -1.8, -1], neck: -4 }, arm: { u: dir(97, 6), m: V(1, 0.1, 0.1), bend: 8, twist: 8, hand: 0, protraction: 5, elevation: -2 },
    levels: { ...leg('r', { g: 1, h: 0.6 }), ...leg('l', { g: 0.6, m: 0.5, h: 0.4 }), lower_back: 0.8 },
  }),
  // Удержание с согнутой ногой сзади: колено в стороне и выше стопы, свободная рука над головой
  'n100542': (fig, log) => stay(fig, log, {
    hold: V(0.5, HIGH, 0.27), leg: bent({ thigh: spot(72, 148), knee: 84, turn: 68 }), body: { pitch: 20, roll: 3, spine: [-5, -4.2, -3, -1.6, -1], neck: -2 }, arm: { u: dir(156, 60), m: V(1, 0.5, 0.25), bend: 46, twist: 50, hand: 0, protraction: 2, elevation: 6 },
    levels: { ...leg('r', { g: 1, h: 0.9, m: 0.5 }), ...leg('l', { g: 0.6, m: 0.5 }), lower_back: 0.4 },
  }),
  // Лицом к опоре, корпус чуть наклонён; прямая нога сзади поднимается короткими движениями
  'n90085': (fig, log) => {
    const foot = { x: 0.06, z: 0, yaw: 14 }, d = new AtBarre(fig, log, { both: true, mid: 0.045, hold: V(0.235, HIGH, 0.5), left: foot, right: foot, hips: [0.03, -0.03] }), { b } = d, over = [0.06, b.arch(foot) + 0.02], az = 184, turn = 16;
    const rhythm = course([{ id: 'top', dur: 0.1 }, { id: 'down', dur: 0.55 }, { id: 'touch', dur: 0.1 }, { id: 'up', dur: 0.55 }]);
    let low = 34, high = 46;
    const pose = (u) => {
      d.body({ pitch: 17 + 1.5 * u, roll: 1, spine: [0, 0, 0, 0, 0], neck: -3 });
      const r = d.stand({ knee: 12, over, share: 0.8, work: () => d.brush({ to: spot(lerp(low, high, u), az), s: 1, knee: 4, turn }) });
      r.hand = d.rest(30);
      return r;
    };
    for (let i = 0; i < 3; i++) { pose(0); const l = d.reachDown(az, { high: 0.04, knee: 4, turn }); pose(1); high = d.reachDown(az, { high: 0.17, knee: 4, turn }); low = l; }
    log(`нога ходит от ${low.toFixed(0)}° до ${high.toFixed(0)}°, руки: ошибка ${pose(1).hand.error.toFixed(2)}, ${b.text('l')}; ${b.text('r')}`);
    for (const u of [0, 1]) d.say(`путь ${u}`, pose(u));
    return loop(b, log, { rhythm, fps: 20, levels: { ...leg('r', { g: 1, h: 0.6 }), ...leg('l', { g: 0.5, m: 0.4, q: 0.3 }), lower_back: 0.4 }, pose: (t) => { const { id, x } = rhythm.find(t); pose(id === 'top' ? 1 : id === 'touch' ? 0 : id === 'up' ? ease(x) : 1 - ease(x)); return { at: { l: d.at('l'), r: d.at('r') } }; }, gear: () => [d.gear()] });
  },
};
export { between };
