// Пилатес, подготовка к отжиманию: из стойки скрутиться вниз, ладонями дойти до упора, узко отжаться, вернуться шагами и раскрутиться вверх.
import { V, lerp, rad, s5, tempo } from './kit.mjs';
import { SIDES, X, cm, flip, flipQ, spin, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { planted } from './hands.mjs';
import { tiptoe } from './prone.mjs';
import { MAT, Y, openHand, setup, span } from './pushups.mjs';
import { minimize, root } from './solve.mjs';

const part = (k, a, b) => s5(Math.min(1, Math.max(0, (k - a) / (b - a))));
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** Пальцы между двумя кистями. */
const blend = (A, B, k) => Object.fromEntries(Object.keys(A).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(A[n]), ...Object.keys(B[n] ?? {})])].map((a) => [a, lerp(A[n][a] ?? 0, B[n]?.[a] ?? 0, k)]))]));

export function pilatesPushUp(fig, log, { hand, width = 0.17 }) {
  const F = MAT, DUR = { stand: 0.4, roll: 2.2, walk: 3.6, rest: 0.2, down: 1.4, touch: 0.2, up: 1.2 };
  const s = setup(fig, log, { hand, width, tuck: 14, lead: 0.07, pole: V(-0.2, 0, -1), feet: (b) => ({ put: feet(b) }) }), { b, p: far, high, low } = s;
  const { toe, legs } = feet;
  const wristY = far.y, loose = openHand(fig, { spread: 0, curl: [[14, 18, 22, 26], [20, 22, 24, 26], [12, 13, 14, 15]] }).fingers;
  s.body(1, high);
  const plank = b.joint('upper_arm_r'), ahead = plank.z - far.z;

  // ---------- стойка и наклон: центр тяжести над стопами ----------
  const FOLD = { spine: [7, 9, 9, 8, 6], neck: [6, 6, 6], knee: 16 }, PLANK = { spine: [-1, -2, -1, 0, 1], neck: [-4, -4, -4] };
  const mid = toe.on(0).p.z + 0.045; // середина стопы
  const blades = (pro, up) => { for (const k of SIDES) Object.assign(b.arm[k], { protraction: pro, elevation: up }); };
  b.setArms({ flexion: 60, abduction: 4, elbow: 8, supination: -120 });
  const bent = (pelvis, thigh, knee) => legs(0, pelvis, thigh, knee);
  b.spine = { flexion: FOLD.spine }; b.neck = { flexion: FOLD.neck }; blades(8, 4);
  const hang = span(12), touch = wristY + hang; // плечи над полом, когда ладони легли
  const fold = minimize([100, 105], ([pelvis, thigh]) => { bent(pelvis, thigh, FOLD.knee); return [(b.com().z - mid) * 300, (b.joint('upper_arm_r').y - touch) * 300]; }, [[40, 150], [40, 150]], { h: 0.05 });
  const [P0, T0] = fold.x;
  bent(P0, T0, FOLD.knee);
  const S0 = b.joint('upper_arm_r'), near = V(-width - 0.01, wristY, S0.z + 0.02);
  log(`наклон: таз ${P0.toFixed(0)}°, бёдра согнуты на ${T0.toFixed(0)}°, ошибка ${Math.sqrt(fold.cost).toFixed(2)}, плечи ${xyz(S0)}, ладони в ${cm(near.z)} см от носков, таз ${xyz(b.hips())}`);

  // r: 0 — стоит, 1 — ладони на полу. Скручивание начинается с головы
  const FLAT = -165; // разворот предплечья, когда ладони на полу у стоп, °
  let lean = 0;
  const roll = (r) => {
    b.neck = { flexion: FOLD.neck.map((v) => lerp(-1, v, part(r, 0, 0.45))) };
    b.spine = { flexion: FOLD.spine.map((v, i) => lerp([1, 1, 1, 0, 0][i], v, part(r, 0.24 - i * 0.05, 0.82 - i * 0.07))) };
    blades(lerp(0, 8, part(r, 0.1, 0.8)), lerp(0, 4, part(r, 0.3, 1)));
    const thigh = lerp(0, T0, part(r, 0.22, 1)), knee = lerp(2, FOLD.knee, part(r, 0.2, 1));
    const guess = (P0 * thigh) / T0;
    lean = minimize([Math.abs(lean - guess) < 25 ? lean : guess], ([v]) => { bent(v, thigh, knee); return [(b.com().z - mid) * 100]; }, [[guess - 30, guess + 30]], { h: 0.02, iters: 20 }).x[0];
    bent(lean, thigh, knee);
  };
  // кисть висит под плечом; у пола сначала встают кончики пальцев, потом ложится вся ладонь
  const hung = (r, iters) => {
    const S = b.joint('upper_arm_r'), k = part(r, 0.15, 0.85), h = Math.max(wristY, S.y - hang), a = Math.min(1, (h - wristY) / 0.27), tip = 90 * Math.min(1, a * a * (3 - 2 * a) * 0.35 + a * 0.65);
    const p = V(lerp(S.x - 0.035, near.x, k), h, S.z + lerp(0.03, 0.02, k)), q = spin(Y, -72 * (1 - k)).multiply(spin(X, tip)).multiply(hand.q);
    b.fingers.r = b.fingers.l = blend(hand.fingers, loose, part(a, 0.05, 1));
    const e = planted(b, 'r', { p, q, pole: V(-0.35, 0, -1), wrist: lerp(0, -60, part(1 - a, 0.2, 1)), rest: (h) => (h.a.supination - lerp(-92, FLAT, part(r, 0.15, 0.9))) * 0.25 }, { iters });
    b.mirror('r', ['arm']);
    return e;
  };

  // ---------- шаги: w = 0 — наклон, 1 — упор лёжа ----------
  let pitch = P0;
  const walk = (w) => {
    b.spine = { flexion: mix(FOLD.spine, PLANK.spine, part(w, 0, 0.95)) }; b.neck = { flexion: mix(FOLD.neck, PLANK.neck, w) }; blades(8, lerp(4, -4, w));
    const thigh = lerp(T0, 0, w), knee = lerp(FOLD.knee, 2, part(w, 0, 0.7)), lift = 66 * part(w, 0.1, 1), y = lerp(touch, plank.y, w) - 0.06 * Math.sin(Math.PI * w);
    pitch = root((v) => { legs(lift, v, thigh, knee); return (b.joint('upper_arm_r').y - y) * 100; }, pitch, pitch + 0.5, 1e-4);
    legs(lift, pitch, thigh, knee);
  };
  const ways = [];
  for (let i = 0; i <= 40; i++) { walk(i / 40); ways.push(b.joint('upper_arm_r').z); }
  log('плечи вперёд по шагам, см:', ways.filter((_, i) => i % 5 === 0).map(cm).join(' '));
  const pace = (x) => x * x * (3 - 2 * x), N = 6;
  const land = (i) => { if (i < 0) return near; if (i >= N - 2) return far; const w = pace((i + 1.5) / N), k = w * 40, j = Math.floor(k); return V(lerp(near.x, far.x, w), wristY, lerp(ways[j], ways[j + 1], k - j) - lerp(-0.02, ahead, w)); };
  const step = (side, x) => { // где рука в доле пути x
    let from = near, to = near, k = 0;
    for (let i = side === 'r' ? 0 : 1; i < N; i += 2) { const t = x * N - i; if (t <= 0) break; from = land(i - 2); to = land(i); k = Math.min(1, Math.max(0, (t - 0.02) / 0.96)); }
    const up = Math.sin(Math.PI * k) ** 2, p = from.clone().lerp(to, s5(k));
    p.y += 0.04 * up;
    return { p, q: spin(X, 8 * up).multiply(hand.q) };
  };
  const tread = (x, iters) => {
    walk(pace(x));
    return SIDES.map((k) => {
      const { p, q } = step(k, x), pole = V(-0.3, 0, -1).lerp(s.poles[1], pace(x));
      b.fingers[k] = hand.fingers;
      return planted(b, k, { ...(k === 'r' ? { p, q, pole } : { p: flip(p), q: flipQ(q), pole: flip(pole) }), rest: (h) => (h.a.supination - lerp(FLAT, s.twist[1], pace(x))) * 0.25 }, { iters });
    });
  };

  // ---------- весь повтор: t = 0 — на полпути к упору ----------
  const order = [['stand', DUR.stand], ['roll', DUR.roll], ['out', DUR.walk], ['rest', DUR.rest], ['down', DUR.down], ['touch', DUR.touch], ['up', DUR.up], ['rest', DUR.rest], ['back', DUR.walk], ['rise', DUR.roll]];
  const total = order.reduce((n, [, d]) => n + d, 0), HALF = 0.5, zero = DUR.stand + DUR.roll + DUR.walk * HALF;
  const rhythm = tempo([{ id: 'out', dur: DUR.walk * (1 - HALF) }, ...order.slice(3).map(([id, dur]) => ({ id, dur })), ...order.slice(0, 2).map(([id, dur]) => ({ id, dur })), { id: 'out', dur: DUR.walk * HALF }]);
  let worst = 0, where = '';
  const pose = (_, t) => {
    let x = (t + zero) % total, i = 0;
    while (x >= order[i][1] - 1e-9 && i < order.length - 1) x -= order[i++][1];
    const [id, dur] = order[i], k = x / dur;
    let e;
    if (['stand', 'roll', 'rise'].includes(id)) { const r = id === 'stand' ? 0 : id === 'roll' ? k : 1 - k; roll(r); e = [hung(r, 40)]; }
    else if (id === 'out' || id === 'back') e = tread(id === 'out' ? k : 1 - k, 40);
    else {
      const u = id === 'down' ? 1 - s5(k) : id === 'touch' ? 0 : id === 'up' ? s5(k) : 1;
      b.spine = { flexion: PLANK.spine }; b.neck = { flexion: PLANK.neck }; blades(8, -4); b.fingers.r = b.fingers.l = hand.fingers;
      s.body(u, lerp(low, high, u)); e = [s.arms(u, 40)];
    }
    for (const r of e) if (r.tilt > worst) { worst = r.tilt; where = `${id} ${k.toFixed(2)}`; }
  };
  for (let i = 0; i < Math.round(total * 15); i++) pose(0, i / 15);
  worst = 0; // разгонный круг не считается
  const res = cycle(b, log, { rhythm, pose, warm: false, levels: { chest: 1, triceps: 1, abs: 0.6, deltoid_anterior: 0.45, hamstring: 0.3, lower_back: 0.25 }, gear: () => [{ kind: 'mat', width: 0.72, length: 1.95, thick: F, z: 0.68 }] });
  log(`кисть довёрнута не больше чем на ${worst.toFixed(0)}° (${where})`);
  return res;

  /** Ноги: подушечки стоп стоят на месте. legs(подошва к полу, таз, сгиб бёдер, сгиб коленей). */
  function feet(body) {
    const at = (feet.toe = tiptoe(body.fig, { x: 0.085, floor: F }));
    feet.legs = (lift, pelvis, thigh, knee) => {
      body.pitch = pelvis;
      for (const k of SIDES) body.leg[k] = { thigh: { flexion: thigh }, shin: { flexion: knee }, foot: {}, toes: {} };
      const t = at.on(lift), a = body.joint('foot_r');
      body.shift.y += t.p.y - a.y; body.shift.z += t.p.z - a.z;
      const hip = body.joint('thigh_r'), axis = t.p.clone().sub(hip), leg = body.legTo('r', { ...t, pole: X.clone().cross(axis).negate() });
      body.mirror('r', ['leg']);
      return leg;
    };
    return (u, pelvis) => feet.legs(lerp(55, 66, u), pelvis, 0, 2);
  }
}
