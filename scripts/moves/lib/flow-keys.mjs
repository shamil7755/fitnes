// Связка поз: тело плавно переходит из позы в позу по кругу — приветствие солнцу, виньяса, танец, комбинации движений.
// Поза задаётся условиями, а не углами: где стоят стопы и ладони, насколько согнуты колени и локти, над чем центр тяжести.
// Кадры между позами считаются по тем же условиям, поэтому стопы и ладони не скользят, а прямые руки и ноги не подгибаются на полпути.
// Пример — scripts/moves/flow.mjs, проверка готового движения (скольжение, пол, тело сквозь тело) — flow-check.mjs.
//
// flow(b, log, { keys, feet, hands, palm, floor, levels, gear }) возвращает то же, что cycle(): { frames, tempo, extra }.
//   feet  — места стоп: { имя: { x, z, yaw } } — как у Body.step (голеностоп стопы, стоящей целиком; x — от середины наружу, yaw — носок наружу);
//   hands — места ладоней на полу: { имя: { x, z, yaw, pole } } — запястье и куда смотрит локоть (для правой руки, левая — отражение);
//   palm  — раскрытая ладонь из openHand(): её пальцы, высота запястья и поворот;
//   floor — высота опоры (верх коврика); breath — на сколько ° расправляется верх спины на вдохе в долгих позах.
//
// Поза (key) — по порядку, цикл начинается с первой:
//   id, dur, hold — имя, сколько секунд тело идёт в эту позу и сколько стоит в ней. hold: 0 — проходит, не останавливаясь;
//   phase — [отрезок пути, отрезок задержки] для подписей и свечения мышц: up, top, down, touch, hold;
//   place — три условия, по которым находится таз (высота, место, наклон): { величина: число, … }, величины — MEASURES ниже;
//   by    — какие три величины ведутся плавно по дороге В эту позу (без by — те, что в place). По обе стороны проходной позы они должны быть одни и те же;
//   spine [5], neck [3] — сгибы вперёд снизу вверх, °; girdle [вперёд, вверх] — лопатки, °; body { yaw, roll, sway } — поворот, крен и сдвиг вбок (м);
//   feet  — [место, наклон подошвы] или { r, l }: 0 — стоит целиком, 60…80 — на подушечке, 149 — лежит на тыле (flow-limbs.mjs). Сменилось место — стопа шагает;
//   step  — как стопа шагает сюда: { from, to — доли пути, up — высота, м, swing — наклон подошвы на полпути, °, out — на сколько ° колено отводится наружу по дороге,
//           чтобы бедро прошло мимо живота, side — на сколько стопа уходит вбок, м } или { r, l };
//   knees — на сколько ° колено смотрит наружу от носка, число или { r, l };
//   hands — место на полу, свободная рука (см. armGoal) или { r, l };
//   reach — как рука идёт сюда: { turn: [от, до] — когда поворачивается кисть, line — запястье по прямой, а не вокруг плеча, over — через что,
//           up — на сколько поднимается ладонь, когда переступает с места на место, м;
//           aim — к какой доле пути рука уже направлена на своё место на полу: дальше её опускает корпус } или { r, l };
//   elbows [x, y, z] — куда смотрят локти, пока ладони на полу (для правой руки; без него — pole места);
//   shift — { канал: [приходит, уходит] } — насколько позже остального тела, с: голова поднимается последней — { neck: [0.25, 0] }. Канал таза — place.
// Чего у позы нет, то проходит её не останавливаясь (так можно не задавать шею в проходной позе).
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5 } from './kit.mjs';
import { SIDES, X, Y, cm, flip, flipQ } from './body.mjs';
import { armTo, bones, footing, legBy, wristOf } from './flow-limbs.mjs';

const FPS = 15;
const wrap = (t, total) => ((t % total) + total) % total;
const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Плавно от 0 до 1, пока x идёт от a до b. */
const ease = (x, a, b) => s5(clamp((x - a) / (b - a), 0, 1));
/** Горка 0 → 1 → 0 с мягкими краями. */
const hill = (x) => (x <= 0 || x >= 1 ? 0 : 16 * (x * (1 - x)) ** 2);
/** Своё значение у каждой стороны: одно на обе или { r, l }. */
const of = (v, s) => (v && !Array.isArray(v) && (v.r !== undefined || v.l !== undefined) ? v[s] : v);

/**
 * Плавный ход чисел через узлы [{ from, to, v: [числа], via }] по кругу: от from до to стоим, между узлами — разгон и торможение без рывков.
 * via — узел проходим не останавливаясь: скорость в нём берётся по соседям.
 */
export function track(nodes, total) {
  const n = nodes.length;
  if (n < 2) return () => nodes[0].v;
  const next = (i) => nodes[(i + 1) % n], prev = (i) => nodes[(i + n - 1) % n], gap = (a, b) => wrap(b.from - a.to, total) || total;
  const speed = nodes.map((k, i) => k.v.map((v, c) => {
    if (!k.via) return 0;
    const a = (v - prev(i).v[c]) / gap(prev(i), k), b = (next(i).v[c] - v) / gap(k, next(i));
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }));
  return (t) => {
    for (let i = 0; i < n; i++) {
      const x = wrap(t - nodes[i].from, total) - (nodes[i].to - nodes[i].from), T = gap(nodes[i], next(i)), k = x / T, j = (i + 1) % n;
      if (x <= 1e-9) return nodes[i].v;
      if (k > 1) continue;
      const e = s5(k), h0 = k - 6 * k ** 3 + 8 * k ** 4 - 3 * k ** 5, h1 = -4 * k ** 3 + 7 * k ** 4 - 3 * k ** 5;
      return nodes[i].v.map((v, c) => v + (nodes[j].v[c] - v) * e + T * (speed[i][c] * h0 + speed[j][c] * h1));
    }
    return nodes[0].v;
  };
}

/** Между какими узлами время t: { a, b, k } — k от 0 до 1; пока стоим, a = b. */
function between(nodes, t, total) {
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i], b = nodes[(i + 1) % nodes.length], x = wrap(t - a.from, total) - (a.to - a.from);
    if (x <= 1e-9 || nodes.length === 1) return { a, b: a, k: 0 };
    const T = wrap(b.from - a.to, total) || total;
    if (x <= T) return { a, b, k: x / T };
  }
  return { a: nodes[0], b: nodes[0], k: 0 };
}

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m), spot = (m) => new THREE.Vector3().setFromMatrixPosition(m), ONE = V(1, 1, 1);
/** Поворот «ось x — вдоль руки, y — к локтю». */
const frameOf = (dir, pole) => { const y = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(); return turnOf(new THREE.Matrix4().makeBasis(dir, y, dir.clone().cross(y))); };
/** Поворот от a к b короткой дорогой. */
const mix = (a, b, k) => (a.dot(b) < 0 ? new THREE.Quaternion(-a.x, -a.y, -a.z, -a.w) : a.clone()).slerp(b, k);
const mixArm = (a, b, k) => ({ f: mix(a.f, b.f, k), l: lerp(a.l, b.l, k), q: mix(a.q, b.q, k) });

export function flow(b, log, { keys, feet, hands, palm, floor = 0, levels, gear, breath = 0.4, fps = FPS }) {
  const { fig } = b, sole = footing(fig), n = keys.length;
  for (const s of SIDES) b.fingers[s] = palm.fingers;

  // ---------- время: всё — в целых кадрах, поэтому поза попадает точно в кадр ----------
  let clock = 0;
  const whole = (v) => Math.round(v * fps) / fps;
  keys = keys.map((k, i) => { const from = clock, to = from + whole(k.hold ?? 0); clock = to + whole(keys[(i + 1) % n].dur); return { ...k, i, from, to, via: !k.hold }; });
  const total = round(clock, 1e6), phases = [];
  for (const k of keys) {
    const next = keys[(k.i + 1) % n];
    for (const [id, from, to] of [[k.phase[1], k.from, k.to], [next.phase[0], k.to, k.to + whole(next.dur)]]) {
      if (to - from < 1e-6) continue;
      const last = phases.at(-1);
      if (last?.id === id) last.to = round(to); else phases.push({ id, from: round(from), to: round(to) });
    }
  }
  /** Узлы канала: позы, у которых он задан. */
  const nodes = (name, value) => keys.filter((k) => value(k) !== undefined).map((k) => { const [a, z] = k.shift?.[name] ?? [0, 0]; return { key: k, from: k.from + a, to: k.to + z, v: value(k), via: k.via }; });
  const numbers = (name, value, usual) => { const list = nodes(name, value); return list.length ? track(list, total) : () => usual; };

  // ---------- корпус и лопатки ----------
  const spine = numbers('spine', (k) => k.spine, [0, 0, 0, 0, 0]), neck = numbers('neck', (k) => k.neck, [0, 0, 0]), elbows = numbers('elbows', (k) => k.elbows, null);
  const girdle = numbers('girdle', (k) => k.girdle && SIDES.flatMap((s) => of(k.girdle, s)), [0, 0, 0, 0]), knees = numbers('knees', (k) => (k.knees === undefined ? undefined : SIDES.map((s) => of(k.knees, s))), [0, 0]);
  const body = numbers('body', (k) => k.body && [k.body.yaw ?? 0, k.body.roll ?? 0, k.body.sway ?? 0], [0, 0, 0]), long = keys.filter((k) => k.to - k.from >= 0.9);
  let sway = 0, prop = null;
  const posture = (t) => {
    const g = girdle(t), air = breath * long.reduce((m, k) => m + hill(wrap(t - k.from, total) / (k.to - k.from)), 0);
    b.spine = { flexion: spine(t).map((v, i) => v - (i > 2 ? air : 0)) };
    b.neck = { flexion: neck(t) };
    [b.yaw, b.roll, sway] = body(t);
    prop = elbows(t);
    SIDES.forEach((s, i) => Object.assign(b.arm[s], { protraction: g[i * 2], elevation: g[i * 2 + 1] }));
  };

  // ---------- стопы ----------
  const soles = Object.fromEntries(SIDES.map((s) => {
    const list = nodes('feet', (k) => of(k.feet, s)).map((k) => ({ ...k, spot: k.v[0], v: [k.v[1]], how: { from: 0.06, to: 0.94, up: 0.03, swing: 20, out: 0, side: 0, ...of(k.key.step, s) } })), tilt = [];
    // на полпути шага у подошвы свой наклон
    list.forEach((k, i) => {
      const next = list[(i + 1) % list.length], m = k.to + wrap(next.from - k.to, total) * (next.how.from + next.how.to) / 2;
      tilt.push(k);
      if (next.spot !== k.spot) tilt.push({ from: m, to: m, v: [next.how.swing], via: true });
    });
    return [s, { list, phi: track(tilt, total) }];
  }));
  const step = {};
  const stand = (t) => SIDES.forEach((s, i) => {
    const { a, b: z, k } = between(soles[s].list, t, total), A = feet[a.spot], B = feet[z.spot], x = a.spot === z.spot ? 0 : clamp((k - z.how.from) / (z.how.to - z.how.from), 0, 1), e = s5(x), air = hill(x);
    const at = { x: lerp(A.x, B.x, e) + air * z.how.side, z: lerp(A.z, B.z, e), yaw: lerp(A.yaw, B.yaw, e) + air * z.how.out / 2 }, phi = soles[s].phi(t)[0], yaw = rad(at.yaw + air * z.how.out / 2 + knees(t)[i]) * (s === 'r' ? 1 : -1);
    step[s] = { ...sole.place(s, { ...at, phi, floor, clear: air * (2 - air) * z.how.up, loose: Math.min(1, 3 * air) }), axis: V(Math.cos(yaw), 0, Math.sin(yaw)), at, phi, down: !(x > 0 && x < 1) };
  });

  // ---------- руки: всё считается для правой, у левой отражается ----------
  const top = fig.rig.joints[fig.rig.joints[b.id('upper_arm_r')].parent].parent, rest = fig.pose({}).world[top].clone().invert(), hip = b.id('pelvis');
  // кисть в осях запястья: чтобы пальцы не задели пол, пока рука в пути
  const skin = (() => {
    const w = fig.pose(b.angles()).world, { P } = fig.surface(w, fig.select(/^(hand|index|middle|ring|little|thumb)\w*_r$/)), inv = w[b.id('hand_r')].clone().invert(), out = [];
    for (let i = 0; i < P.length; i += 9) out.push(V(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv));
    return out;
  })();
  const lowest = (q) => { const y = Y.clone().applyQuaternion(q.clone().invert()); return skin.reduce((m, p) => Math.min(m, p.dot(y)), Infinity); };
  /** Грудная клетка этой стороны «как у правой руки». */
  const chestOf = (s) => (s === 'r' ? W[top] : new THREE.Matrix4().compose(flip(spot(W[top])), flipQ(turnOf(W[top])), ONE));
  /**
   * Куда идёт рука: { p(S), q, pole } в мире, S — плечевой сустав. Место на полу — ладонь лежит, пальцы вперёд.
   * Свободная рука держится за грудную клетку и задаётся так, будто человек стоит ровно:
   * { at: запястье (м) или aim: куда смотрит рука и bend: сгиб локтя; fingers, palm: куда смотрят пальцы и ладонь; pole: локоть }.
   */
  const armGoal = (goal, chest) => {
    if (typeof goal === 'string') {
      const h = hands[goal], a = rad(h.yaw ?? 0), p = V(-h.x, floor + palm.lift, h.z);
      return { fixed: true, p: () => p, q: palm.turn(Y, V(-Math.sin(a), 0, Math.cos(a))), pole: prop ? V(...prop) : h.pole };
    }
    const m = chest.clone().multiply(rest), r = turnOf(m), q = r.clone().multiply(palm.turn(goal.palm.clone().negate(), goal.fingers)), pole = goal.pole.clone().applyQuaternion(r);
    if (goal.at) { const p = goal.at.clone().applyMatrix4(m); return { p: () => p, q, pole }; }
    const d = goal.aim.clone().normalize().applyQuaternion(r).multiplyScalar(bones(fig, 'arm', 'r').span(goal.bend));
    return { p: (S) => S.clone().add(d), q, pole };
  };
  /** Рука в осях грудной клетки: f — куда она смотрит и куда локоть, l — плечо — запястье, q — поворот кисти. */
  const armIn = (g, S, back) => { const d = g.p(S).clone().sub(S), l = d.length(); return { f: back.clone().multiply(frameOf(d.divideScalar(l), g.pole)), l, q: back.clone().multiply(g.q) }; };
  const grips = Object.fromEntries(SIDES.map((s) => [s, nodes('hands', (k) => (k.hands === undefined ? undefined : of(k.hands, s))).map((k) => ({ ...k, how: { turn: [0, 1], ...of(k.key.reach, s) } }))]));
  const held = {}, wanted = {}, joint = {};
  /** Рука тянется к месту на полу: пока до него далеко — почти прямая, потом ладонь мягко ложится и остаётся на месте (плавный минимум из длины руки и расстояния). */
  const LONG = bones(fig, 'arm', 'r').span(8), SOFT = 0.07;
  const reaching = (d) => Math.min(d, LONG) - Math.max(0, SOFT - Math.abs(d - LONG)) ** 2 / (4 * SOFT);
  /** Рука в пути между местами A и B: вокруг плеча или по прямой. */
  const travel = (s, a, z, k, chest, A) => {
    // Направление на место на полу всё время меняется вместе с корпусом, поэтому вдали от него берётся то, каким оно было (или будет) в самой позе.
    const c = turnOf(chest), back = c.clone().invert(), B = armGoal(z.v, chest), { turn, line, over, up = 0.08, aim = 0.92 } = z.how, w = B.fixed === A.fixed || line ? s5(k) : B.fixed ? ease(k, 0, aim) : ease(k, 1 - aim, 1), from = A.fixed && a.key.seen?.[s], to = B.fixed && z.key.seen?.[s];
    const live = (g, seen, e) => { g.l = reaching(g.l); return seen ? { ...mixArm(seen, g, e), l: g.l } : g; };
    const start = (S) => { const g = armIn(A, S, back); return A.fixed ? live(g, from, 1 - ease(k, 1 - aim, 0.7)) : g; }, end = (S) => { const g = armIn(B, S, back); return B.fixed ? live(g, to, ease(k, 0.3, aim)) : g; };
    const S0 = joint[s] ? (s === 'r' ? joint[s] : flip(joint[s])) : spot(chest), q = c.clone().multiply(mix(start(S0).q, end(S0).q, B.fixed === A.fixed || line ? ease(k, ...turn) : w)), low = floor - 0.002 - lowest(q);
    let pole;
    const p = (S) => {
      let v;
      if (A.fixed && B.fixed) { // с места на место — низкой дугой
        v = A.p(S).clone().lerp(B.p(S), w);
        v.y += up * hill(k);
        pole = A.pole.clone().normalize().lerp(B.pole.clone().normalize(), w);
      } else if (line) { // over — точка у груди, к которой тянется путь
        const pa = A.p(S), pb = B.p(S), m = over ? over.clone().applyMatrix4(chest.clone().multiply(rest)) : pa.clone().lerp(pb, 0.5);
        v = pa.clone().multiplyScalar((1 - w) ** 2).addScaledVector(m, 2 * w * (1 - w)).addScaledVector(pb, w * w);
        pole = A.pole.clone().normalize().lerp(B.pole.clone().normalize(), w);
      } else { // over — { aim, pole }: направление, к которому рука отклоняется по дороге
        const g = start(S), h = end(S), o = over && frameOf(over.aim.clone().normalize(), over.pole), f = c.clone().multiply(o ? mix(mix(g.f, o, w), mix(o, h.f, w), w) : mix(g.f, h.f, w));
        v = X.clone().applyQuaternion(f).multiplyScalar(lerp(g.l, h.l, w)).add(S);
        pole = Y.clone().applyQuaternion(f);
      }
      v.y = Math.max(v.y, low);
      return v;
    };
    return { p, q, pole: () => pole };
  };
  /** Поставить обе руки туда, где они должны быть в момент t при нынешнем положении груди. */
  const arms = (t) => SIDES.forEach((s) => {
    const right = s === 'r', own = right ? (v) => v.clone() : flip, { a, b: z, k } = between(grips[s], t, total), chest = chestOf(s), A = armGoal(a.v, chest), g = a.v !== z.v && k > 0 ? travel(s, a, z, k, chest, A) : { ...A, pole: () => A.pole };
    held[s] = !!g.fixed;
    wanted[s] = { p: (S) => own(g.p(own(S))), q: right ? g.q.clone() : flipQ(g.q), pole: () => own(g.pole()) };
    joint[s] = armTo(b, s, wanted[s], { chest: W[top] }).S;
  });
  const legs = () => SIDES.map((s) => legBy(b, s, step[s], W[hip]));

  // ---------- таз: три условия — три неизвестных ----------
  let W = null; // кости при нынешних углах; после рук и ног обновляются через look()
  const look = () => { W = b.world(); };
  const J = (name) => fig.joint(W, name), side = (name) => (/\.[rl]$/.test(name) ? [name.slice(-1)] : SIDES), root = (name) => name.replace(/\.[rl]$/, '');
  const legSpan = (s) => J('thigh_' + s).distanceTo(step[s].p), armSpan = (s) => joint[s].distanceTo(wanted[s].p(joint[s]));
  const under = () => { const on = SIDES.filter((s) => step[s].down && step[s].phi < 5); return mean((on.length ? on : SIDES).map((s) => b.arch(step[s].at))); };
  /**
   * MEASURES — чем задаётся место таза. knee, elbow — сгиб колена и локтя, ° (knee.r, elbow.l — одна сторона); pitch — наклон таза вперёд, °; y, z — его высота и место, м;
   * com — центр тяжести от середины стоящих стоп, м (плюс — вперёд); line — излом тела в тазу, °: 0 — корпус продолжает ноги, плюс — согнут, минус — прогнут;
   * shoulder — высота плечевых суставов, м; over — на сколько плечи впереди запястий, м.
   */
  const MEASURES = {
    knee: { read: (l) => mean(l.map((s) => bones(fig, 'leg', s).bend(legSpan(s)))), miss: (l, v) => mean(l.map((s) => legSpan(s) - bones(fig, 'leg', s).span(v))) },
    elbow: { arms: true, read: (l) => mean(l.map((s) => bones(fig, 'arm', s).bend(armSpan(s)))), miss: (l, v) => mean(l.map((s) => armSpan(s) - bones(fig, 'arm', s).span(v))) },
    pitch: { k: 0.01, read: () => b.pitch }, y: { read: () => b.hips(W).y }, z: { read: () => b.hips(W).z },
    com: { arms: true, legs: true, read: () => b.com([], W).z - under() },
    line: { k: 0.01, read: (l) => b.pitch - mean(l.map((s) => { const h = J('thigh_' + s).sub(step[s].p); return deg(Math.atan2(h.z, h.y)); })) },
    shoulder: { arms: true, read: (l) => mean(l.map((s) => joint[s].y)) - floor }, over: { arms: true, read: (l) => mean(l.map((s) => joint[s].z - wanted[s].p(joint[s]).z)) },
  };
  const read = (name) => MEASURES[root(name)].read(side(name));
  const solve = (t, names, values) => {
    // Если среди условий есть колено, таз ищется «от ноги» — её наклоном и сгибом колена: у почти прямой ноги высота таза — плохая неизвестная.
    const M = names.map((x) => MEASURES[root(x)]), L = names.map(side), needArms = M.some((m) => m.arms), needLegs = M.some((m) => m.legs), bent = names.find((x) => root(x) === 'knee'), from = bent && side(bent)[0], leg = from && bones(fig, 'leg', from);
    const put = (u) => {
      b.pitch = deg(u[0]);
      look();
      const h = b.hips(W), to = V(sway, u[1], u[2]);
      if (from) { const o = J('thigh_' + from).sub(h), A = step[from].p, d = Math.sqrt(Math.max(0, leg.span(Math.max(0, u[2] * 57.3)) ** 2 - (sway + o.x - A.x) ** 2)); to.set(sway, A.y + d * Math.cos(u[1]) - o.y, A.z + d * Math.sin(u[1]) - o.z); }
      b.shift.add(to.sub(h));
      look();
    };
    const set = (u) => {
      put(u);
      if (needArms) arms(t);
      if (needLegs) { legs(); look(); }
      return M.map((m, i) => (m.miss ? m.miss(L[i], values[i]) : (m.read(L[i]) - values[i]) * (m.k ?? 1)));
    };
    look();
    const h0 = b.hips(W), a0 = from && J('thigh_' + from).sub(step[from].p);
    let u = from ? [rad(b.pitch), Math.atan2(a0.z, a0.y), Math.max(0.5, leg.bend(a0.length())) / 57.3] : [rad(b.pitch), h0.y, h0.z], r = set(u), size = Math.hypot(...r);
    for (let it = 0; it < 40 && size > 1e-8; it++) {
      const D = u.map((_, k) => { const x = [...u]; x[k] += 1e-4; return set(x).map((v, i) => (v - r[i]) / 1e-4); }), d = cramer(D, r);
      if (!d) break;
      let k = Math.min(1, 0.2 / Math.max(...d.map(Math.abs))), better = false;
      for (; k > 1e-4 && !better; k /= 2) { const x = u.map((v, i) => v - d[i] * k), q = set(x), len = Math.hypot(...q); if (len < size) { u = x; r = q; size = len; better = true; } }
      if (!better) break;
    }
    put(u);
    arms(t);
    const l = legs();
    look();
    return { legs: l, size };
  };

  // ---------- позы: каждая — из предыдущей, маленькими шагами; первой решается та, у которой наклон таза известен ----------
  const set = (t) => { posture(t); stand(t); }, every = ['knee', 'knee.r', 'knee.l', 'elbow', 'elbow.r', 'elbow.l', 'pitch', 'y', 'z', 'com', 'line', 'shoulder', 'over'], found = [], first = Math.max(0, keys.findIndex((k) => k.place.pitch !== undefined)), k0 = keys[first];
  set(k0.from);
  b.pitch = k0.place.pitch ?? 0;
  b.hipsAt(V(0, floor + 0.86, mean(SIDES.map((s) => step[s].p.z))));
  solve(k0.from, Object.keys(k0.place), Object.values(k0.place));
  for (let i = first + 1; i <= first + n; i++) {
    const k = keys[i % n], names = Object.keys(k.place), goal = Object.values(k.place), T = whole(k.dur), t0 = keys[(i - 1) % n].to, was = names.map(read);
    if (names.length !== 3) throw new Error(`поза ${k.id}: нужно три условия, а не ${names.length}`);
    let r;
    for (let j = 1; j <= 24; j++) { set(t0 + T * j / 24); r = solve(t0 + T * j / 24, names, goal.map((g, c) => lerp(was[c], g, s5(j / 24)))); }
    k.m = Object.fromEntries(every.map((x) => [x, read(x)]));
    k.seen = Object.fromEntries(SIDES.map((s) => { const g = grips[s].find((x) => x.key.i === k.i), c = chestOf(s); return [s, g && armIn(armGoal(g.v, c), s === 'r' ? joint[s] : flip(joint[s]), turnOf(c).invert())]; }));
    found[k.i] = `${describe(k)}${r.size > 1e-6 ? `  НЕ СХОДИТСЯ ${(r.size * 1000).toFixed(1)}` : ''}`;
  }
  log('поза: таз — высота, место, наклон | колени | локти, предплечье, запястье (к мизинцу) | плечи — высота, впереди запястий | центр тяжести от середины стоп');
  found.forEach((f, i) => log(`  ${keys[i].id.padEnd(8)} ${keys[i].from.toFixed(2).padStart(5)} с: ${f}`));

  // ---------- кадры ----------
  const spans = keys.map((k) => { const [a, z] = k.shift?.place ?? [0, 0]; return { key: k, from: k.from + a, to: k.to + z, via: k.via }; }), paths = Object.fromEntries(every.map((x) => [x, track(spans.map((k) => ({ ...k, v: [k.key.m[x]] })), total)]));
  const led = (k) => k.by ?? Object.keys(k.place);
  for (const k of keys) if (k.via && led(k).join() !== led(keys[(k.i + 1) % n]).join()) log(`ВНИМАНИЕ: поза ${k.id} проходная, а до и после неё ведутся разные величины`);
  let short = 0, where = '', loose = 0;
  const pose = (t) => {
    const names = led(between(spans, t, total).b.key), goal = names.map((x) => paths[x](t)[0]);
    set(t);
    const r = solve(t, names, goal);
    if (r.size > Math.max(1e-6, loose)) { loose = r.size; log(`  ${t.toFixed(2)} с: ${names.join()} — нужно ${goal.map((v) => v.toFixed(3)).join(' ')}, вышло ${names.map((x) => read(x).toFixed(3)).join(' ')}`); }
    SIDES.forEach((s, i) => { if (r.legs[i].miss > short) { short = r.legs[i].miss; where = `нога ${s} на ${t.toFixed(2)} с`; } });
    return { at: Object.fromEntries(SIDES.filter((s) => held[s]).map((s) => [s, b.holds[s].at.clone().applyMatrix4(new THREE.Matrix4().compose(wanted[s].p(joint[s]), wanted[s].q, ONE))])) };
  };
  for (let i = Math.round(k0.from * fps), end = Math.round(total * fps); i < 2 * end; i += 3) pose((i % end) / fps); // круг на разгон: от первой решённой позы до начала связки
  const { frames } = b.repeat({ total }, pose, { log, fps });
  log(`связка ${total.toFixed(2)} с, отрезков ${phases.length}; ${short > 0.5 ? `НОГА НЕ ДОСТАЁТ ${short.toFixed(0)} мм (${where})` : 'ноги везде достают'}`);
  return { frames, tempo: { total, phases }, extra: { hull: hull(fig, frames), levels, gear: gear(frames, keys) } };

  function describe({ m }) {
    const w = SIDES.map((s) => wristOf(b, s)), one = (f) => { const [r, l] = SIDES.map((s, i) => f(s, i).toFixed(0)); return r === l ? r : `${r}/${l}`; };
    return `${cm(m.y)} ${cm(m.z)}, ${m.pitch.toFixed(0)}° | ${one((s) => b.leg[s].shin.flexion)} | ${one((s) => b.arm[s].elbow)}, ${one((s) => b.arm[s].supination)}, ${one((s, i) => w[i][0])} (${one((s, i) => w[i][1])}) | ${cm(m.shoulder)} ${cm(m.over)} | ${cm(m.com)}`;
  }
}

/** Решение трёх уравнений: D[k] — как меняются ошибки r от k-й неизвестной. */
function cramer(D, r) {
  const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]), d = det(...D);
  return Math.abs(d) < 1e-14 ? null : [det(r, D[1], D[2]) / d, det(D[0], r, D[2]) / d, det(D[0], D[1], r) / d];
}

/** Крайние точки тела за всю связку, в 26 направлениях: bake.mjs смотрит только восемь кадров, а поз больше. */
export function hull(fig, frames, every = 3) {
  const D = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((d) => d.some(Boolean)), best = D.map(() => -Infinity), point = D.map(() => null);
  for (let i = 0; i < frames.length; i += every) {
    const { P } = fig.surface(frames[i].world), n = P.length;
    for (let k = 0; k < D.length; k++) {
      const [x, y, z] = D[k];
      let m = best[k], at = -1;
      for (let v = 0; v < n; v += 3) { const d = P[v] * x + P[v + 1] * y + P[v + 2] * z; if (d > m) { m = d; at = v; } }
      if (at >= 0) { best[k] = m; point[k] = [P[at], P[at + 1], P[at + 2]]; }
    }
  }
  return [...new Set(point.map((p) => p.map((v) => round(v, 1e3)).join()))].map((s) => s.split(',').map(Number));
}
