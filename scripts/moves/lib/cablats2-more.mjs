// Повороты корпуса с рукоятью в сложенных руках и тяга резиновой петли к лицу.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { Body, along, at, cm, elbowTo } from './body.mjs';
import { sit, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { span } from './hang.mjs';
import { strip } from './rotators-band.mjs';
import { lay } from './stretch-touch.mjs';
import { R, fromTop, held } from './cablats1.mjs';

const OFF = 0.009, END = 0.262, LINE = 0.062, WHEEL = 0.045; // те же размеры, что в raises.ts и cable.ts
/** Середина ролика стойки onecable. */
export const wheelAt = ({ at: [x, z], turn, pulley }) => V(0, 0, LINE + WHEEL).applyAxisAngle(V(0, 1, 0), turn * Math.PI / 180).add(V(x, pulley, z));
/** Самая короткая длина троса у onecable: grips — рукоять по кадрам. */
function hookRope(post, grips) {
  const w = wheelAt(post);
  return round(Math.min(...grips.map((g) => {
    const p = V(g[0], g[1], g[2]), x = V(1, 0, 0).applyQuaternion(new THREE.Quaternion(g[3], g[4], g[5], g[6])), y = w.clone().sub(p);
    y.addScaledVector(x, -y.dot(x)).normalize();
    return Math.sqrt(p.addScaledVector(x, OFF).addScaledVector(y, END).distanceToSquared(w) - WHEEL ** 2);
  })));
}
/** Стойка onecable лицом к человеку, ролик напротив рабочего плеча: то же, что onColumn, но её можно сдвинуть вбок. */
export const facing = (post) => ({ wheel: wheelAt(post), gear: (b, frames) => ({ kind: 'onecable', ...post, rope: hookRope(post, frames.map((f) => b.grip('r', f.world))) }) });

/**
 * Сесть верхом на скамью лицом к её почти отвесной спинке и прижаться к ней грудью: спинка подводится к груди. bench — размеры curlseat, lean — наклон корпуса, sink — насколько грудь вдавлена.
 */
export function astride(b, log, bench, { lean = 16, spine = [0, 0, -1, -1, 0], neck = [-4, -4, -4], feet = { x: 0.38, z: 0.28, yaw: 40 }, sink = 0.012 } = {}) {
  sit(b, { top: bench.top, z: 0, lean, spine, neck, feet, seat: [-0.2, 0.08] }, log);
  const a = bench.tilt * Math.PI / 180, P = b.surface(b.patch('front', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < bench.width / 2 - 0.01)), top = bench.top + bench.back * Math.sin(a);
  let z = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] > bench.top + 0.03 && P[i + 1] < top) z = Math.max(z, P[i + 2] - (P[i + 1] - bench.top) / Math.tan(a));
  z = round(z - sink);
  log(`спинка: сгиб z ${cm(z)}, верх ${cm(top)} см, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
  return { ...bench, kind: 'cabupright', z: -z };
}

/**
 * Сидя боком к блоку, рукоять в обеих руках перед грудью: правая держит её в кулаке, левая накрывает кулак. Руки не двигаются относительно груди — поворачивается корпус:
 * turn — [к блоку, от блока], ° на всю спину. reach — рукоять от середины плеч [вбок, вверх, вперёд].
 */
export function trunkTurn(fig, log, { post = { at: [0.98, 0.52], turn: -90, pulley: 0.94, r: R, side: 'r', picked: 5 }, turn = [34, -38], reach = [-0.004, -0.09, 0.5], share = [0.12, 0.2, 0.25, 0.25, 0.18], rhythm = fromTop({ up: 1.7, top: 0.5, down: 2.3 }), levels }) {
  const b = new Body(fig, held(fig, log, R, 10)), top = 0.45;
  sit(b, { top, z: 0, lean: 1, spine: [0, 0, -1, -1, 0], neck: [0, 0, 0], feet: { x: 0.2, z: 0.42, yaw: 16 }, seat: [-0.2, 0.1] }, log);
  for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 8, elevation: -2 });
  // правая: почти прямая рука, рукоять стоит отвесно посередине
  const s0 = b.joint('upper_arm_r'), P = V(reach[0], s0.y + reach[1], s0.z + reach[2]), pole = V(-0.6, -1, 0), axis = V(0, -1, 0);
  b.aimAt('r', P.clone().add(V(-0.02, 0, -0.08)), pole, 0);
  let e;
  for (let i = 0; i < 4; i++) e = b.reach('r', (h, [d]) => [at(h.hold, P.clone().add(V(0, 0, d))), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - 14) * 3], { extra: [[0, -0.12, 0.12]], iters: 150, lim: { hand: [-32, 32] } });
  const h = b.hand('r');
  log(`правая: рукоять ${h.hold.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text('r')}`);
  // левая ладонь накрывает пальцы правой спереди-слева, её пальцы огибают кулак
  const n = V(0.8, 0.05, 0.6).normalize(), c = h.hold.clone().addScaledVector(n, 0.034);
  const put = lay(b, 'l', { host: /^(hand|(index|middle|ring|little|thumb)_0\d)_r$/, hold: 'hand_r', to: c, n, dir: V(-0.75, 0.12, 0.65), flex: [38, 46], spread: 0, thumb: [4, 26, 14], pole: V(0.6, -1, 0), wrist: -10, twist: -10, near: [0.2, 0.1, 0.1], tries: [0, -20, 20] }, log);
  const pose = (u) => { const a = lerp(turn[0], turn[1], u); b.spine.rotation = share.map((k) => a * k); b.neck.rotation = lerp(1.5, -1.5, u); };
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r', pose: (u) => { pose(u); return {}; },
    gear: (_, tracks) => [{ kind: 'onecable', ...post, rope: hookRope(post, tracks.grip) }, { kind: 'bench', top, width: 0.28, length: 1.1, thick: 0.08, from: -1.0, alone: true }],
  });
  for (const u of [0, 1]) { pose(u); const g = b.hand('r').hold; log(`${u ? 'от блока' : 'к блоку'}: рукоять ${g.toArray().map(cm).join(' ')}, до ролика ${cm(g.distanceTo(wheelAt(post)))} см`); }
  return { ...res, put };
}

/**
 * Резиновая петля за стойкой на уровне лица, её концы в кулаках: руки вытянуты вперёд, потом кулаки приходят к вискам, локти — в стороны на высоте плеч.
 * anchor — [высота, z] петли на стойке; far — кулак от середины в начале, near — у лица от головного сустава [вбок, вверх, вперёд].
 */
export function bandFace(fig, log, { anchor = [1.6, 1.2], r = 0.026, far: x0 = 0.05, near: n = [-0.2, 0.085, 0.06], feet, hip = 0.868, lean = -4, rhythm = fromTop({ top: 0.7, down: 2.0, touch: 0.3, up: 1.4 }), levels }) {
  const slant = 6, b = new Body(fig, held(fig, log, 0.012, slant)), A = V(0, ...anchor);
  stand(b, { feet, hip, lean, spine: [1, 1, 0, 0, 0], neck: [1, 1, 1], over: -0.045 }, log);
  const girdle = (u) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(12, -16, u), elevation: lerp(2, -2, u) }); };
  // лента выходит из кулака со стороны большого пальца и идёт к стойке
  const go = ({ hold, dir }) => { const from = hold.clone().addScaledVector(dir, -0.047); return A.clone().add(V(-r, 0, 0)).sub(from).normalize(); };
  girdle(0);
  const s0 = b.joint('upper_arm_r'), way = A.clone().sub(s0).setX(0).normalize(), head = b.joint('head');
  const far = V(-x0, s0.y, s0.z).addScaledVector(way, 0.56), near = head.clone().setX(0).add(V(...n)), pole = (u) => V(-0.8, -0.6, 0).lerp(V(-1, 0, -0.45), u);
  // чем сильнее согнута рука, тем строже локоть держится на высоте плеча (как в stations.mjs, «тяга к лицу»)
  const kept = (h, p, u) => [at(h.hold, p, 3000), elbowTo(h, pole(u), lerp(160, 20, Math.min(1, u * 3))), (h.elbow.y - h.shoulder.y - 0.014) * 300 * Math.min(1, u * 3)], like = (a, w, k) => ['supination', 'deviation', 'hand'].map((m) => (a[m] - w[m]) * k);
  const flat = (h) => go(h).dot(h.palm) * 25, want = [{ supination: -120, deviation: 20, hand: -4 }, { supination: -140, deviation: 12, hand: -4 }], wrist = [];
  const settle = (u) => { const a = b.arm.r; wrist[u] = { supination: a.supination, deviation: a.deviation, hand: a.hand }; };
  b.aimAt('r', s0.clone().addScaledVector(far.clone().sub(s0).normalize(), span(24)), pole(0), -30);
  let e;
  for (let i = 0; i < 4; i++) { const q = far.clone(); e = b.reach('r', (h, [d]) => [kept(h, q.copy(far).addScaledVector(way, d), 0), flat(h), like(h.a, want[0], 0.15), (h.a.elbow - 8) * 3], { extra: [[0, -0.3, 0.3]], iters: 150 }); far.addScaledVector(way, e.extra[0]); }
  settle(0);
  log(`руки вытянуты: рукоять ${far.toArray().map(cm).join(' ')}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  const path = (v) => far.clone().lerp(near, v);
  for (let k = 1; k <= 20; k++) { const v = k / 20; girdle(v); e = b.reach('r', (h) => [kept(h, path(v), v), like(h.a, want[k > 10 ? 1 : 0], 0.3)]); }
  e = b.reach('r', (h) => [kept(h, near, 1), flat(h), like(h.a, want[1], 0.15)], { iters: 150 });
  settle(1);
  const place = (v, iters = 40) => { girdle(v); const w = Object.fromEntries(Object.keys(wrist[0]).map((m) => [m, lerp(wrist[0][m], wrist[1][m], v)])); e = b.reach('r', (h) => [kept(h, path(v), v), like(h.a, w, 3)], { iters }); b.mirror('r', ['arm']); return { at: { r: path(v) }, e }; };
  const N = 32, table = [[1, 0]];
  place(1, 100);
  for (let i = N - 1, was = b.arm.r.elbow; i >= 0; i--) { place(i / N); table.unshift([i / N, table[0][1] - far.distanceTo(near) / N / 0.3 - Math.abs(b.arm.r.elbow - was) / 60]); was = b.arm.r.elbow; }
  const share = (w) => { const c = lerp(table[0][1], 0, w), i = Math.max(1, table.findIndex(([, x]) => x >= c - 1e-9)), [v0, c0] = table[i - 1], [v1, c1] = table[i]; return lerp(v0, v1, Math.min(1, Math.max(0, (c - c0) / (c1 - c0)))); };
  for (let k = 0; k <= N; k++) place(k / N);
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r', pose: (u) => place(share(u)),
    gear: (frames, tracks) => [{ kind: 'post', x: 0, z: anchor[1], r, height: 2 }, strip(frames, tracks, { over: [{ fist: 'r' }, { at: [0, anchor[0], anchor[1]], r }, { fist: 'l' }], width: 0.045, thick: 0.0045, tight: 1.06 }, log)],
  });
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { for (let i = 0; i < 3; i++) place(share(u)); const h = b.hand('r'); log(`${u}: кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, перегиб ленты ${deg(go(h).angleTo(h.dir.clone().negate())).toFixed(0)}°, ошибка ${e.error.toFixed(1)}, ${b.text()}`); }
  return res;
}
