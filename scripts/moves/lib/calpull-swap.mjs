// Подтягивания со сменой хвата. Между повторами вес уходит на одну руку; другая раскрывается, опускается под перекладину, поворачивается и берётся с другой стороны, потом то же делает вторая.
// Считается половина повтора: правая ладонь к себе, левая от себя → наоборот. Вторая половина — её отражение.
import * as THREE from 'three';
import { Body, SIDES, along, at, cm, elbowTo, flip, sign, toLine, xyz } from './body.mjs';
import { BAR, held, shape } from './calpull.mjs';
import { armTo, bones, wristOf } from './flow-limbs.mjs';
import { OVER, UNDER, byElbow } from './hang.mjs';
import { openHand } from './hands.mjs';
import { V, lerp } from './kit.mjs';
import { track } from './muscleup.mjs';
import { clock, ease, film, mirrored } from './pushfloor.mjs';

const mixed = (a, c, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(c)])].map((j) => [j, Object.fromEntries([...new Set([...Object.keys(a[j] ?? {}), ...Object.keys(c[j] ?? {})])].map((d) => [d, lerp(a[j]?.[d] ?? 0, c[j]?.[d] ?? 0, k)]))]));
/** Куда смотрит локоть: по оси его сгиба — у прямой руки по самому локтю этого не видно. */
export function elbowWay(b, s, d) { const m = b.world()[b.id('upper_arm_' + s)]; return d.clone().cross(bones(b.fig, 'arm', s).e.clone().transformDirection(m)).normalize(); }
const hill = (x) => (x <= 0 || x >= 1 ? 0 : ease(x, 0, 0.45) * (1 - ease(x, 0.55, 1)));

/**
 * half — кисти от середины, top — на сколько плечи ниже перекладины наверху; time — отрезки половины повтора, с (отрезок swap — смена хвата);
 * left, right — [начало, конец] пути свободной руки от начала виса, с; loose — за сколько до начала пути пальцы разжимаются и сколько после него сжимаются, с; side — на сколько центр тяжести уходит к опорной руке, м; tilt — наклон плеч при этом, °; dip — на сколько кисть опускается под перекладину, м.
 */
export function swapPull(fig, log, { half = 0.2, top = 0.1, time, left, right, loose = 0.2, side = 0.14, tilt = 5, dip = 0.185, straight = 6, levels, gear }) {
  const b = new Body(fig, held(fig, 12, log)), H = BAR.height, c = clock(time), T = c.total;
  const KIND = {
    over: { hold: held(fig, 6), axis: OVER, tight: 30, pole: [V(-1, 0, 0.25), V(-0.45, -1, 0.15)] },
    under: { hold: held(fig, 18), axis: UNDER, tight: 14, pole: [V(-0.1, 0, 1), V(0.05, -1, 0.35)] },
  };
  const own = (s, v) => (s === 'r' ? v : flip(v)), P = { r: V(-half, H, 0), l: V(half, H, 0) }, mem = { r: {}, l: {} };
  const relaxed = openHand(fig, { spread: 4, curl: [4, 12, 8] }).fingers;
  /** Рука s держит перекладину хватом kind; free — вместо высоты тела задан сгиб локтя: возвращает, на сколько тело ниже нужного. */
  const grab = (s, kind, k, { free = false, iters = 30 } = {}) => {
    const g = KIND[kind], pole = own(s, g.pole[0].clone().lerp(g.pole[1], k)), axis = own(s, g.axis), q = P[s].clone();
    b.grasp(g.hold, [s]);
    if (mem[s][kind]) b.arm[s] = { ...mem[s][kind], protraction: b.arm[s].protraction, elevation: b.arm[s].elevation };
    const e = b.reach(s, (h, [d = 0]) => [at(h.hold, q.setY(H + d)), along(h.dir, axis, g.tight), elbowTo(h, pole, 160), free ? (h.a.elbow - straight) * 3 : 0], { extra: free ? [[0, -0.4, 0.4]] : [], iters, lim: { hand: [-40, 40] } });
    mem[s][kind] = { ...b.arm[s] };
    return { d: e.extra[0] ?? 0, error: e.error };
  };

  // ---------- что в какой момент ----------
  const hang0 = time.slice(0, 2).reduce((a, [, d]) => a + d, 0), travel = { l: left, r: right }, way = { l: ['over', 'under'], r: ['under', 'over'] };
  const share = (s, t) => (t - hang0 - travel[s][0]) / (travel[s][1] - travel[s][0]); // доля пути свободной руки: < 0 — ещё держит прежним хватом, > 1 — уже новым
  const m1 = (left[1] + right[0]) / 2, end = time[2][1] + time[3][1];
  /** Куда ушёл центр тяжести: 1 — под правую руку, −1 — под левую. */
  const lean = (t) => { const x = t - hang0; return ease(x, 0, left[0] + 0.35) - 2 * ease(x, m1 - 0.5, m1 + 0.5) + ease(x, right[1] - 0.45, end); };
  const state = (t) => {
    const p = c.k(t), k = p.id === 'top' ? 1 : p.id === 'down' ? 1 - ease(p.x, 0, 1) : p.id === 'up' ? ease(p.x, 0, 1) : 0, xl = share('l', p.t), xr = share('r', p.t);
    return { k, xl, xr, w: k > 0 ? 0 : lean(p.t), l: hill(xl), r: hill(xr) }; // l и r — насколько рука в воздухе
  };
  let low = null, high = null, bent = 100;
  const posture = (k, s) => {
    shape(b, k);
    const air = s.l - s.r;
    b.roll = tilt * air;
    b.neck = { flexion: b.neck.flexion - 9 * (s.l + s.r), rotation: 13 * air };
    b.arm.r.elevation += 5 * s.l + 6 * s.r; b.arm.l.elevation += 5 * s.r + 6 * s.l;
    b.arm.r.protraction += 3 * s.l; b.arm.l.protraction += 3 * s.r;
  };
  const middle = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  /** Вис: тело держит та рука, которой до перекладины дальше всего; чем больше рука в воздухе (s.r, s.l), тем меньше она мешает телу опуститься. */
  const sink = (kind, s, iters) => {
    const need = SIDES.map((q) => grab(q, kind[q], 0, { free: true, iters }).d + 0.12 * s[q]), soft = 0.003, m = Math.min(...need);
    b.shift.y -= m - soft * Math.log(need.reduce((a, v) => a + Math.exp((m - v) / soft), 0) / need.length);
  };
  /** Путь запястья: сначала от перекладины, потом вниз, под ней на другую сторону, вверх и к ней. Доли: share — от прежнего хвата к новому; away — на сколько отошла, м; down — на сколько опустилась. */
  const road = track([
    { k: 0, share: 0, away: 0, down: 0 }, { k: 0.17, share: 0, away: 0.042, down: 0.012 }, { k: 0.34, share: 0.06, away: 0.06, down: 0.6 * dip }, { k: 0.5, share: 0.5, away: 0, down: dip },
    { k: 0.66, share: 0.94, away: -0.06, down: 0.6 * dip }, { k: 0.83, share: 1, away: -0.042, down: 0.012 }, { k: 1, share: 1, away: 0, down: 0 },
  ]);
  /** Пальцы: 0 — кулак, 1 — раскрыты; t — от начала пути свободной руки, dur — сколько он длится. */
  const opened = (t, dur) => ease(t, -loose, 0.16 * dur) * (1 - ease(t, 0.84 * dur, dur + loose));
  /** Рука, которая ещё (или уже) держит перекладину: запястье и направление локтя — в мире, поворот предплечья и кисти — свои углы. */
  const caught = { l: [], r: [] }, taken = (s) => {
    const h = b.hand(s), d = h.wrist.clone().sub(h.shoulder).normalize(), pole = elbowWay(b, s, d), p = h.wrist.clone(), r = armTo(b, s, { p, q: new THREE.Quaternion().setFromRotationMatrix(h.m), pole }, { straight: -7 });
    return { p, pole, y: h.shoulder.y, supination: r.supination, fixed: b.arm[s].fixed.clone() };
  };
  /** Кисть в воздухе: x — доля пути от прежнего хвата к новому. Она опускается вместе с плечами, а меняются сами углы предплечья и запястья, поэтому кисть нигде не выворачивается. */
  const fly = (s, x) => {
    const [A, Z] = caught[s], v = road(x), back = way[s][0] === 'over' ? -1 : 1, sunk = b.joint('upper_arm_' + s).y - lerp(A.y, Z.y, v.share), p = A.p.clone().lerp(Z.p, v.share).add(V(sign(s) * 0.05 * v.down, sunk - v.down, back * v.away));
    { // в воздухе локоть чуть согнут: у совсем прямой руки он дёргается, когда она снова сгибается
      const S = b.joint('upper_arm_' + s), v = p.clone().sub(S), d = v.length(), free = ease(x, 0, 0.18) * (1 - ease(x, 0.82, 1)), far = bones(fig, 'arm', s).span(lerp(-3, 18, free)), soft = 0.016 * free + 1e-6, over = d - far + soft;
      p.addScaledVector(v, ((over <= 0 ? d : over < 2 * soft ? d - (over * over) / (4 * soft) : far) - d) / d);
    }
    const u = Math.min(1, Math.max(0, (x - 0.04) / 0.92)), turn = (1 - Math.cos(Math.PI * u)) / 2, pole = A.pole.clone().applyQuaternion(new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(A.pole, Z.pole), turn));
    const r = armTo(b, s, { p, q: new THREE.Quaternion(), pole }, { straight: -7 });
    Object.assign(b.arm[s], { supination: lerp(A.supination, Z.supination, turn), fixed: A.fixed.clone().slerp(Z.fixed, turn) });
    return r;
  };
  /** Пальцы руки s в момент t: разжимаются ещё на перекладине, когда вес уже ушёл на другую руку. */
  const fingers = (s, t) => {
    const dur = travel[s][1] - travel[s][0], q = t - hang0 - travel[s][0], open = opened(q, dur), [f, g] = way[s].map((kind) => KIND[kind].hold.grip);
    b.fingers[s] = open > 0 ? mixed(mixed(f, g, ease(q / dur, 0.35, 0.65)), relaxed, open) : q < 0 ? f : g;
  };
  const place = (t, { times = 2, iters = 30, still = false } = {}) => {
    const s = state(t), kind = Object.fromEntries(SIDES.map((q) => [q, way[q][share(q, c.k(t).t) < 0.5 ? 0 : 1]])), k = s.k > 0 ? byElbow(s.k, straight, bent) : 0, air = { l: s.xl > 1e-6 && s.xl < 1 - 1e-6, r: s.xr > 1e-6 && s.xr < 1 - 1e-6 };
    let error = 0;
    posture(k, s);
    for (let i = 0; i <= times; i++) {
      if (k > 0) b.shift.y += lerp(low, high, k) - middle().y; else sink(kind, s, iters);
      const m = b.com();
      b.shift.x += -side * s.w - m.x; b.shift.z -= m.z;
    }
    for (const q of SIDES) if (!air[q]) error = Math.max(error, grab(q, kind[q], k, { iters }).error);
    if (!still) for (const q of SIDES) { if (air[q]) fly(q, q === 'l' ? s.xl : s.xr); fingers(q, c.k(t).t); }
    return { s, k, air, error };
  };

  // ---------- начало подбора ----------
  shape(b, 0);
  for (const s of SIDES) for (const kind of ['over', 'under']) {
    const g = KIND[kind];
    b.grasp(g.hold, [s]);
    b.aim(s, { u: V(sign(s) * 0.15, 1, 0.05).normalize(), m: own(s, g.pole[0]).clone().negate().setY(0), bend: 8, twist: kind === 'under' ? 85 : 0 });
    mem[s][kind] = { ...b.arm[s] };
  }
  b.shift.y = H - 0.59 - b.joint('upper_arm_r').y;
  const still = { k: 0, xl: -1, xr: -1, w: 0, l: 0, r: 0 };
  for (let i = 0; i < 8; i++) { posture(0, still); sink({ r: 'under', l: 'over' }, still, 120); const m = b.com(); b.shift.x -= m.x; b.shift.z -= m.z; }
  low = middle().y; high = H - top;
  const tell = () => `плечи ${xyz(middle())}, центр тяжести ${cm(b.com().x)} ${cm(b.com().z)}, ${SIDES.map((q) => `${q}: ${b.text(q)}`).join(' | ')}`;
  log(`вис: ${tell()}`);
  const lift = (k, kinds, iters) => { posture(k, still); let e = 0; for (let i = 0; i < 3; i++) { b.shift.y += lerp(low, high, k) - middle().y; e = Math.max(...SIDES.map((q) => grab(q, kinds[q], k, { iters }).error)); const m = b.com(); b.shift.x -= m.x; b.shift.z -= m.z; } return e; };
  for (const kinds of [{ r: 'over', l: 'under' }, { r: 'under', l: 'over' }]) {
    for (let i = 0; i <= 12; i++) lift(i / 12, kinds, 60);
    const e = lift(1, kinds, 100);
    bent = (b.arm.r.elbow + b.arm.l.elbow) / 2;
    log(`наверху, правая — ${kinds.r}: ошибка ${e.toFixed(1)}, ${tell()}`);
    if (kinds.r === 'over') for (let i = 12; i >= 0; i--) lift(i / 12, kinds, 60);
  }
  // где каждая рука отпускает перекладину и где берётся снова: между этими двумя позами она и летит
  for (const s of ['l', 'r']) for (const j of [0, 1]) {
    const e = place(hang0 + travel[s][j], { times: 8, iters: 100, still: true });
    caught[s][j] = taken(s);
    log(`${s} ${j ? 'берётся' : 'отпускает'}: ошибка ${e.error.toFixed(1)}, запястье ${xyz(caught[s][j].p)}, локоть смотрит ${xyz(caught[s][j].pole)}, разворот ${caught[s][j].supination.toFixed(0)}°; ${tell()}`);
  }

  /** Повтор начинается наверху, правая ладонь к себе: дойти туда из виса, чтобы подбор шёл от своей позы. */
  const upTop = () => { for (let i = 0; i <= 12; i++) lift(i / 12, { r: 'under', l: 'over' }, 60); };

  // ---------- проверка пути ----------
  upTop();
  const n = Math.round(T * 15), wide = [V(-0.6, H, 0), V(0.6, H, 0)], hand = { r: b.patch('правая кисть', /^(hand|index|middle|ring|little|thumb)(?!.*_l$)/), l: b.patch('левая кисть', /^(hand|index|middle|ring|little|thumb)(?!.*_r$)/) }, seen = [];
  let was = null, last = null;
  for (let i = 0; i < n; i++) {
    const f = place(i / 15, { times: 3, iters: 50 }), q = f.air.l ? 'l' : f.air.r ? 'r' : null;
    const turnOf = (o) => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('hand_' + o)]), spun = SIDES.map(turnOf), jerk = last ? Math.max(...spun.map((v, j) => (v.angleTo(last[j]) * 180) / Math.PI)) : 0;
    if (jerk > 24) seen.push(`${(i / 15).toFixed(2)}: кисть повернулась за кадр на ${jerk.toFixed(0)}°`);
    last = spun;
    if (q) {
      const [a, d] = wristOf(b, q), now = b.joint('hand_' + q), tip = b.joint('middle_03_' + q), o = b.hand(q === 'l' ? 'r' : 'l');
      seen.push(`${(i / 15).toFixed(2)} ${q} ${(q === 'l' ? f.s.xl : f.s.xr).toFixed(2)}: до перекладины ${((toLine(b.surface(hand[q]), ...wide).gap - BAR.r) * 1000).toFixed(0)} мм, запястье ${xyz(now)} (${a.toFixed(0)}/${d.toFixed(0)}°), сгиб ${b.arm[q].elbow.toFixed(0)}°, разворот ${b.arm[q].supination.toFixed(0)}°${was ? `, за кадр ${(now.distanceTo(was[0]) * 1000).toFixed(0)}/${(tip.distanceTo(was[1]) * 1000).toFixed(0)} мм` : ''}; опорная: локоть ${o.a.elbow.toFixed(0)}°, тяжесть x ${cm(b.com().x)}, плечи ${cm(middle().y)}`);
      was = [now, tip];
    } else was = null;
  }
  log(seen.join('\n     '));
  upTop();
  return film(b, log, { dur: T, phases: [...c.phases, ...c.phases], levels, pose: (t) => place(t), rest: (f) => [...f, ...f.map((x) => mirrored(fig, x))], gear: () => gear });
}
