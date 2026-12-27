// Петли TRX и гимнастические кольца, человек лицом к креплению: тяги, подъёмы рук, сгибания.
// Тело — прямая линия, которая поворачивается вокруг стоп; стропы в каждом кадре натянуты и не меняют длину. Правая сторона — x < 0, углы — в градусах, длины — в метрах.
import * as THREE from 'three';
import { V, lerp, rad } from './kit.mjs';
import { Body, SIDES, Y, Z, along, at, cm, elbowTo } from './body.mjs';
import { cycle } from './cycle.mjs';
import { byElbow } from './hang.mjs';
import { heelRoll } from './plankwork.mjs';
import { straight, tiptoe } from './prone.mjs';
import { root } from './solve.mjs';
import { plankOn } from './trx.mjs';

export const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);
/** Направление между a и c: доля k пути по дуге. */
export const arc = (a, c, k) => { const u = a.clone().normalize(), v = c.clone().normalize(), w = u.angleTo(v); return w < 1e-4 ? u : u.multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(v, Math.sin(k * w)).normalize(); };
/** Поперёк стропы в плоскости yz: большой палец сверху, мизинец снизу. */
export const below = (line) => V(0, -line.z, line.y).normalize();

/**
 * Как правая рукоять привязана к креплению anchor = [высота, z]. kind: pair — петли TRX (общая стропа main, от кольца — две свои), lone — та же петля, вытянутая к одной правой руке,
 * rings — у каждого кольца своя стропа, крепления в ±half от середины. fit(p) запоминает длину по рукояти в точке p, far(x) — как далеко тогда от крепления (в плоскости yz)
 * рукоять, отведённая на x от середины; line(p) — куда от рукояти тянет стропа.
 */
export function rope({ kind = 'pair', anchor, main = 0, half = 0 }) {
  const A = V(kind === 'rings' ? -half : 0, ...anchor), knot = (p) => V(0, p.y, p.z).sub(A).normalize().multiplyScalar(main).add(A);
  const length = (p) => (kind === 'pair' ? knot(p).distanceTo(p) : p.distanceTo(A) - (kind === 'lone' ? main : 0));
  let own = 0;
  return {
    A, main, length,
    get own() { return own; },
    fit(p) { own = length(p); return own; },
    far: (x) => (kind === 'pair' ? main + Math.sqrt(own ** 2 - x ** 2) : kind === 'lone' ? Math.sqrt((main + own) ** 2 - x ** 2) : Math.sqrt(own ** 2 - (Math.abs(x) - half) ** 2)),
    line: (p) => (kind === 'pair' ? knot(p) : A.clone()).sub(p).normalize(),
  };
}

/**
 * Чем человек стоит на полу: стопы целиком; heel — на пятках (наклон стопы к голени, ° от прямого угла), пятка перекатывается без скольжения;
 * toe — на носках: на сколько ° голень наклонена к стопе вперёд, пятки поднимаются вместе с телом. Возвращает set(pitch), минус — назад.
 */
function standing(b, { x = 0.1, z = 0, yaw = 6, knee = 2, spread = 1, heel = null, toe = null, range = [40, 95] }) {
  if (toe !== null) {
    const ball = tiptoe(b.fig, { x, z, yaw });
    return (pitch) => {
      b.pitch = pitch;
      for (const s of SIDES) b.leg[s] = { thigh: { flexion: 0, abduction: 0 }, shin: { flexion: knee }, foot: {}, toes: {} };
      const f = ball.on(pitch - toe), a = b.joint('foot_r');
      b.shift.y += f.p.y - a.y; b.shift.z += f.p.z - a.z;
      const leg = b.legTo('r', { ...f, pole: V(-0.05, -Math.sin(rad(pitch)), Math.cos(rad(pitch))) });
      b.mirror('r', ['leg']);
      return leg;
    };
  }
  if (heel === null) {
    b.step('r', { x, z: 0, yaw }); // стопу ставим под тазом и уже готовую переносим на z: издалека нога до пола не достаёт
    const w = b.world(), p = b.joint('foot_r', w).setX(-x), q = turnOf(w[b.id('foot_r')]);
    p.z += z;
    return plankOn(b, () => ({ p, q }), { knee, spread });
  }
  const roll = heelRoll(b, { x, yaw }, ...range);
  return plankOn(b, (pitch) => { const up = -pitch + heel, f = b.heelOn('r', { x, yaw, z: 0, up }); f.p.z = z + roll(up); return f; }, { knee, spread });
}

/**
 * Тяга или сгибание рук на петлях. lean — наклон в начале, ° от отвеса; strap — см. rope(); x — рукоять от середины в начале; stand — стопы (см. standing).
 * goal({ start, elbow, shoulder }) → (k, now) => { p, elbow? }: где рукоять (и локоть) в осях груди (начало — сустав spine_05); now — где сейчас плечо и локоть: лопатка идёт за рукой, и плечо сдвигается.
 * axis(k, { line, front, turn, fore }) — направление рукояти в мире от большого пальца к мизинцу: line — куда тянет стропа, front — куда смотрит грудь, turn(v) — из осей груди в мир,
 * fore — куда смотрит предплечье (если локоть не задан — по прошлому уточнению, поэтому нужно laps ≥ 2).
 * pole — [в начале, в конце], куда смотрит локоть, в осях груди. posture(b, k) — спина, шея, лопатки. share: 'angle' — путь делится поровну по углу, иначе — по сгибу локтя.
 * first — куда смотрят прямые руки в начале, в осях груди; без него они продолжают стропы.
 * laps — сколько раз за кадр уточнять, если цель зависит от плеча. free(b, k) — свободная левая рука; без неё левая — отражение правой.
 */
export function hung(fig, log, { hold, lim, lean, strap, x, stand = {}, goal, axis, pole, posture, first: from = null, open = 6, wrist = 0, stiff = 1, laps = 1, free = null, share, reverse = false, firm = 120, pull = 160, rhythm, levels, gear, fit }) {
  const b = new Body(fig, { ...hold, lim }), S = rope(strap), A = S.A;
  posture(b, 0);
  const set = standing(b, stand), chest = () => { const w = b.world(); return { C: b.joint('spine_05', w).setX(0), Q: turnOf(w[b.id('spine_05')]) }; };
  const other = (k, iters) => (free ? free(b, k, iters) : b.mirror('r', ['arm']));
  const flat = (p) => A.clone().setX(0).sub(p.clone().setX(0)).normalize();
  const frame = (k, p, Q, fore = null) => { const line = S.own ? S.line(p) : flat(p); return { line, front: Z.clone().applyQuaternion(Q), turn: (v) => v.clone().applyQuaternion(Q), fore: fore ?? line, k }; };

  // ---------- начало: руки почти прямые и продолжают стропы ----------
  posture(b, 0); set(-lean);
  {
    const s = b.joint('upper_arm_r'), { Q } = chest(), way = from ? from.clone().normalize().applyQuaternion(Q) : flat(s), a = axis(0, frame(0, s, Q, way)), aim = way.clone().multiplyScalar(0.58).setX(s.x < -x ? s.x + x : -(x + s.x)).normalize();
    b.aim('r', { u: aim, m: pole[0].clone().applyQuaternion(Q).negate(), bend: 12, twist: a.x > 0.5 ? 85 : a.x < -0.5 ? -80 : 0 });
  }
  other(0, 60);
  const P = V(0, 0, 0);
  let first;
  for (let i = 0; i < 2; i++) {
    const s = b.joint('upper_arm_r'), { Q } = chest(), way = from ? from.clone().normalize().applyQuaternion(Q) : flat(s), po = pole[0].clone().applyQuaternion(Q);
    first = b.reach('r', (h, [d]) => {
      P.copy(way).multiplyScalar(d).add(s).setX(-x);
      return [at(h.hold, P), along(h.dir, axis(0, frame(0, P, Q, from ? way : null))), elbowTo(h, po, pull), (h.a.elbow - open) * 3];
    }, { extra: [[0.56, 0.3, 0.7]], wrist, stiff, iters: 200 });
    const h = b.hand('r'); P.copy(h.hold);
  }
  other(0, 60);
  S.fit(P);
  const c0 = chest(), inv0 = c0.Q.clone().invert(), local = (p, { C, Q } = c0, inv = inv0) => p.clone().sub(C).applyQuaternion(inv);
  const h0 = b.hand('r'), path = goal({ start: local(P), elbow: local(h0.elbow), shoulder: local(h0.shoulder) });
  log(`начало: наклон ${lean}°, рукоять ${P.toArray().map(cm).join(' ')} см, стропа ${cm(S.own)} см + ${cm(S.main)}, ошибка ${first.error.toFixed(2)}, ${b.text()}; линия тела, мм: ${JSON.stringify(straight(b))}`);

  // ---------- кадр: наклон такой, чтобы стропы были натянуты ----------
  const place = (k, iters) => {
    posture(b, k);
    let r;
    const p = V(0, 0, 0);
    for (let i = 0; i < laps; i++) {
      const c = chest(), inv = c.Q.clone().invert(), h = b.hand('r'), g = path(k, { shoulder: local(h.shoulder, c, inv), elbow: local(h.elbow, c, inv) });
      const slack = (a) => { set(a); const { C, Q } = chest(); p.copy(g.p).applyQuaternion(Q).add(C); return p.clone().setX(0).distanceTo(V(0, A.y, A.z)) - S.far(-p.x); };
      slack(root(slack, b.pitch, b.pitch + 0.2, 1e-6));
      const { C, Q } = chest(), fore = g.elbow ? g.p.clone().sub(g.elbow).normalize().applyQuaternion(Q) : (({ hold: a, elbow: c }) => a.clone().sub(c).normalize())(b.hand('r')), ax = axis(k, frame(k, p, Q, fore)), po = arc(pole[0], pole[1], k).applyQuaternion(Q), e = g.elbow?.clone().applyQuaternion(Q).add(C);
      r = b.reach('r', (u) => [at(u.hold, p), along(u.dir, ax), e ? at(u.elbow, e, firm) : elbowTo(u, po, pull)], { wrist: Array.isArray(wrist) ? lerp(...wrist, k) : wrist, stiff, iters });
      r.p = p.clone(); r.e = e;
    }
    other(k, iters);
    return r;
  };
  let end;
  const text = (k, r) => {
    const h = b.hand('r'), { C, Q } = chest(), inv = Q.clone().invert(), l = (v) => local(v, { C, Q }, inv).toArray().map(cm).join(' '), line = S.line(r.p), f = h.wrist.clone().sub(h.elbow).normalize();
    return `${k}: наклон ${(-b.pitch).toFixed(1)}°, рукоять ${r.p.toArray().map(cm).join(' ')} (от груди ${l(r.p)}), локоть от груди ${l(h.elbow)}${r.e ? ` (съехал на ${(h.elbow.distanceTo(r.e) * 1000).toFixed(0)} мм)` : ''}, сгиб ${b.arm.r.elbow.toFixed(0)}°, рукоять к стропе ${(Math.acos(Math.abs(h.dir.dot(line))) * 180 / Math.PI).toFixed(0)}°, к предплечью ${(Math.acos(Math.abs(h.dir.dot(f))) * 180 / Math.PI).toFixed(0)}°, ошибка ${r.error.toFixed(2)}, ${b.text()}`;
  };
  for (let i = 0; i <= 16; i++) { end = place(i / 16, 80); if (i % 4 === 0) log(text(i / 16, end)); }
  const bent = b.arm.r.elbow;
  let loose = 0;
  const part = (u) => (share === 'angle' ? u : byElbow(u, open, bent)), way = (u) => (reverse ? 1 - part(u) : part(u)), u0 = way(rhythm.u(0, 'r'));
  for (let i = 16; i >= u0 * 16; i--) place(i / 16, 60);
  const res = cycle(b, log, {
    rhythm, levels, grips: 'r',
    pose: (u) => { const f = place(way(u), 30); loose = Math.max(loose, Math.abs(S.length(f.p) - S.own)); return { at: { r: f.p } }; },
    gear: (frames, tracks) => gear({ frames, tracks, own: S.own }),
  });
  if (fit) res.extra.fit = fit;
  log(`стропы: длина меняется не больше чем на ${(loose * 1000).toFixed(2)} мм`);
  return res;
}

/** Спина, шея и лопатки в начале и в конце. */
export const shape = ({ spine = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], neck = [2, 2], protraction = [8, -12], elevation = [1, -5] }) => (b, k) => {
  b.spine = { flexion: spine[0].map((v, i) => lerp(v, spine[1][i], k)) }; b.neck = { flexion: Array(3).fill(lerp(...neck, k)) };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...protraction, k), elevation: lerp(...elevation, k) });
};
/** Локоть стоит на месте, предплечье поворачивается по дуге от прямой руки до направления to (в осях груди). */
export const folding = (to) => ({ start, elbow }) => { const d = start.clone().sub(elbow), R = d.length(); return (k) => ({ elbow, p: arc(d, to, k).multiplyScalar(R).add(elbow) }); };
/** Прямая рука поворачивается в плече по дуге до направления to; длина руки не меняется, даже когда плечо идёт за лопаткой. */
export const swinging = (to) => ({ start, shoulder }) => { const d = start.clone().sub(shoulder), R = d.length(); return (k, now) => ({ p: arc(d, to, k).multiplyScalar(R).add(now.shoulder) }); };
/** Рукоять идёт прямо к точке end (в осях груди от плеча). */
export const drawing = (end) => ({ start, shoulder }) => { const e = shoulder.clone().setX(0).add(end); return (k) => ({ p: start.clone().lerp(e, k) }); };

/**
 * Рама петель, как у trx-row: мачта за креплением. head: мачта со стороны головы, когда человек лежит под креплением.
 */
export const mast = (anchor, main, more = {}) => ({ kind: 'straps', anchor, main, mast: anchor[1] + 0.52, base: [anchor[1] - 0.95, anchor[1] + 0.68], half: 0.46, r: 0.016, ...more });
export { Y, rad };
