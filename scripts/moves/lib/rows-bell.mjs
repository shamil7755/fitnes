// Сумо-тяга гири к подбородку: сначала разгибаются ноги и таз, а руки висят прямые; к концу подъёма локти уводят гирю вверх.
import { V, lerp, rad, round } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { onFeet } from './hinge-bar.mjs';
import { root } from './solve.mjs';

const part = (u, [a, b]) => Math.min(1, Math.max(0, (u - a) / (b - a)));
// u уже разгоняется и тормозит само, поэтому у ног сглажен только конец хода, у рук — только начало
const rise = (x) => 1 - (1 - x) ** 2, late = (x) => x ** 1.7;

/**
 * Повтор. floor — высота дужки, когда гиря стоит на полу; half — кисть от середины дужки, slope — наклон дужки под ней наружу вниз, °; lean — [внизу, стоя], knee — сгиб колена стоя;
 * way — z дужки [внизу, стоя]; top — где дужка наверху, от плечевых суставов [y, z]; share — вес гири в долях тела, over — z центра тяжести [внизу, стоя].
 * legs и arms — на каком отрезке хода работают ноги и руки.
 */
export function highPull(b, log, { feet, half, slope, floor, lean, knee, way, top, share, over, spine, neck, legs = [0, 0.85], arms = [0.38, 1], pole, rhythm, levels, gear }) {
  const set = onFeet(b, feet), LONG = 0.576, axis = V(-Math.cos(rad(slope)), -Math.sin(rad(slope)), 0);
  let low = 95, hz = -0.25;
  const body = (s, k) => {
    b.pitch = lerp(lean[0], lean[1], s); b.spine = { flexion: spine }; b.neck = { flexion: neck.map(([a, c]) => lerp(a, c, s)) };
    for (const side of SIDES) Object.assign(b.arm[side], { protraction: lerp(8, 0, s), elevation: lerp(-4, 10, k), upward: lerp(0, 12, k) });
  };
  /** Где дужка: пока руки прямые — под плечами, потом — к груди. */
  const handle = (s, k) => {
    const sh = b.joint('upper_arm_r'), z = lerp(way[0], way[1], s), y = sh.y - Math.sqrt(LONG ** 2 - (sh.z - z) ** 2 - (half + sh.x) ** 2);
    return V(-half, lerp(y, sh.y + top[0], k), lerp(z, sh.z + top[1], k));
  };
  const settle = (s, k, times) => {
    body(s, k);
    let p, l;
    for (let i = 0; i < times; i++) { l = set(lerp(low, knee, s), hz); p = handle(s, k); hz += (lerp(over[0], over[1], s) - b.com([[share, p.clone().setX(0).add(V(0, -0.17, 0))]]).z) * 0.85; }
    l = set(lerp(low, knee, s), hz);
    return { p: handle(s, k), l };
  };
  const reach = (p, k, iters) => {
    const q = pole[0].clone().lerp(pole[1], Math.sqrt(k)), r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, axis), elbowTo(h, q, 160)], { iters, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    return r;
  };
  // внизу колени согнуты ровно настолько, чтобы прямые руки взяли стоящую на полу гирю
  low = root((x) => { low = x; return settle(0, 0, 12).p.y - floor; }, low, low + 3, 1e-5, 14);
  let { p, l } = settle(0, 0, 12);
  for (const s of SIDES) b.setArm(s, { flexion: lean[0], abduction: 4, elbow: 15, supination: -120 });
  b.aimAt('r', p.clone().add(V(-0.02, 0.085, 0)), pole[0], -90);
  let r = reach(p, 0, 200);
  log(`внизу: колени ${low.toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, дужка ${p.toArray().map(cm).join(' ')}, не хватает ${l.map((x) => x.miss.toFixed(0))} мм, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  const first = b.arm.r, z0 = hz;
  const place = (u, times, iters) => { const k = late(part(u, arms)), v = settle(rise(part(u, legs)), k, times); return { ...v, r: reach(v.p, k, iters) }; };
  let worst = 0;
  for (let i = 1; i <= 24; i++) {
    const v = place(i / 24, 6, 80);
    if (i % 4 === 0) { const h = b.hand('r'); log(`${(i / 24).toFixed(2)}: колено ${v.l[0].knee.toFixed(0)}°, дужка ${v.p.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, ошибка ${v.r.error.toFixed(1)}, ${b.text()}`); }
  }
  if (rhythm.u(0, 'r') < 0.5) { b.arm.r = first; b.mirror('r', ['arm']); hz = z0; }
  const res = cycle(b, log, { rhythm, levels, gear, pose: (u) => { const v = place(u, 6, 40); worst = Math.max(worst, v.r.error); return { at: { r: v.p }, tracks: { kb: [round(v.p.y), round(v.p.z)] } }; } });
  log(`руки: ошибка не больше ${worst.toFixed(1)}`);
  return res;
}
