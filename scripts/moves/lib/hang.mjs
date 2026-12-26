// Вис на перекладине: кисти стоят на месте, тело подтягивается к ним. Центр тяжести всё время под перекладиной.
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';

const UPPER = 0.2708, FORE = 0.2476; // плечо и предплечье фигуры, м
/** Расстояние от плеча до запястья, если локоть согнут на bend °. */
export const span = (bend) => Math.sqrt(UPPER ** 2 + FORE ** 2 + 2 * UPPER * FORE * Math.cos(rad(bend)));
/**
 * Доля пути при доле сгиба локтя u: из почти прямой руки (from °) в согнутую (to °). Если вести равномерно путь,
 * локоть в самом начале дёргается: прямая рука сгибается сразу на много градусов.
 */
export const byElbow = (u, from, to) => (span(from) - span(lerp(from, to, u))) / (span(from) - span(to));
/** Направление рукояти у правой руки: хват сверху (ладони вперёд), снизу (ладони к себе), нейтральный (ладони друг к другу). */
export const OVER = X.clone().negate(), UNDER = X.clone(), NEUTRAL = V(0, 0, 1);

/** Ноги в висе: thigh, knee, foot — углы, ° (вперёд — плюс). */
export const legs = (b, { thigh = 0, spread = 1.5, knee = 10, foot = -32 }) => {
  for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh, abduction: spread }, shin: { flexion: knee }, foot: { dorsiflexion: foot }, toes: { extension: -10 } };
};

/**
 * Подтягивание. bar — высота оси рукоятей, half — кисть от середины, axis — направление рукояти у правой руки; пары чисел — [внизу, наверху].
 * lean — наклон корпуса (минус — назад), top — на сколько плечевые суставы ниже перекладины наверху, straight — сгиб локтя в висе, °.
 * leg(k) — ноги; keep(b) — что должно стоять под перекладиной (z = 0): центр тяжести, а на опоре — колени.
 */
export function pullUp(fig, log, { hold, bar, half, axis = OVER, lean, spine, neck, protraction, elevation, pole, top, straight = 5, wrist = 0, leg, keep = (body) => body.com().z, after, rhythm, levels, gear }) {
  const b = new Body(fig, hold), P = V(-half, bar, 0);
  const mix = (a, k) => (Array.isArray(a) ? a.map((v, i) => lerp(v[0], v[1], k)) : a);
  const posture = (k) => {
    b.pitch = lerp(lean[0], lean[1], k);
    b.spine = { flexion: mix(spine, k) }; b.neck = { flexion: mix(neck, k) };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], k), elevation: lerp(elevation[0], elevation[1], k) });
    leg(b, k);
  };
  const arms = (k, iters) => {
    const p = pole[0].clone().lerp(pole[1], k), r = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, p, 160)], { wrist, iters, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    return r;
  };
  const place = (y, k, times = 3, iters) => { // тело на высоте y, центр тяжести — под перекладиной
    posture(k);
    let r;
    for (let i = 0; i < times; i++) {
      b.shift.y = y;
      r = arms(k, iters);
      b.shift.z -= keep(b);
    }
    return { ...r, ...arms(k, iters) };
  };
  posture(0);
  b.shift.set(0, 0, 0);
  const sh = () => b.joint('upper_arm_r');
  // хват сверху: локоть смотрит наружу, снизу — вперёд, к себе ладонью
  b.aim('r', { u: V(-0.25, 1, 0.05).normalize(), m: pole[0].clone().negate().setY(0), bend: 8, twist: axis.x > 0.5 ? 85 : 0 });
  b.mirror('r', ['arm']);
  b.shift.y = bar - 0.59 - sh().y;
  // высота виса: локоть почти прямой, а кисть ровная — на столько и опускается тело
  let low = b.shift.y;
  for (let i = 0; i < 8; i++) {
    posture(0); b.shift.y = low; b.shift.z -= keep(b);
    const q = P.clone(), r = b.reach('r', (h, [d]) => [at(h.hold, q.copy(P).setY(P.y + d)), along(h.dir, axis), elbowTo(h, pole[0], 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], wrist, iters: 150, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    low -= r.extra[0];
  }
  const a = place(low, 0, 4), hang = b.arm.r, z0 = b.shift.z;
  log(`вис: плечи на ${cm(sh().y)} см, z ${cm(sh().z)}, носки на ${cm(b.joint('toes_r').y)} см от пола, ошибка ${a.error.toFixed(1)}, ${b.text()}`);
  // вверх — по шагам, чтобы подбор не сорвался
  let high = low + bar - top - sh().y;
  for (let i = 1; i <= 10; i++) place(lerp(low, high, i / 10), i / 10, 2);
  for (let i = 0; i < 5; i++) { high += bar - top - sh().y; place(high, 1, 2); }
  const t = place(high, 1, 3), e = b.hand('r'), bent = b.arm.r.elbow;
  log(`наверху: плечи на ${cm(sh().y)} см, z ${cm(sh().z)}, локоть ${e.elbow.toArray().map(cm).join(' ')}, тело поднялось на ${cm(high - low)} см, ошибка ${t.error.toFixed(1)}, ${b.text()}`);
  // весь повтор начинается из виса или сверху — смотря по ритму
  const u0 = rhythm.u(0, 'r');
  if (u0 < 0.5) { b.arm.r = hang; b.mirror('r', ['arm']); b.shift.z = z0; }
  return cycle(b, log, {
    rhythm, levels, gear,
    pose: (v) => { const u = byElbow(v, straight, bent); place(lerp(low, high, u), u, 2, 30); return { at: { r: P }, ...(after?.(b, u) ?? {}) }; },
  });
}
