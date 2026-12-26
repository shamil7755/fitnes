// Подвесные петли и тяга лёжа под перекладиной: тело — прямая линия, которая поворачивается вокруг стоп.
import * as THREE from 'three';
import { V, lerp } from './kit.mjs';
import { Body, SIDES, X, Z, along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { byElbow } from './hang.mjs';
import { straight } from './prone.mjs';
import { root } from './solve.mjs';

/**
 * Натянутые петли (снаряд straps в src/body/gear/trx.ts): anchor — [высота, z], main — общая часть, own — от кольца до рукояти, м.
 * far(x) — как далеко от крепления середина между рукоятями, если каждая отведена на x от середины. Пока это расстояние соблюдено, стропы натянуты и не растягиваются.
 */
export function strapLine({ anchor, main, own }) {
  const A = V(0, ...anchor);
  return {
    A, main, own,
    far: (x) => main + Math.sqrt(own ** 2 - x ** 2),
    /** Рукоять правой руки: x — от середины, lean — на сколько ° стропа отклонена от отвеса (плюс — рукоять к −z от крепления). */
    at(x, lean) { const d = this.far(x), a = lean * Math.PI / 180; return V(-x, A.y - d * Math.cos(a), A.z - d * Math.sin(a)); },
    /** Длина своей части стропы, если рукоять в точке p: для проверки. */
    length(p) { const m = V(0, p.y, p.z), r = A.clone().sub(m).normalize().multiplyScalar(-main).add(A); return r.distanceTo(p); },
  };
}
/** Длина своей части петли, при которой рукоять оказывается в точке p. */
export const ownTo = (anchor, main, p) => strapLine({ anchor, main, own: 1 }).length(p);

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Прямое тело, которое поворачивается вокруг стоп: foot(pitch) → { p, q } голеностоп правой ноги. Возвращает set(pitch). */
export function plankOn(b, foot, { knee = 2, spread = 0 } = {}) {
  return (pitch) => {
    b.pitch = pitch;
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: 1, abduction: spread }, shin: { flexion: knee }, foot: {}, toes: {} };
    const f = foot(pitch), a = b.joint('foot_r');
    b.shift.y += f.p.y - a.y; b.shift.z += f.p.z - a.z;
    const leg = b.legTo('r', { p: f.p, q: f.q, pole: V(-0.12, 0.6, 1) });
    b.mirror('r', ['leg']);
    return leg;
  };
}

/** Стоит лицом к креплению, откинувшись назад: стопы целиком на полу. set(pitch) — наклон (минус — назад). */
export function leaning(b, { x = 0.1, yaw = 6, knee = 2 } = {}) {
  b.step('r', { x, z: 0, yaw });
  const w = b.world(), p = b.joint('foot_r', w), q = turnOf(w[b.id('foot_r')]);
  p.x = -x;
  return plankOn(b, () => ({ p, q }), { knee, spread: 1 });
}

/**
 * Тяга или сгибание рук стоя на петлях. lean — наклон в начале, ° от отвеса; anchor и main — петли; x — [рукоять от середины внизу, наверху];
 * goal({ C, Q, start, elbow }) → (u) => { p, elbow? }: где рукоять (и локоть) в осях груди: C — середина груди, Q — её поворот, start — рукоять при прямых руках.
 * axis(u, line, front) — направление рукояти в мире: line — куда уходит стропа, front — куда смотрит грудь; pole — [внизу, наверху], куда смотрит локоть, в осях груди.
 */
export function onStraps(fig, log, { hold, lean, anchor, main, x, goal, axis, pole, posture, straight: open = 6, wrist = 0, feet, rhythm, levels, gear, share }) {
  const b = new Body(fig, hold), A = V(0, ...anchor);
  posture(b, 0);
  const set = leaning(b, feet);
  const chest = () => { const w = b.world(); return { C: b.joint('spine_05', w).setX(0), Q: turnOf(w[b.id('spine_05')]) }; };
  const mirror = () => b.mirror('r', ['arm']);

  // ---------- начало: руки почти прямые и продолжают стропы ----------
  posture(b, 0); set(-lean);
  const S = b.joint('upper_arm_r'), way = A.clone().sub(S.clone().setX(0)).normalize();
  b.aim('r', { u: way.clone().add(V(-0.02, 0, 0)), m: pole[0].clone().applyQuaternion(chest().Q).negate(), bend: 12, twist: axis(0, way, way).x > 0.5 ? 85 : 0 });
  mirror();
  const P = V(0, 0, 0), first = b.reach('r', (h, [d]) => {
    P.copy(way).multiplyScalar(d).add(S).setX(-x[0]);
    return [at(h.hold, P), along(h.dir, axis(0, way, way)), elbowTo(h, pole[0].clone().applyQuaternion(chest().Q), 160), (h.a.elbow - open) * 3];
  }, { extra: [[0.58, 0.4, 0.7]], wrist, iters: 200 });
  mirror();
  const own = ownTo(anchor, main, P), line = strapLine({ anchor, main, own }), c0 = chest(), inv = c0.Q.clone().invert();
  const local = (p) => p.clone().sub(c0.C).applyQuaternion(inv);
  const path = goal({ start: local(P), elbow: local(b.hand('r').elbow), shoulder: local(b.hand('r').shoulder) });
  log(`начало: наклон ${lean}°, рукоять ${P.toArray().map(cm).join(' ')} см, своя часть петли ${cm(own)} см, ошибка ${first.error.toFixed(2)}, ${b.text()}; линия тела, мм: ${JSON.stringify(straight(b))}`);

  // ---------- кадр: наклон такой, чтобы петли были натянуты ----------
  const place = (k, iters) => {
    const g = path(k), p = V(0, 0, 0);
    const slack = (a) => { set(a); const { C, Q } = chest(); p.copy(g.p).applyQuaternion(Q).add(C); return p.clone().setX(0).distanceTo(A) - line.far(-p.x); };
    posture(b, k);
    slack(root(slack, b.pitch, b.pitch + 0.2, 1e-6));
    const { C, Q } = chest(), dir = A.clone().sub(p.clone().setX(0)).normalize(), ax = axis(k, dir, Z.clone().applyQuaternion(Q)), po = pole[0].clone().lerp(pole[1], k).applyQuaternion(Q), e = g.elbow?.clone().applyQuaternion(Q).add(C);
    const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, ax), e ? at(h.elbow, e, 120) : elbowTo(h, po, 160)], { wrist, iters });
    mirror();
    return { p, ...r };
  };
  let end;
  for (let i = 0; i <= 14; i++) end = place(i / 14, 80);
  const bent = b.arm.r.elbow, h = b.hand('r');
  log(`конец: наклон ${(-b.pitch).toFixed(1)}°, рукоять ${end.p.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, плечо ${h.shoulder.toArray().map(cm).join(' ')}, ошибка ${end.error.toFixed(2)}, ${b.text()}`);
  let loose = 0;
  const u0 = rhythm.u(0, 'r');
  for (let i = 14; i >= u0 * 14; i--) place(i / 14, 60);
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r',
    pose: (u) => { const f = place(share === 'angle' ? u : byElbow(u, open, bent), 30); loose = Math.max(loose, Math.abs(line.length(f.p) - own)); return { at: { r: f.p } }; },
    gear: (frames, tracks) => gear({ frames, tracks, own }),
  });
  log(`петли натянуты: длина меняется не больше чем на ${(loose * 1000).toFixed(2)} мм`);
  return res;
}

/**
 * Горизонтальные подтягивания: пятки на полу, тело прямое, грудь идёт к неподвижной перекладине.
 * bar — её высота (z = 0), r — радиус, half — кисть от середины, level — на сколько ниже плеч грифа касается грудь, м; toe — угол стопы к голени (0 — под прямым).
 */
export function underBar(fig, log, { hold, bar, r, half, level, skin = 0.004, toe = -14, pole, protraction, elevation, spine, neck, wrist = 0, open = 6, rhythm, levels, gear, feet = { x: 0.075, yaw: 5 } }) {
  const b = new Body(fig, hold), P = V(-half, bar, 0), over = X.clone().negate();
  let heel = 0.98;
  const set = plankOn(b, (pitch) => b.heelOn('r', { ...feet, z: heel, up: -pitch + toe }), { spread: 0 });
  const posture = (k) => {
    b.spine = { flexion: spine }; b.neck = { flexion: neck };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...protraction, k), elevation: lerp(...elevation, k) });
  };
  const chest = b.patch('chest', /^(spine|scapula|clavicle|pelvis)/, (p, n) => n[2] > 0 && Math.abs(p[0]) < 0.2);
  const poleAt = (k) => pole[0].clone().lerp(pole[1], k).applyQuaternion(turnOf(b.world()[b.id('spine_05')]));
  const arms = (k, iters) => { const p = poleAt(k), e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, over), elbowTo(h, p, 160)], { wrist, iters }); b.mirror('r', ['arm']); return e; };

  // ---------- верх: гриф касается груди на нужном уровне ----------
  const touch = () => toLine(b.surface(chest), V(-0.3, bar, 0), V(0.3, bar, 0)).gap - r - skin;
  const levelAt = () => { const sh = b.joint('upper_arm_r').setX(0), v = P.clone().setX(0).sub(sh).applyQuaternion(turnOf(b.world()[b.id('spine_05')]).invert()); return -v.y; };
  posture(1);
  // тело поднимается от пола, пока грудь не дойдёт до грифа
  const reachBar = () => {
    let lo = -80, hi = -80;
    do { lo = hi; hi += 1.5; set(hi); } while (touch() > 0 && hi < -30);
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; set(m); if (touch() > 0) lo = m; else hi = m; }
    set(lo);
    return lo;
  };
  let high;
  for (let i = 0; i < 7; i++) { high = reachBar(); heel -= (level - levelAt()) * 0.9; }
  high = reachBar();
  set(high);
  log(`верх: тело ${(90 + high).toFixed(1)}° к полу, пятки в ${cm(heel)} см от перекладины, гриф на ${cm(levelAt())} см ниже плеч, до кожи ${cm(touch() + skin)} см`);

  // ---------- низ: руки почти прямые ----------
  posture(0); set(high - 24);
  const p0 = poleAt(0);
  b.aimAt('r', P.clone().add(V(0, -0.07, -0.03)), p0, 0);
  b.mirror('r', ['arm']);
  let last;
  const miss = (a) => {
    set(a);
    const sh = b.joint('upper_arm_r'), way = P.clone().sub(sh).normalize(), q = V(0, 0, 0);
    last = b.reach('r', (h, [d]) => [at(h.hold, q.copy(P).addScaledVector(way, d)), along(h.dir, over), elbowTo(h, poleAt(0), 160), (h.a.elbow - open) * 3], { extra: [[0, -0.4, 0.4]], wrist, iters: 100 });
    b.mirror('r', ['arm']);
    return last.extra[0];
  };
  const low = root(miss, high - 24, high - 25, 1e-5, 14);
  set(low);
  arms(0, 100);
  const back = b.gap(b.patch('back', /^(spine|scapula|pelvis|thigh|shin|head)/), V(0, 1, 0), 0);
  log(`низ: тело ${(90 + low).toFixed(1)}° к полу, ниже всего ${cm(back)} см от пола, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, ошибка ${last.error.toFixed(2)}, ${b.text()}; линия, мм: ${JSON.stringify(straight(b))}`);

  const place = (k, iters) => { posture(k); set(lerp(low, high, k)); return arms(k, iters); };
  let e;
  for (let i = 1; i <= 14; i++) e = place(i / 14, 80);
  const bent = b.arm.r.elbow, h = b.hand('r');
  log(`наверху рука: ошибка ${e.error.toFixed(2)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ${b.text()}`);
  if (rhythm.u(0, 'r') < 0.5) for (let i = 13; i >= 0; i--) place(i / 14, 60);
  return cycle(b, log, { rhythm, levels, gear: (f, t) => gear({ frames: f, tracks: t, heel }), pose: (u) => { place(byElbow(u, open, bent), 30); return { at: { r: P }, tracks: { bar: [bar, 0, 0] } }; } });
}
