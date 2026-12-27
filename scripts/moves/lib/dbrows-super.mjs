// Суперсет: тяга гантелей лёжа грудью на спинке скамьи, потом человек садится прямо верхом на сиденье и с теми же гантелями пожимает плечами.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo } from './body.mjs';
import { sit } from './base.mjs';
import { cycle } from './cycle.mjs';
import { KNURL, dumbbells } from './elbow.mjs';
import { axisOf } from './row.mjs';
import { Girdle } from './traps-shrug.mjs';
import { held } from './cablats1.mjs';

const clamp = (v) => Math.min(1, Math.max(0, v));
/** Плавная кривая через точки в моменты knots (0…1). */
const through = (knots, pts) => {
  const f = ['x', 'y', 'z'].map((e) => spline(knots, pts.map((p) => p[e])));
  return (t) => V(...f.map((g) => g(t)));
};
/** Кубический сплайн с остановкой на концах. */
function spline(x, y) {
  const n = x.length, a = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  a[0][0] = 1; a[n - 1][n - 1] = 1; // производные на концах — нули
  for (let i = 1; i < n - 1; i++) { const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i]; a[i][i - 1] = 1 / h0; a[i][i] = 2 * (1 / h0 + 1 / h1); a[i][i + 1] = 1 / h1; a[i][n] = 3 * ((y[i] - y[i - 1]) / h0 ** 2 + (y[i + 1] - y[i]) / h1 ** 2); }
  for (let i = 0; i < n; i++) { const p = a[i][i]; for (let j = i; j <= n; j++) a[i][j] /= p; for (let k = 0; k < n; k++) if (k !== i && a[k][i]) { const m = a[k][i]; for (let j = i; j <= n; j++) a[k][j] -= m * a[i][j]; } }
  const d = a.map((r) => r[n]);
  return (t) => { let i = 0; while (i < n - 2 && t > x[i + 1]) i++; const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * d[i] + (3 * s2 - 2 * s3) * y[i + 1] + (s3 - s2) * h * d[i + 1]; };
}

/**
 * bench — размеры скамьи (как у curlincline), lie и up — корпус лёжа и сидя: { lean, spine, neck, z — таз вдоль сиденья, knee — куда смотрят колени, ° наружу }; feet — стопы, они не двигаются.
 * row — рукоять у пояса: [от середины, место от плеч до таза, вверх, вперёд]; side — где гантели, когда человек сидит: [от середины, от плеча вперёд]; over — точки, через которые гантели переносятся над бёдрами.
 * times — отрезки, с.
 */
export function rowThenShrug(fig, log, { bench, kg = 12, lie, up, feet, hang = [0.215, 0], row: [xr, kr, yr, zr], side, over, times, low, high, levels, sink = 0.012 }) {
  const b = new Girdle(fig, held(fig, log, KNURL, 6)), ids = Object.keys(times), M = 10;
  // ---------- корпус: q — от «лежит грудью на спинке» (0) до «сидит прямо» (1) ----------
  const mix = (a, c, q) => a.map((v, i) => lerp(v, c[i], q)), legs = (q) => { const a = rad(lerp(lie.knee, up.knee, q)), pole = V(-Math.sin(a), 0, Math.cos(a)); return SIDES.map((s) => b.step(s, { ...feet, pole: s === 'r' ? pole : V(-pole.x, 0, pole.z) })); };
  const shape = (q) => { b.pitch = lerp(lie.lean, up.lean, q); b.spine = { flexion: mix(lie.spine, up.spine, q) }; b.neck = { flexion: mix(lie.neck, up.neck, q) }; };
  const seat = [];
  for (let i = 0; i <= M; i++) {
    const q = i / M, z = lerp(lie.z, up.z, q);
    shape(q);
    sit(b, { top: bench.top, z, lean: b.pitch, spine: b.spine.flexion, neck: b.neck.flexion, feet, seat: [z - 0.2, z + 0.1] }, i === 0 || i === M ? log : null);
    seat.push(b.hips().y);
  }
  const hipY = (q) => { const f = clamp(q) * M, i = Math.min(M - 1, Math.floor(f)); return lerp(seat[i], seat[i + 1], f - i); };
  const body = (q) => { shape(q); b.hipsAt(V(0, hipY(q), lerp(lie.z, up.z, q))); return legs(q); };
  // спинка подводится к груди лежащего
  body(0);
  const a = rad(bench.tilt), P = b.surface(b.patch('front', /^(spine|clavicle|pelvis)/, (p, n) => n[2] > 0.2 && Math.abs(p[0]) < bench.width / 2 - 0.01)), top = bench.top + bench.back * Math.sin(a);
  let hinge = -Infinity;
  const touch = [];
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] > bench.top + 0.05 && P[i + 1] < top) { const z = P[i + 2] - (P[i + 1] - bench.top) / Math.tan(a); touch.push([z, P[i + 1]]); hinge = Math.max(hinge, z); }
  hinge = round(hinge - sink);
  const near = touch.filter(([z]) => z > hinge).map(([, y]) => y);
  log(`скамья: сгиб z ${cm(hinge)}, верх спинки ${cm(top)} z ${cm(hinge + bench.back * Math.cos(a))}; грудь касается на высоте ${cm(Math.min(...near))}…${cm(Math.max(...near))} см; колени ${legs(0).map((l) => l.knee.toFixed(0)).join('/')}° z ${cm(b.joint('shin_r').z)} x ${cm(b.joint('shin_r').x)}`);
  // ---------- время ----------
  const span = {}; let total = 0;
  for (const id of ids) { span[id] = [total, total + times[id]]; total += times[id]; }
  const part = (id, t) => clamp((t - span[id][0]) / (span[id][1] - span[id][0])), ease = (id, t) => s5(part(id, t));
  // доли: v — тяга, q — корпус, h — плечи вверх
  const state = (t0) => { const t = ((t0 % total) + total) % total, id = ids.find((k) => t < span[k][1]) ?? ids.at(-1); return { t, id, v: id === 'top' ? 1 : id === 'up' ? ease('up', t) : id === 'down' ? 1 - ease('down', t) : 0, q: id === 'sit' ? ease('sit', t) : id === 'lie' ? 1 - ease('lie', t) : ['shrug', 'hold', 'drop'].includes(id) ? 1 : 0, h: id === 'shrug' ? ease('shrug', t) : id === 'hold' ? 1 : id === 'drop' ? 1 - ease('drop', t) : 0 }; };
  // ---------- рукоять ----------
  const girdle = (v, q, h) => { for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(lerp(12, -14, v), lerp(low.protraction, high.protraction, h), q), elevation: lerp(lerp(2, -4, v), lerp(low.elevation, high.elevation, h), q), upward: lerp(0, lerp(low.upward, high.upward, h), q) }); };
  const LEN = 0.573; // от плеча до рукояти, когда рука почти прямая
  girdle(1, 0, 0); body(0);
  const T = axisOf(b), c = T.point(kr), near1 = V(-xr, c.y + yr, c.z + zr);
  girdle(0, 0, 0);
  const s0 = b.joint('upper_arm_r'), far = V(-hang[0], 0, s0.z + hang[1]); far.y = s0.y - Math.sqrt(LEN ** 2 - (far.x - s0.x) ** 2 - (far.z - s0.z) ** 2);
  const mid = V(-(hang[0] + xr) / 2, lerp(far.y, near1.y, 0.6), far.z - 0.02);
  girdle(0, 1, 0); body(1);
  const s1 = b.joint('upper_arm_r'), hung = (sh) => { const p = V(-side[0], 0, sh.z + side[1]); p.y = sh.y - Math.sqrt(LEN ** 2 - (p.x - s1.x) ** 2 - side[1] ** 2); return p; }, low1 = hung(s1);
  girdle(0, 1, 1); const high1 = low1.clone().add(b.joint('upper_arm_r').sub(s1));
  log(`тяга: внизу ${far.toArray().map(cm).join(' ')}, у пояса ${near1.toArray().map(cm).join(' ')}; сидя: внизу ${low1.toArray().map(cm).join(' ')}, плечи вверх на ${cm(high1.y - low1.y)} см`);
  const knots = [0, ...over.map((o) => o[0]), 1], carry = through(knots, [far, ...over.map((o) => V(-o[1], o[2], o[3])), low1]);
  const poles = [V(-0.2, 0, -1), V(-0.25, 1, -0.5), V(-0.7, 0.15, -1), V(-0.35, 0, -1)];
  const goal = ({ id, v, q, h, t }) => {
    if (id === 'sit' || id === 'lie') { const w = q, m = Math.sin(Math.PI * w); return { p: carry(w), pole: poles[0].clone().lerp(poles[3], w).lerp(poles[2], m) }; }
    if (q === 1) return { p: low1.clone().lerp(high1, h), pole: poles[3] };
    return { p: far.clone().multiplyScalar((1 - v) ** 2).addScaledVector(mid, 2 * v * (1 - v)).addScaledVector(near1, v * v), pole: poles[0].clone().lerp(poles[1], v), t };
  };
  /** Сидя передний конец гантели чуть наружу, вдоль бедра; пока её переносят в согнутой руке, рукоять стоит поперёк предплечья, и запястье остаётся прямым. */
  const axis = (q, h) => { const d = V(lerp(0.05, 0.2, q), 0, -1).normalize(), f = h.wrist.clone().sub(h.elbow).normalize(); return d.addScaledVector(f, -d.dot(f) * Math.sqrt(Math.sin(Math.PI * q))).normalize(); };
  let worst = 0, miss = 0, when = '';
  const place = (s, iters = 40) => {
    girdle(s.v, s.q, s.h);
    const l = body(s.q), { p, pole } = goal(s), r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis(s.q, h)), elbowTo(h, pole, 160)], { iters, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    if (r.error > worst) { worst = r.error; const sh = b.joint('upper_arm_r'); when = ` (${s.id} ${(s.t ?? 0).toFixed(1)} с, корпус ${s.q.toFixed(2)}, рука ${cm(p.distanceTo(sh))} см, ${b.text()})`; }
    miss = Math.max(miss, ...l.map((e) => e.miss));
    return { p, r };
  };
  girdle(0, 0, 0); body(0);
  b.aimAt('r', far.clone().add(V(0, 0.09, 0)), poles[0], 0);
  const say = (name, s) => { for (let i = 0; i < 3; i++) place(s, 100); const h = b.hand('r'); log(`${name}: рукоять ${h.hold.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, ${b.text()}`); };
  say('лёжа, руки вниз', { id: 'touch', v: 0, q: 0, h: 0 });
  for (let i = 1; i <= 12; i++) place({ id: 'up', v: i / 12, q: 0, h: 0 }, 60);
  say('лёжа, у пояса', { id: 'top', v: 1, q: 0, h: 0 });
  for (let i = 11; i >= 0; i--) place({ id: 'up', v: i / 12, q: 0, h: 0 }, 60);
  for (let i = 1; i <= 16; i++) place({ id: 'sit', v: 0, q: i / 16, h: 0 }, 60);
  say('сидя, плечи внизу', { id: 'drop', v: 0, q: 1, h: 0 });
  worst = 0; miss = 0;
  const t0 = span.top?.[0] ?? 0;
  for (let i = 0; i < Math.round(total * 15); i++) place(state(t0 + i / 15));
  worst = 0; miss = 0;
  const rhythm = { total: round(total), phases: ids.map((id) => ({ id, from: round(span[id][0]), to: round(span[id][1]) })), u: (t) => state(t).v };
  const res = cycle(b, log, { rhythm, levels, grips: 'r', pose: (_, t) => ({ at: { r: place(state(t)).p } }), gear: (frames) => [...dumbbells(kg)(b, frames), { ...bench, kind: 'curlincline', z: -hinge, turned: true }] });
  log(`суперсет: ошибка до ${worst.toFixed(1)}${when}, нога не достаёт до ${miss.toFixed(1)} мм, ${total.toFixed(1)} с`);
  return res;
}
