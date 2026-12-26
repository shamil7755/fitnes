// Взятие штанги на грудь: поза задаётся ключами по времени, а гриф всё время идёт рядом с телом — от пола вдоль ног, мимо живота и груди на плечи.
import { GRIP, V, lerp } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, toLine } from './body.mjs';
import { track } from './flow-keys.mjs';
import { OVER } from './hang.mjs';
import { root } from './solve.mjs';
import { onChest, sink } from './squat-body.mjs';
import { drape } from './squat-rack.mjs';
import { swingTo } from './swings.mjs';

const SHAFT = 0.014, CLEAR = 0.005;
const above = (a, b, k = 0.008) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };
const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n]), ...Object.keys(b[n] ?? {})])].map((c) => [c, lerp(a[n][c] ?? 0, b[n]?.[c] ?? 0, k)]))]));

/**
 * keys: [{ dur — путь сюда, с; hold — сколько стоит; knee, lean, heel, over; way — где гриф: 0 — на прямых руках у ног, 1 — у груди, локти вверх (high), 2 — на плечах;
 * line — позади какого места (z от середины стоп) гриф не уходит; shrug, neck }]. floor — высота оси грифа на полу: у ключа с down: true сгиб колен подбирается под неё.
 * half — кисть от середины; high — гриф у груди от середины плеч [вверх, вперёд]; bulge — на сколько он обходит грудь и подбородок.
 * Возвращает { total, pose(t) → { bar, m } }.
 */
export function cleaner(b, log, { keys, feet, half, slant, floor, high, bulge = 0.065, share = 0.45, rack: R }) { // R.fore — гриф на плечах впереди плечевых суставов, м
  let clock = 0;
  const n = keys.length;
  const nodes = keys.map((k, i) => { const from = clock, to = from + (k.hold ?? 0); clock = to + keys[(i + 1) % n].dur; return { from, to, via: !k.hold, k }; }), total = clock;
  const loose = drape(b.fig, R.drape), palm = b.fig.meta.anchors.palm_r.offset, mid = b.arch(feet);
  const hold = (r) => b.grasp({ grip: mix(GRIP, loose.grip, r), offset: palm.map((v, i) => lerp(v, loose.offset[i], r)), slant: lerp(slant, loose.slant, r) });
  const C = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  const front = b.patch('front', /^(pelvis|spine_0[123]|thigh|shin|foot)/, (p, q) => q[2] > -0.3);
  const POLES = [V(-0.6, 0, -0.8), V(-1, 0.35, -0.15), V(-1, -0.1, 0.45), V(0, 0, 1)], pole = (m) => { const x = m <= 1 ? m : 1 + (m - 1) * 2, i = Math.min(2, Math.floor(x)); return POLES[i].clone().normalize().lerp(POLES[i + 1].clone().normalize(), x - i).normalize(); };
  let z = mid - 0.05, L = 0.585, bar = V(0, 0.9, 0.15), shelfAt = null, zc = 0.2;
  const legs = (v) => {
    b.spine = { flexion: [0, 0, -1, -1, -1] }; b.neck = { flexion: v.neck };
    const w = Math.max(0, v.way - 1), up = Math.min(1, v.way);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(lerp(8, -4, up), R.girdle[0], w), elevation: lerp(v.shrug, R.girdle[1], w) });
    const f = { ...feet, heel: v.heel, r: { ...feet.r, heel: v.heel }, l: { ...feet.l, heel: v.heel } }, set = (p) => sink(b, { feet: f, knee: v.knee, z: p, lean: v.lean });
    z = root((p) => { const was = bar.z - z; set(p); return b.com([[share, V(0, bar.y, p + was)]]).z - mid - v.over; }, z, z + 0.004, 1e-6);
    bar.z += z - b.hips().z;
    return set(z);
  };
  /** Гриф на прямых руках: вплотную к ногам или на линии line. */
  const hung = (v) => {
    const c = C(), P = b.surface(front), y0 = (q) => c.y - Math.sqrt(L * L - (q - c.z) ** 2);
    let q = above(zc, mid + v.line);
    for (let i = 0; i < 12; i++) {
      const y = y0(q);
      let k = Math.max(zc, q) + 0.1;
      for (let e = 0; e < 40; e++) { const g = toLine(P, V(-0.3, y, k), V(0.3, y, k)).gap - SHAFT - CLEAR; k -= g; if (g < 2e-5) break; }
      zc = k;
      const to = above(k, mid + v.line);
      if (Math.abs(to - q) < 5e-5) break;
      q = to;
    }
    return V(0, y0(q), q);
  };
  /** Рука между двумя готовыми позами: у груди (HP) и на плечах (RK), углы — относительно груди. */
  let HP = null, RK = null;
  const copy = (a) => ({ ...a, quat: a.quat.clone() }), between = (w) => {
    const q = HP.quat.clone(), e = RK.quat.clone(); if (q.dot(e) < 0) e.set(-e.x, -e.y, -e.z, -e.w);
    return { quat: q.slerp(e, w), elbow: lerp(HP.elbow, RK.elbow, w), supination: lerp(HP.supination, RK.supination, w), hand: lerp(HP.hand, RK.hand, w), deviation: lerp(HP.deviation, RK.deviation, w) };
  };
  const reach = (p, m, iters, straight) => {
    if (m > 1 && RK) { // локти проходят под грифом: рука берётся между готовыми позами и чуть доворачивается, чтобы кисть осталась на грифе
      b.arm.r = { ...b.arm.r, ...between(m - 1), flexion: 0, abduction: 0, rotation: 0 };
      const w = m - 1, T = b.world()[b.id('spine_05')], side = V(-1, 0, 0).multiplyScalar((1 - w) ** 2).addScaledVector(V(-0.7, -0.75, 0.55), 2 * w * (1 - w)).addScaledVector(RK.way, w * w).normalize().transformDirection(T);
      const E = b.joint('upper_arm_r').addScaledVector(side, 0.2708), e = w < 1 ? 110 * Math.min(1, 6 * w) : 0; // локоть идёт сбоку вниз и вперёд, а не за спиной
      const q = V(-half, p.y, p.z), r = b.reach('r', (h) => [at(h.hold, q, 2000), along(h.dir, OVER, 25), at(h.elbow, E, e)], { wrist: b.arm.r.hand, stiff: 5, iters, calm: 0.12, lim: { hand: [-98, 40], deviation: [-32, 34] } });
      b.mirror('r', ['arm']);
      return r.error;
    }
    const w = Math.max(0, m - 1), q = V(-half, p.y, p.z), c = C(), e = pole(m);
    const r = b.reach('r', (h, x) => { if (straight) q.copy(p).sub(c).setLength(x[0]).add(c).setX(-half); return [at(h.hold, q, 2000), along(h.dir, OVER, lerp(57, 30, w)), elbowTo(h, e, 120), straight ? (h.a.elbow - 6) * 3 : 0]; },
      { ...(straight ? { extra: [[L, 0.4, 0.7]] } : {}), wrist: lerp(0, R.wrist, w), stiff: lerp(1, 0.3, w), iters, lim: { hand: [-95, 40], deviation: [-30, 34] } });
    if (straight) { L = r.extra[0]; p.sub(c).setLength(L).add(c); }
    b.mirror('r', ['arm']);
    return r.error;
  };
  /** Поставить тело: v — числа ключа. */
  let even = (w) => w; // доля пути, при которой локти и кисти проходят под грифом с ровной скоростью
  const put = (o, { free = true, ...how } = {}) => set1(free && o.way > 1 ? { ...o, way: 1 + even(o.way - 1) } : o, how);
  const set1 = (v, { iters = 40, rounds = 2, straight = false } = {}) => {
    const m = v.way, w = Math.max(0, m - 1);
    hold(w);
    let error, l;
    for (let i = 0; i < rounds; i++) {
      l = legs(v);
      const c = C(), p = V(0, 0, 0);
      if (m <= 1) p.copy(hung(v)).lerp(V(0, c.y + high[0], c.z + high[1]), m);
      else p.set(0, c.y + high[0], c.z + high[1]).lerp(shelfAt(), w).add(V(0, 0, bulge * (4 * w * (1 - w)) ** 1.5));
      error = reach(p, m, iters, straight);
      bar = p;
    }
    return { bar, error, l };
  };
  const names = ['knee', 'lean', 'heel', 'over', 'way', 'line', 'shrug', 'neck'];
  const val = (k) => names.map((x) => k[x] ?? 0), un = (a) => Object.fromEntries(names.map((x, i) => [x, a[i]]));
  const show = (name, v, f) => { const c = C(), K = b.joint('shin_r'), H = b.hips(), h = b.hand('r'); log(`${name}: колено ${v.knee.toFixed(0)}°, корпус ${v.lean.toFixed(0)}°, гриф ${cm(f.bar.y)} ${cm(f.bar.z)} (от плеч ${cm(f.bar.y - c.y)} ${cm(f.bar.z - c.z)}), до ног ${cm(toLine(b.surface(front), V(-0.3, f.bar.y, f.bar.z), V(0.3, f.bar.y, f.bar.z)).gap - SHAFT)}, плечи ${cm(c.y)} ${cm(c.z)}, таз ${cm(H.y)} ${cm(H.z)}, колено ${cm(K.y)} ${cm(K.z)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${f.error.toFixed(1)}, ${b.text()}, нога ${f.l[0].miss.toFixed(0)}`); };

  /** Место грифа на передних дельтах у шеи: сверху вниз до касания. */
  const top = b.patch('delts', /^(spine|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1), delts = () => {
    const c = C(), P = b.surface(top), at0 = V(0, c.y + 0.13, c.z + R.fore);
    for (let i = 0; i < 80; i++) { const g = toLine(P, V(-0.24, at0.y, at0.z), V(0.24, at0.y, at0.z)).gap - SHAFT + 0.004; if (g < 1e-4) break; at0.y -= g * 0.8; }
    return at0;
  };

  // ---------- полка на плечах: ищется стоя, руки идут туда от прямых ----------
  const stand = un(val(keys.find((k) => k.way === 2 && k.knee < 15)));
  b.hipsAt(V(0, 0.87, 0)); b.steps(feet);
  b.aimAt('r', C().add(V(-half, -0.48, 0.02)), POLES[0], -90);
  put({ ...stand, way: 0, line: 0.05, shrug: -4 }, { iters: 200, rounds: 3, straight: true });
  show('стоя, прямые руки', { ...stand, way: 0 }, put({ ...stand, way: 0, line: 0.05, shrug: -4 }, { straight: true }));
  for (let i = 1; i <= 8; i++) put({ ...stand, way: i / 8, line: 0.05 }, { iters: 60, rounds: 1 });
  put({ ...stand, way: 1 }, { iters: 80, rounds: 3 });
  HP = copy(b.arm.r);
  // на плечах: гриф лежит на дельтах, локоть впереди; начало подбирается из нескольких разворотов предплечья
  hold(1); legs({ ...stand, way: 2 });
  let best = null;
  for (const twist of [-85, -60, -30, 0]) {
    const pole = V(-0.1, -0.45, 1), S = b.joint('upper_arm_r');
    b.aimAt('r', S.clone().add(V(-0.1, -0.01, 0.16)), pole, twist);
    b.arm.r.hand = -60;
    b.mirror('r', ['arm']);
    let e, g;
    for (let i = 0; i < 4; i++) {
      g = delts();
      const q = V(-half, g.y, g.z), E = b.joint('upper_arm_r').addScaledVector(R.elbow.clone().normalize(), 0.27);
      e = b.reach('r', (h) => [at(h.hold, q, 2000), along(h.dir, OVER, 57), at(h.elbow, E, 150)], { wrist: R.wrist, stiff: 0.3, iters: 150, lim: { hand: [-90, -20], deviation: [-32, 34] } });
      b.mirror('r', ['arm']);
    }
    { const h = b.hand('r'); log(`разворот ${twist}: ошибка ${e.error.toFixed(1)}, ${b.text()}, гриф ${cm(g.y)} ${cm(g.z)}, рукоять ${h.hold.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}`); };
    if (!best || e.error < best.e) best = { e: e.error, a: copy(b.arm.r), g };
  }
  b.arm.r = copy(best.a); b.mirror('r', ['arm']); RK = copy(best.a); { const h = b.hand('r'), T = b.world()[b.id('spine_05')].clone().invert(); RK.way = h.elbow.sub(h.shoulder).normalize().transformDirection(T); } shelfAt = onChest(b, best.g);
  {
    const N = 40, table = [[0, 0]];
    let was = null;
    for (let i = 0; i <= N; i++) {
      put({ ...stand, knee: 25, way: 1 + i / N }, { iters: 60, rounds: i ? 1 : 3, free: false });
      const c = C(), h = b.hand('r'), now = [h.elbow.sub(c), h.wrist.sub(c)];
      if (was) table.push([i / N, table.at(-1)[1] + Math.hypot(now[0].distanceTo(was[0]), now[1].distanceTo(was[1])) + 0.004]);
      was = now;
    }
    even = (w) => { const want = w * table[N][1], i = Math.max(1, table.findIndex(([, d]) => d >= want - 1e-9)), [a, p] = table[i - 1], [z1, q] = table[i]; return a + (z1 - a) * Math.min(1, (want - p) / (q - p)); };
  }
  show('на плечах', { ...stand, way: 2 }, put({ ...stand, way: 2 }, { iters: 120 }));
  for (let i = 15; i >= 0; i--) put({ ...stand, way: i / 8, line: 0.05 }, { iters: 60, rounds: 1 });

  // ---------- штанга на полу: колени согнуты настолько, чтобы диски его касались ----------
  const down = keys.find((k) => k.down), low = un(val(down));
  for (let i = 1; i <= 8; i++) put({ ...low, knee: lerp(10, low.knee, i / 8), lean: lerp(5, low.lean, i / 8) }, { rounds: 2 });
  low.knee = root((x) => put({ ...low, knee: x }, { rounds: 3, straight: true }).bar.y - floor, low.knee, low.knee + 2, 2e-5, 10);
  down.knee = low.knee;
  show('на полу', low, put(low, { straight: true }));
  // дальше — по кругу от пола
  const curve = track(nodes.map((o) => ({ ...o, v: val(o.k) })), total), start = nodes.find((o) => o.k === down).from;
  const pose = (t, o) => put(un(curve(((t % total) + total) % total)), o);
  for (let t = 0; t < total; t += 1 / 15) { const v = un(curve((start + t) % total)), f = put(v, { iters: 40 }), near = nodes.find((o) => Math.abs(o.from - ((start + t) % total)) < 1 / 30); if (near) show((start + t).toFixed(2), v, f); }
  for (let t = 0; t < total - start; t += 1 / 15) pose(start + t);
  return { total, nodes, pose };
}
