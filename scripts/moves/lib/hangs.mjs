// Вис на прямых руках: кисти стоят на перекладине, поза корпуса и ног задана, тело само опускается на длину рук, центр тяжести — под перекладиной.
import * as THREE from 'three';
import { V, lerp, round } from './kit.mjs';
import { Body, SIDES, along, at, cm, elbowTo, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { OVER } from './hang.mjs';

/** Плечи поднимаются из-за подбородка: у каждого угла — [при u = 0, при u = 1]. */
export const girdle = (b, u, { protraction = [4, 0], elevation = [6, 1] }) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...protraction, u), elevation: lerp(...elevation, u) }); };

/**
 * posture(b, u) — поза (всё, кроме рук и места); straight — сгиб локтя, °; load(b) — грузы для центра тяжести.
 * Возвращает { b, P, place }: place(u, раз, шагов) ставит тело целиком.
 */
export function hanging(fig, { hold, bar, half, straight = 7, pole = V(-1, 0, 0.25), posture, load = () => [], lim = [-40, 40] }) {
  const b = new Body(fig, hold), P = V(-half, bar, 0);
  const place = (u, times = 3, iters = 30) => {
    posture(b, u);
    let r;
    const hang = () => { // на сколько рука не достаёт до перекладины, на столько тело выше или ниже
      const q = P.clone();
      r = b.reach('r', (h, [d]) => [at(h.hold, q.setY(P.y + d)), along(h.dir, OVER), elbowTo(h, pole, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters, lim: { hand: lim } });
      b.mirror('r', ['arm']);
      b.shift.y -= r.extra[0];
    };
    for (let i = 0; i < times; i++) { hang(); b.shift.z -= b.com(load(b)).z; }
    hang();
    return r;
  };
  posture(b, 0);
  b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m: V(1, 0, 0), bend: 8, twist: 0 });
  b.mirror('r', ['arm']);
  b.shift.y = bar - 0.59 - b.joint('upper_arm_r').y;
  return { b, P, place };
}

/** Повтор в таком висе. start — с какого u начинается цикл; note(b) — что ещё написать в журнал. */
export function hangCycle({ b, P, place }, log, { rhythm, levels, gear, note = () => '', tracks }) {
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const r = place(u, 5, 100), h = b.hand('r');
    log(`${u}: плечи ${xyz(h.shoulder)}, таз ${xyz(b.hips())}, стопы ${xyz(b.joint('foot_r'))}, центр тяжести z ${cm(b.com().z)} см, ошибка ${r.error.toFixed(1)}, ладонь мимо на ${(1000 * h.hold.distanceTo(P)).toFixed(2)} мм, ${b.text()} ${note(b, u)}`);
  }
  if (rhythm.u(0) < 0.5) for (let u = 0.8; u > -0.01; u -= 0.2) place(Math.max(0, u), 3, 60);
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { place(u); return { at: { r: P }, ...(tracks ? { tracks: tracks(b, u) } : {}) }; } });
}

/** Выпуклая оболочка точек [x, z] и расстояние от нуля до неё под углом a (от z к x). */
function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const side = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...side(p), ...side(p.reverse())];
  return (a) => {
    const dx = Math.sin(a), dz = Math.cos(a);
    for (let i = 0; i < h.length; i++) {
      const [ax, az] = h[i], [bx, bz] = h[(i + 1) % h.length], ex = bx - ax, ez = bz - az, d = dx * ez - dz * ex, t = (ax * ez - az * ex) / d, u = (ax * dz - az * dx) / d;
      if (Math.abs(d) > 1e-12 && t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return t;
    }
    return 0;
  };
}

/**
 * Пояс на тазе с блином на цепи (снаряд dipbelt). y — высота середины пояса у стоящей фигуры, wide — его ширина, half — кольца от середины, drop — длина цепи.
 * tracks() — пояс и цепь в нынешней позе: блин висит отвесно или лежит на бёдрах; mass() — груз для центра тяжести.
 */
export function dipBelt(b, { y = 0.99, wide = 0.066, thick = 0.007, half = 0.05, drop = 0.33, kg = 10, disc = [0.1625, 0.03], rows = 5 }, log) {
  const { fig } = b, rest = fig.pose({}).world, id = b.id('spine_01'), step = wide / (rows - 1), n = 48;
  const part = b.patch('belt', /^(pelvis|spine_0[1-4]|thigh)/, (p) => Math.abs(p[1] - y) < wide), P = fig.surface(rest, part).P;
  const zs = [], near = [];
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y) < 0.02) zs.push(P[i + 2]);
  const mid = V(0, y, (Math.min(...zs) + Math.max(...zs)) / 2);
  for (let k = 0; k < rows; k++) { // сечение — по точкам кожи рядом с этой высотой
    const pts = [];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1] - y - (k - (rows - 1) / 2) * step) < 0.011) pts.push([P[i], P[i + 2] - mid.z]);
    near.push(hull(pts));
  }
  // пояс жёсткий: по высоте — прямая полоса, вокруг — плавная; там, где тело выступает, он от него отходит
  const raw = near.map((r) => Array.from({ length: n }, (_, j) => r((j / n) * 2 * Math.PI))), centre = (rows - 1) / 2, w2 = raw.reduce((q, _, i) => q + (i - centre) ** 2, 0);
  const calm = (l, k = 3) => { let v = l; for (let t = 0; t < k; t++) v = v.map((x, j) => (v[(j + n - 1) % n] + 2 * x + v[(j + 1) % n]) / 4); return v; };
  const base = calm(raw[0].map((_, j) => raw.reduce((q, r) => q + r[j], 0) / rows)), slope = calm(raw[0].map((_, j) => raw.reduce((q, r, i) => q + (i - centre) * r[j], 0) / w2), 6);
  const lack = base.map((v, j) => Math.max(0, ...raw.map((r, i) => r[j] - v - slope[j] * (i - centre)))), lift = calm(lack.map((_, j) => Math.max(...[-2, -1, 0, 1, 2].map((d) => lack[(j + d + n) % n]))), 2);
  const skin = raw.map((_, i) => base.map((v, j) => round((v + slope[j] * (i - centre) + lift[j] + 0.002) * 1000, 10)));
  const local = rest[id].clone().invert().multiply(new THREE.Matrix4().makeTranslation(mid));
  // кольца — перед поясом: не дальше от него, чем нужно, чтобы цепь прошла мимо живота
  const ahead = (x) => { const a = Math.atan2(x, 0.11); return (skin[1][Math.round((a / 2 / Math.PI) * n)] / 1000) * Math.cos(a); }, front = V(half, -0.004, (ahead(0) + ahead(half)) / 2 + thick + 0.008);
  const thighs = b.patch('laps', /^(pelvis|thigh|spine_01)/, (p, k) => k[2] > -0.2 && p[1] < y);
  const where = (world = b.world()) => {
    const m = world[id].clone().multiply(local), p = V(0, front.y, front.z).applyMatrix4(m), S = fig.surface(world, thighs).P, [R, w] = disc, back = w / 2 + 0.014, v = V(0, 0, 0);
    // самый малый угол от отвеса, при котором блин и цепь не заходят в бёдра
    const free = (a) => {
      const q = spin(X1, -a).invert();
      let gap = Infinity;
      for (let i = 0; i < S.length; i += 3) {
        v.set(S[i], S[i + 1], S[i + 2]).sub(p).applyQuaternion(q);
        const y = -v.y, rim = drop + 0.02 - R;
        if (Math.hypot(v.x, v.y + drop + 0.02) < R + 0.004) gap = Math.min(gap, -back - v.z);
        else if (Math.abs(v.x) < half + 0.01 && y > 0.035 && y < rim) gap = Math.min(gap, -0.005 - (back - 0.005) * (y / rim) - v.z); // задняя ветвь цепи отходит от кольца к задней стороне блина
      }
      return gap;
    };
    let lo = 0, hi = 45;
    if (free(0) >= 0) hi = 0; else for (let i = 0; i < 14; i++) { const a = (lo + hi) / 2; if (free(a) >= 0) hi = a; else lo = a; }
    return { m, p, q: spin(X1, -hi), a: hi };
  };
  const seven = (p, q) => [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))];
  log?.(`живот впереди пояса у колец на ${((ahead(0) - ahead(half)) * 1000).toFixed(0)} мм; пояс: перед ${cm(front.z)} см от середины, цепь ${cm(drop)} см`);
  return {
    where,
    tracks() { const { m, p, q } = where(), o = V(0, 0, 0), r = new THREE.Quaternion(); m.decompose(o, r, V(0, 0, 0)); return { belt: seven(o, r), hang: seven(p, q) }; },
    load() { const { p, q } = where(); return [[kg / 75, V(0, -drop - 0.02, 0).applyQuaternion(q).add(p)]]; },
    gear: { kind: 'dipbelt', kg, skin, step: round(step), thick, half, drop },
  };
}
const X1 = V(1, 0, 0);

