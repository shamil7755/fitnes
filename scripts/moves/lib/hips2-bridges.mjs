// Мостики пакета hips2: лопатки на фитболе, который катится под спиной, лента рамы через таз, гантель на одном бедре, удержание с дыханием.
import * as THREE from 'three';
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, X, Y, cm, toLine } from './body.mjs';
import { bend, bisect, mix, onBlades, say, seatGap } from './bridges-floor.mjs';
import { cycle } from './cycle.mjs';
import { root } from './solve.mjs';

/** Плавно по узлам: v — значения через равные доли пути, k — 0…1. */
export function through(v, k) {
  const n = v.length - 1, x = Math.min(n - 1e-9, Math.max(0, k * n)), i = Math.floor(x), t = x - i, a = v[Math.max(0, i - 1)], b = v[i], c = v[i + 1], d = v[Math.min(n, i + 2)];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/**
 * Хип-траст, в котором верх спины лежит на фитболе. Мяч радиуса r сплющен у пола на flat, спина вдавлена в него на press. Он катится без проскальзывания и по полу, и по спине:
 * roll — какую долю поворота корпуса повторяет мяч (0 — стоит, спина перекатывается по нему; 1 — приклеен к спине и катится вместе с ней).
 * spot — на какой высоте у стоящего человека место спины, лежащее на мяче наверху, м; bottom — ягодицы над полом внизу, м. feet — { x, yaw }: место стоп выбирается само, голени наверху отвесны.
 */
export function onBall(fig, log, b, { r, flat, press = 0.022, roll = 0.45, spot = 1.23, feet, bottom, spine = [0, 0, 0, 1, 2], neck = [3, 8], girdle, ...rest }) {
  const back = b.patch('спина на мяче', /^(spine_0[2345]|scapula|clavicle)/, (p, n) => n[2] < -0.1 && p[1] > 0.96 && p[1] < 1.44 && Math.abs(p[0]) < 0.2), seat = b.patch('hips', /^(pelvis|thigh|spine_01)/, (p, n) => n[2] < -0.2 && p[1] > 0.74 && p[1] < 1.0);
  const bone = b.id('spine_04'), yc = r - flat, stand = { ...feet, z: 0.9 };
  let skin = 0;
  for (const i of back.ids) if (Math.abs(fig.rest.P[i * 3 + 1] - spot) < 0.012) skin = Math.min(skin, fig.rest.P[i * 3 + 2]);
  const inv = fig.pose({}).world[bone].clone().invert(), first = V(0, spot, skin).applyMatrix4(inv), ahead = V(0, 0, 1).transformDirection(inv);
  for (const s of SIDES) Object.assign(b.arm[s], girdle);
  const shape = (tilt, u) => { b.pitch = -90 - tilt; b.spine = { flexion: spine }; b.neck = { flexion: lerp(neck[0], neck[1], u) }; };
  /** Где спина глубже всего в мяче: середина пятна касания (в плоскости симметрии) и самая малая дальность кожи от середины мяча. */
  const touch = (C) => {
    const P = b.surface(back);
    let near = Infinity, w = 0;
    for (let i = 0; i < P.length; i += 3) near = Math.min(near, Math.hypot(P[i], P[i + 1] - C.y, P[i + 2] - C.z));
    const n = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i], P[i + 1] - C.y, P[i + 2] - C.z), k = Math.max(0, near + 0.02 - d) ** 2; n.y += (P[i + 1] - C.y) * k; n.z += (P[i + 2] - C.z) * k; w += k; }
    return { near, n: n.divideScalar(w).normalize() };
  };
  const settle = (C) => { let t; for (let i = 0; i < 6; i++) { t = touch(C); const g = t.near - (r - press); if (Math.abs(g) < 1e-5) break; b.shift.addScaledVector(t.n, -g); } return t.n; };
  const put = (own, p) => { const was = own.clone().applyMatrix4(b.world()[bone]); b.shift.add(p).sub(was); };
  const step = () => SIDES.map((s) => b.step(s, { pole: V(s === 'r' ? -0.12 : 0.12, 1, 0.5), ...stand }));
  // наверху: плечи, таз и колени на одной линии, голени отвесны
  const C0 = V(0, yc, 0), high = (tilt) => {
    shape(tilt, 1); b.shift.set(0, 0, 0);
    put(first, C0.clone().addScaledVector(ahead.clone().transformDirection(b.world()[bone]).setX(0).normalize(), r - press));
    const n = settle(C0); step();
    return n;
  };
  let top = 0;
  for (let i = 0; i < 6; i++) { top = bisect((t) => { high(t); return -bend(b); }, -30, 25); high(top); stand.z += b.joint('shin_r').z - b.joint('foot_r').z; }
  let n = high(top), C = C0.clone(), spin = 0, tilt = top;
  // вниз: маленькими шагами точка спины, которой она касается мяча, едет вместе с его поверхностью
  const H = 1.25, way = [{ y: b.shift.y, z: b.shift.z, c: 0, spin: 0 }];
  let low = null;
  for (let i = 0; i < 60; i++) {
    const p = C.clone().addScaledVector(n, r - press), own = p.clone().applyMatrix4(b.world()[bone].clone().invert()), a = rad(H) * roll;
    const D = C.clone().add(V(0, 0, a * yc)), to = p.sub(C).applyAxisAngle(X, a).add(D);
    tilt -= H; spin += a; C = D;
    shape(tilt, Math.max(0, 1 - (i + 1) / 40)); put(own, to); n = settle(C); step();
    way.push({ y: b.shift.y, z: b.shift.z, c: C.z, spin });
    if (b.gap(seat, Y, 0) < bottom) { low = tilt; break; }
  }
  if (low === null) throw new Error('таз не опустился');
  // шея и мелкие правки: ещё раз по найденным местам, уже с плавной долей пути
  const N = way.length - 1, col = (k) => way.map((w) => w[k]), Ys = col('y'), Zs = col('z'), Cs = col('c'), Ss = col('spin');
  const pose = (u) => {
    const k = 1 - u;
    shape(lerp(top, low, k), u);
    b.shift.set(0, through(Ys, k), through(Zs, k)); C.set(0, yc, through(Cs, k));
    const dir = settle(C), legs = step();
    return { legs, dir, ball: [0, round(yc), round(C.z), round(through(Ss, k), 1e5)] };
  };
  for (const u of [1, 0.75, 0.5, 0.25, 0]) {
    const { legs, dir, ball } = pose(u), at = C.clone().addScaledVector(dir, r - press).applyMatrix4(b.world()[bone].clone().invert()).applyMatrix4(fig.pose({}).world[bone]);
    log(`${u}: корпус ${lerp(low, top, u).toFixed(1)}°, излом ${bend(b).toFixed(1)}°, мяч z ${cm(ball[2])} (повернулся на ${deg(ball[3]).toFixed(0)}°), касается спины на высоте ${cm(at.y)}, колени ${legs[0].knee.toFixed(0)}° (не достаёт ${legs[0].miss.toFixed(1)}), таз ${say(b.hips())}, плечо ${say(b.joint('upper_arm_r'))}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, ягодицы над полом ${cm(b.gap(seat, Y, 0))}, до мяча ${cm(clear(b, seat, C) - r)}`);
  }
  log(`шагов ${N}, мяч прокатился на ${cm(Cs[N])} см`);
  return cycle(b, log, { ...rest, pose: (u) => ({ tracks: { ball: pose(u).ball } }), gear: (...a) => [{ kind: 'ball', r, flat }, ...(rest.gear?.(...a) ?? [])] });
}
/** Самое малое расстояние от участка до точки, м. */
const clear = (b, part, c) => { const P = b.surface(part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m; };

/**
 * Гантель поперёк в сгибе правого бедра, правая рука держит её за рукоять. x — середина гантели (минус — вправо), size — [радиус головы, половина длины]; yaw — на сколько ° наружная голова ближе к колену.
 * thigh — насколько она выталкивается вдоль бедра, а не живота (как в onLap); reach(c, axis, pole, first) ставит руку: axis — от внутренней головы к наружной. Возвращает hands(b, u) → { at, tracks }.
 */
export function bellOnHip(b, { x, size: [r, half], sink = 0.001, thigh = 0.5, yaw = 0, poles, reach }) {
  const lap = b.patch('бедро под гантелью', /^(pelvis|spine|thigh(_ease\d)?_r)/, (p, n) => n[2] > -0.1 && p[1] > 0.55 && p[1] < 1.3 && p[0] < 0.06);
  let first = true;
  return (_, u) => {
    const q = b.turn(), leg = b.joint('shin_r').sub(b.joint('thigh_r')).setX(0).normalize(), n = V(0, 0, 1).applyQuaternion(q).multiplyScalar(1 - thigh).addScaledVector(V(0, leg.z, -leg.y), thigh).normalize();
    const c = b.hips().setX(x).addScaledVector(n, 0.3), P = b.surface(lap), axis = X.clone().negate().applyAxisAngle(n, rad(yaw));
    for (let i = 0; i < 30; i++) { const { gap } = toLine(P, c.clone().addScaledVector(axis, -half), c.clone().addScaledVector(axis, half)); c.addScaledVector(n, -(gap - r + sink) * 0.9); if (Math.abs(gap - r + sink) < 1e-4) break; }
    reach(c, axis, poles[0].clone().lerp(poles[1], u), first);
    first = false;
    const side = axis.clone().negate(), turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, n, side.clone().cross(n))); // грань головы лежит на теле
    return { at: { r: c }, tracks: { bell: [...c.toArray().map((v) => round(v)), ...turn.toArray().map((v) => round(v, 1e5))] } };
  };
}

// ---------- лента через таз ----------
const ANGLES = 24;
function hullOf(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
function toHull(h, dx, dz) {
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-12) continue;
    const t = (a[0] * ez - a[1] * ex) / d, u = (a[0] * dz - a[1] * dx) / d;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) return t;
  }
  return 0;
}
/**
 * Место для ленты поперёк таза (как ring в bands-ring.mjs, но вокруг корпуса): above — середина ленты над тазобедренными суставами вдоль корпуса, м; reach — на сколько вверх и вниз снята кожа.
 * front — на сколько ось сечения сдвинута к животу, м: лента огибает таз с той стороны, где ось выше её концов. poses — позы, из которых берётся самое широкое сечение: ставит их тот, кто вызывает.
 * Возвращает layer(grow) для strap: grow — насколько слой лежит над кожей, м.
 */
export function belt(b, { above, front = 0.06, reach = 0.036, rows = 7, poses }) {
  const { fig } = b, id = b.id('pelvis'), step = (reach * 2) / (rows - 1), rest = fig.pose({}).world, y0 = (fig.joint(rest, 'thigh_r').y + fig.joint(rest, 'thigh_l').y) / 2 + above, z0 = fig.joint(rest, 'thigh_r').z + front;
  const part = b.patch('пояс ' + above, /^(pelvis|spine_0[12]|thigh(_ease\d)?_[rl])/, (p) => Math.abs(p[1] - y0) < reach + 0.05 && Math.abs(p[0]) < 0.24);
  const at = new Int32Array(fig.count).fill(-1), faces = [];
  part.ids.forEach((v, i) => { at[v] = i; });
  for (let i = 0; i < fig.index.length; i += 3) { const t = [0, 1, 2].map((k) => at[fig.index[i + k]]); if (t.every((k) => k >= 0)) faces.push(...t); }
  const local = rest[id].clone().invert().multiply(new THREE.Matrix4().makeTranslation(0, y0, z0)), frame = () => b.world()[id].clone().multiply(local);
  const cut = () => {
    const P = b.surface(part), inv = frame().invert(), q = new Float32Array(P.length), v = V(0, 0, 0);
    for (let i = 0; i < P.length; i += 3) v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv).toArray(q, i);
    return Array.from({ length: rows }, (_, k) => {
      const h = (k - (rows - 1) / 2) * step, pts = [];
      for (let i = 0; i < faces.length; i += 3) for (let e = 0; e < 3; e++) {
        const a = faces[i + e] * 3, c = faces[i + ((e + 1) % 3)] * 3, ya = q[a + 1] - h, yc = q[c + 1] - h;
        if (ya < 0 === yc < 0) continue;
        const t = ya / (ya - yc);
        pts.push([q[a] + (q[c] - q[a]) * t, q[a + 2] + (q[c + 2] - q[a + 2]) * t]);
      }
      const hull = hullOf(pts);
      return Array.from({ length: ANGLES }, (_, i) => { const a = (i / ANGLES) * Math.PI * 2; return toHull(hull, Math.sin(a), Math.cos(a)) * 1000; });
    });
  };
  const all = poses.map((set) => { set(); return cut(); }), r = all[0].map((row, i) => row.map((_, j) => round(Math.max(...all.map((c) => c[i][j])), 10)));
  const layer = (grow) => ({
    skin: { r: r.map((row) => row.map((v) => round(v + grow * 1000, 10))), step: round(step) },
    pose() { const p = V(0, 0, 0), q = new THREE.Quaternion(); frame().decompose(p, q, V(0, 0, 0)); return [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))]; },
    drift() { const now = cut(), d = now.slice(1, -1).flatMap((row, i) => row.map((v, j) => v - r[i + 1][j])); return [Math.min(...d), Math.max(...d)]; },
  });
  return { layer, spread: all.map((c) => c[3].map((v, j) => v - r[3][j])) };
}

/**
 * Мостик с удержанием: медленный подъём, неподвижная поза, выход. air(t) — дыхание, 0…1: грудь чуть раскрывается, таз едва заметно покачивается.
 * more — на сколько ° таз выше прямой линии «плечи — колени».
 */
export function heldBridge(fig, log, b, { legs, spine = [[0, 0, 0, 0, 0], [0, 0, 0, 2, 3]], roll = [1.5, 1.5, 1.2, 0.8, 0], more = 0, bottom = -0.004, hands, air, ...rest }) {
  const put = onBlades(b), of = (u, a) => mix(spine[0], spine[1], u).map((v, i) => v + roll[i] * 4 * u * (1 - u) - [0, 0, 0.4, 1.1, 1.1][i] * a);
  let low = 0, top = 22, last;
  const lay = (tilt, u, a = 0) => { last = put(tilt - 0.5 * a, of(u, a), () => legs(u)); };
  for (let i = 0; i < 3; i++) {
    top = root((t) => { lay(t, 1); return bend(b) + more; }, top, top + 2, 1e-3); hands(b, 1);
    low = bisect((t) => { lay(t, 0); return seatGap(b) - bottom; }, -14, 22); hands(b, 0);
  }
  for (const [name, tilt, u, a] of [['внизу', low, 0, 0], ['наверху', top, 1, 0], ['на вдохе', top, 1, 1]]) { lay(tilt, u, a); hands(b, u); log(`${name}: корпус ${tilt.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав, излом ${bend(b).toFixed(1)}°, колени ${JSON.stringify(last, (k, v) => (typeof v === 'number' ? round(v, 10) : v))}, таз ${say(b.hips())}, колено ${say(b.joint('shin_r'))}, голеностоп ${say(b.joint('foot_r'))}, грудь ${say(b.joint('spine_05'))}, ${b.text()}`); }
  return cycle(b, log, { ...rest, pose: (u, t) => { lay(lerp(low, top, u), u, air(t)); return hands(b, u) ?? {}; } });
}
