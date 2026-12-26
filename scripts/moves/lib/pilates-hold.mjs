// Кисть держит голень: место хвата задаётся на самой ноге, пальцы ложатся на кожу, рука едет вместе с ногой и не проходит сквозь тело.
import * as THREE from 'three';
import { V, deg, lerp, rad } from './kit.mjs';
import { along, at, cm, elbowTo, facing } from './body.mjs';
import { gripFor } from './grip.mjs';
import { minimize } from './solve.mjs';

const FINGERS = ['index', 'middle', 'ring', 'little'], CELL = 0.012;
const cellOf = (x, y, z) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;

/**
 * Расстояние до облака точек кожи P с нормалями N: dist(x, y, z) — м (минус — внутри тела); дальше far не ищет.
 * dist.n — нормаль в найденной точке: куда выходить из тела.
 */
function cloud(P, N) {
  const grid = new Map(), n = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) { const k = cellOf(P[i], P[i + 1], P[i + 2]), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
  const dist = (x, y, z, far = 0.036) => {
    let best = far * far, id = -1;
    const m = Math.ceil(far / CELL);
    for (let r = 0; r <= m; r++) {
      if (id >= 0 && best < ((r - 1) * CELL) ** 2) break;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
        if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== r) continue;
        const l = grid.get(cellOf(x + a * CELL, y + b * CELL, z + c * CELL));
        if (l) for (const i of l) { const d = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2; if (d < best) { best = d; id = i; } }
      }
    }
    if (id < 0) return far;
    n[0] = N[id]; n[1] = N[id + 1]; n[2] = N[id + 2];
    const s = (x - P[id]) * n[0] + (y - P[id + 1]) * n[1] + (z - P[id + 2]) * n[2], d = Math.sqrt(best);
    return d < 0.007 ? s : Math.sign(s) * d; // рядом с поверхностью — до её плоскости
  };
  return Object.assign(dist, { n });
}
/** Кожа участка в нынешней позе. */
export const skin = (fig, world, part) => { const { P, N } = fig.surface(world, part); return cloud(P, N); };
/** Самое близкое место участка part к коже: расстояние, м. */
export function nearest(fig, world, part, dist, far) { const { P } = fig.surface(world, part); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, dist(P[i], P[i + 1], P[i + 2], far)); return m; }

/** Сечение голени на расстоянии s от колена: середина и радиус по коже. */
function section(b, leg, s, world) {
  const k = b.joint('shin_' + leg, world), a = b.joint('foot_' + leg, world), d = a.clone().sub(k).normalize(), c = k.clone().addScaledVector(d, s);
  const P = b.surface(b.patch('limb_' + leg, new RegExp(`^(shin|thigh|foot)(_ease\\d)?_${leg}`)), world), pts = [];
  for (let i = 0; i < P.length; i += 3) { const v = V(P[i], P[i + 1], P[i + 2]).sub(c), h = v.dot(d); if (Math.abs(h) < 0.008 && v.length() < 0.13) pts.push(v.addScaledVector(d, -h)); }
  const mid = pts.reduce((m, v) => m.add(v), V(0, 0, 0)).divideScalar(pts.length);
  const r = pts.reduce((m, v) => m + v.distanceTo(mid), 0) / pts.length;
  return { c: c.add(mid), d, r };
}

/** Ладонь правой кисти по частям: основание, середина, основания указательного, мизинца и большого пальца. */
const palmParts = (b) => (b.part.palms ??= (() => {
  const { fig } = b, h = fig.joint(fig.pose({}).world, 'hand_r'), pick = (re, keep) => fig.select(re, (p, n) => n[2] > 0 && keep(p[0] - h.x, p[1] - h.y), 0.45);
  return [pick(/^hand_r$/, (x, y) => y > -0.035), pick(/^hand_r$/, (x, y) => y < -0.03 && y > -0.075), pick(/^(hand|index_01)_r$/, (x, y) => y < -0.065 && x < -0.012), pick(/^(hand|little_01)_r$/, (x, y) => y < -0.06 && x > 0.004), fig.select(/^thumb_01_r$/)];
})());

/** Большой палец лежит рядом с ладонью, как у расслабленной кисти: из такого положения он не цепляется за ногу, когда рука отходит. */
export const THUMB = { thumb_01: { flexion: -14, abduction: -2, rotation: 0 }, thumb_02: { flexion: 6 }, thumb_03: { flexion: 6 } };

/**
 * Правая кисть берётся за голень ноги leg: s — место середины ладони от колена, м. Задано только необходимое: ладонь лежит на коже (press — насколько вдавлены мягкие ткани, мм);
 * как она повёрнута вокруг голени и насколько наискось лежит, выбирает сама рука — так, чтобы запястье оставалось прямым.
 * out — с какой стороны подвести кисть (мир), pole — куда смотрит локоть, thumb: 1 — большой палец к колену, −1 — к стопе, slant — желаемый наклон пальцев к стопе, °, turn и tilt — насколько твёрдо держатся сторона и наклон.
 * starts — с какого разворота предплечья начинать подбор, ° (берётся лучший), seat — насколько важно, чтобы лежали части ладони (palmParts).
 * Возвращает хват в осях голени: { fingers, place(world) → { p, q } } — где запястье и как повёрнута кисть в любой позе ноги.
 */
export function holdShin(b, { leg, s, out, pole, thumb = 1, slant = 0, press = 2, turn = 0.1, tilt = 0.15, wrist = 0, stiff = 6, elbow = 100, starts = [60, 0, -60], seat = [0.15, 0.8, 0.8, 0.8, 0] }, log) {
  const { fig } = b, world = b.world(), { c, d, r } = section(b, leg, s, world), n = out.clone().addScaledVector(d, -out.dot(d)).normalize();
  const axis = d.clone().multiplyScalar(thumb), dist = skin(fig, world, b.patch('limb_' + leg)), lim = { hand: [-55, 45], deviation: [-20, 26] }, parts = palmParts(b);
  // пальцы идут поперёк голени, наискось к стопе на slant
  const lay = (h) => axis.clone().multiplyScalar(Math.cos(rad(slant))).addScaledVector(h.palm.clone().cross(d).normalize(), Math.sin(rad(slant)));
  const natural = (h, k = turn) => [along(h.dir, lay(h), 57 * tilt), across(h.palm.clone().negate(), n).map((v) => v * 57 * k), elbowTo(h, pole, elbow)];
  const g = gripFor(fig, r + 0.004, slant);
  b.grasp({ ...g, slant }, ['r']); b.fingers.r = { ...g.grip, ...THUMB };
  const gaps = (w) => parts.map((p) => nearest(fig, w, p, dist, 0.05) * 1000), bones = [...FINGERS, 'thumb'].flatMap((f) => [1, 2, 3].map((k) => phalanx(b, f, k)));
  const palm = (w) => gaps(w).map((v, i) => (v + press) * (v < -press ? 1 : seat[i])), inside = (w, from) => bones.slice(from).map((p) => Math.min(0, nearest(fig, w, p, dist, 0.04) * 1000 + 1.5));
  // несколько начал с разным разворотом предплечья: сначала — как за круглую рукоять, потом — по настоящей коже
  const [res] = starts.map((twist) => {
    b.aimAt('r', c.clone().addScaledVector(n, r + 0.03).addScaledVector(pole, 0.06), pole, twist);
    for (const k of [3, 1, turn]) b.reach('r', (h) => [at(h.hold, c), h.palm.dot(d) * 57, ...natural(h, k)], { wrist, stiff: stiff / k ** 0.5, iters: 50, lim });
    const { error } = b.reach('r', (h) => [palm(h.world), inside(h.world, 12), h.hold.clone().sub(c).dot(d) * 500, ...natural(h)], { wrist, stiff, iters: 60, lim });
    return { error, arm: b.arm.r };
  }).sort((p, q) => p.error - q.error);
  b.arm.r = res.arm;
  // пальцы ложатся на кожу, потом кисть сама сдвигается так, чтобы ни одна фаланга не входила в голень, — и ещё раз
  for (let lap = 0; lap < 3; lap++) {
    b.fingers.r = wrap(b, b.fingers.r, dist);
    if (lap < 2) b.reach('r', (h) => [palm(h.world), inside(h.world, 0), h.hold.clone().sub(c).dot(d) * 300, ...natural(h)], { wrist, stiff, iters: 8, lim });
  }
  const h = b.hand('r'), m = h.world[b.id('shin_' + leg)], inv = m.clone().invert(), back = new THREE.Quaternion().setFromRotationMatrix(m).invert();
  const local = { p: h.wrist.clone().applyMatrix4(inv), q: back.multiply(new THREE.Quaternion().setFromRotationMatrix(h.m)) };
  log?.(`хват за голень ${leg}, ${cm(s)} см от колена: радиус ${cm(r)} см, ладонь с стороны ${h.palm.clone().negate().toArray().map((v) => v.toFixed(2)).join(' ')}, до кожи ${gaps(h.world).map((v) => v.toFixed(0)).join('/')} мм, пальцы наискось ${deg(Math.acos(Math.min(1, h.dir.dot(axis)))).toFixed(0)}°, ошибка ${res.error.toFixed(1)}, ${b.text()}, локоть ${h.elbow.toArray().map(cm).join(' ')}; фаланги до кожи ${bones.map((p) => (nearest(fig, h.world, p, dist) * 1000).toFixed(0)).join(' ')} мм`);
  return {
    leg, fingers: b.fingers.r, local, arm: b.arm.r,
    place(w) { const M = w[b.id('shin_' + leg)]; return { p: local.p.clone().applyMatrix4(M), q: new THREE.Quaternion().setFromRotationMatrix(M).multiply(local.q) }; },
  };
}
/** Насколько направление a отклонилось от n: две составляющие поперёк. */
const across = (a, n) => { const v = a.clone().addScaledVector(n, -a.dot(n)); return [v.x, v.y, v.z]; };

const phalanx = (b, f, k) => b.patch(`${f}${k}`, new RegExp(`^${f}_0${k}_r$`), undefined, 0.34);

/** Подвинуть пальцы правой кисти, пока каждая фаланга не ляжет на кожу dist (skin): кисть уже стоит на месте. soft — насколько подушечки вдавлены, мм. */
export function wrap(b, fingers, dist, { soft = 0.7, keep = 0.03, thumb = true } = {}, log) {
  const { fig } = b, out = structuredClone(fingers), part = (f, k) => phalanx(b, f, k);
  const gaps = (f) => { b.fingers.r = out; const w = b.world(); return [1, 2, 3].map((k) => nearest(fig, w, part(f, k), dist) * 1000); };
  let was = null;
  for (const f of FINGERS) { // от почти прямого пальца к согнутому: берётся то начало, от которого он лёг лучше; соседние пальцы согнуты похоже. Которому не до чего дотянуться, остаётся расслабленным
    const names = [1, 2, 3].map((k) => `${f}_0${k}`), set = (x) => names.forEach((n, i) => { out[n] = { ...out[n], flexion: x[i] }; });
    const [r] = [[-4, 8, 5], [15, 20, 12], [32, 38, 22]].map((x0) => minimize(x0, (x) => { set(x); return [...gaps(f).map((g, i) => (g > 0 ? 10 * Math.tanh((g + soft) / 10) : g + soft) * [0.5, 0.7, 1][i]), ...x.map((v, i) => (v - (was?.[i] ?? x0[i])) * keep), (x[2] - x[1] * 0.6) * 0.03, Math.max(0, x[0] - 45) * 0.2, Math.max(0, x[1] - 55) * 0.2]; }, [[-12, 90], [2, 100], [0, 65]], { h: 0.2, iters: 30 })).sort((p, q) => p.cost - q.cost);
    set(was = r.x);
  }
  if (thumb) { // большой палец лежит на коже рядом с ладонью и не проходит внутрь
    const x0 = [out.thumb_01.flexion, out.thumb_01.abduction, out.thumb_02.flexion, out.thumb_03.flexion];
    const set = (x) => { out.thumb_01 = { ...out.thumb_01, flexion: x[0], abduction: x[1] }; out.thumb_02 = { flexion: x[2] }; out.thumb_03 = { flexion: x[3] }; };
    const best = minimize(x0, (x) => { set(x); const g = gaps('thumb').map((v) => v + soft); return [Math.min(0, g[0]), g[1] * (g[1] < 0 ? 1 : 0.15), g[2] * (g[2] < 0 ? 1 : 0.4), ...x.map((v, i) => (v - x0[i]) * 0.12)]; }, [[-20, 45], [-8, 58], [-8, 50], [-5, 55]], { h: 0.2, iters: 40 });
    set(best.x);
  }
  log?.(`пальцы до кожи, мм: ${[...FINGERS, 'thumb'].map((f) => `${f} ${gaps(f).map((g) => g.toFixed(0)).join('/')}`).join(', ')}`);
  return out;
}
/** Ближайшее к fingers положение пальцев правой кисти, в котором ни одна фаланга не ближе room (м) к коже dist. */
function apart(b, fingers, dist, room) {
  const { fig } = b, out = structuredClone(fingers), LIMITS = { index: [[-25, 90], [0, 100], [0, 65]], thumb: [[-20, 45], [-8, 58], [-8, 50], [-5, 55]] };
  for (const f of [...FINGERS, 'thumb']) {
    const names = [1, 2, 3].map((k) => `${f}_0${k}`), dofs = f === 'thumb' ? [[names[0], 'flexion'], [names[0], 'abduction'], [names[1], 'flexion'], [names[2], 'flexion']] : names.map((n) => [n, 'flexion']);
    const x0 = dofs.map(([n, d]) => out[n]?.[d] ?? 0), set = (x) => dofs.forEach(([n, d], i) => { out[n] = { ...out[n], [d]: x[i] }; });
    const gaps = () => { b.fingers.r = out; const w = b.world(); return [1, 2, 3].map((k) => Math.min(0, nearest(fig, w, phalanx(b, f, k), dist, 0.036) - room) * 1000); };
    if (gaps().every((g) => g > -0.5)) continue;
    set(minimize(x0, (x) => { set(x); return [...gaps(), ...x.map((v, i) => (v - x0[i]) * 0.05)]; }, LIMITS[f] ?? LIMITS.index, { h: 0.2, iters: 15 }).x);
  }
  return out;
}
/** Пальцы между двумя положениями. */
export const mixHand = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Object.fromEntries(Object.keys({ ...a[n], ...c[n] }).map((d) => [d, lerp(a[n][d] ?? 0, c[n]?.[d] ?? 0, k)]))]));

/** Кривая от a до c: сначала вдоль off, в конце — со стороны on. */
const bend = (a, off, on, c, k) => { const m = 1 - k; return a.clone().multiplyScalar(m ** 3 + 3 * m * m * k).addScaledVector(off, 3 * m * m * k).addScaledVector(c, 3 * m * k * k + k ** 3).addScaledVector(on, 3 * m * k * k); };
/** Мягкий предел: сначала ровно следует за e, потом останавливается у m. */
export const upTo = (e, m) => m * (1 - Math.exp(-e / m));

/**
 * Ноги меняются местами, а руки перехватывают голень: полцикла одна сторона делает то же, что потом другая.
 * n — кадров в цикле (чётное), leg(b, i) ставит правую ногу в кадре i, trunk(b, i) — корпус; away(b, side, e) ставит ногу стороны side, вытянутую на долю e (0 — в руках).
 * hand(i) → { from, to, k, open, via: [off, on], pole, free: [e от, e к] } — где правая кисть: from и to — хваты (holdShin), k — доля пути между ними, off и on — куда она отходит от одной голени и откуда подходит к другой (мир, м),
 * open — раскрыты ли пальцы, free — насколько вытянуты эти ноги: пока кисть отходит, она ещё чуть-чуть едет за ногой.
 * Дальше путь правится сам: пока кисть или предплечье ближе margin к ногам, корпусу или другой руке, он плавно отодвигается; недостижимые места — тоже.
 * span — дальше от плеча запястье не уходит, м: у выпрямленной руки плечо и предплечье прокручиваются вокруг себя.
 * Возвращает put(i): поставить весь кадр.
 */
export function swap(b, { n, leg, trunk, away, hand, spread, wrist = 0, margin = 0.007, laps = 16, span = 0.49 }, log) {
  const { fig } = b, half = n / 2, legs = [], arms = [], long = [], plan = [], own = [], mirrored = (what) => b.mirror('r', [what]);
  for (let i = 0; i < n; i++) { trunk(b, i); leg(b, i); legs.push(b.leg.r); }
  const stand = (i) => { trunk(b, i); b.leg.r = legs[(i + half) % n]; mirrored('leg'); b.leg.r = legs[i]; };
  for (let i = 0; i < n; i++) {
    const h = hand(i), spot = (hold, e) => { trunk(b, i); away(b, hold.leg, e); return hold.place(b.world()); };
    const a = spot(h.from, h.free[0]), c = h.k ? spot(h.to, h.free[1]) : a;
    plan.push({ ...h, path: bend(a.p, h.via[0], h.via[1], c.p, h.k), off: V(0, 0, 0), q: a.q.clone().slerp(c.q, h.k), mixed: mixHand((h.k < 0.5 ? h.from : h.to).fingers, spread, h.open), moves: h.k > 0 && h.k < 1 });
  }
  // сколько кадров до ближайшего касания: у самой голени кисть уже лежит на ней (room — сколько до тела можно подпустить), а поправка сходит на нет (soft), и рука ложится плавно
  plan.forEach((h, i) => {
    let k = h.moves ? 1 : 0;
    while (k && plan[(i + k) % n].moves && plan[(i - k + n) % n].moves) k++;
    const x = Math.min(1, k / 6);
    h.soft = x * x * (3 - 2 * x); h.room = lerp(-0.012, margin, Math.min(1, k / 5)); h.grip = h.mixed;
  });
  const move = b.patch('armThin', /^(forearm|radius|hand|index|middle|ring|little|thumb)(_0\d)?(_ease\d)?_r/), body = b.patch('bodyLegs', /^(pelvis|spine|neck|head|thigh|shin|foot|toes)/);
  const points = thin(move, 6), others = plan.map((h, i) => { if (!h.moves) return null; stand(i); return skin(fig, b.world(), body); });
  let worst = 0, turned = 0;
  const arm = (i, iters = 30, elbow = null) => {
    const h = plan[i], p = h.path.clone().addScaledVector(h.off, h.soft);
    stand(i); b.fingers.r = h.grip;
    if (arms[i]) b.arm.r = arms[i]; else if (!i) b.arm.r = h.from.arm;
    const r = b.reach('r', (x) => [at(x.wrist, p), facing(x.m, h.q, elbow ? 8 : 22), elbow ? at(x.elbow, elbow, 500) : elbowTo(x, h.pole, 90)], { wrist, stiff: 0.3, iters, lim: { hand: [-75, 60], deviation: [-28, 34] } }), t = b.plant('r', h.q), w = b.world();
    arms[i] = b.arm.r; own[i] = fig.surface(w, points);
    long[i] = b.joint('hand_r', w).sub(b.joint('upper_arm_r', w));
    return { ...r, tilt: t, short: b.joint('hand_r', w).sub(p) };
  };
  for (let j = -n; j < n; j++) { const i = (j + n) % n; arm(i); arms[(i + 1) % n] ??= j < 0 ? arms[i] : undefined; }
  // пальцы, которые на ходу задели бы ногу, отводятся ровно настолько, чтобы не задеть
  const loosen = () => plan.forEach((h, i) => {
    if (!h.moves) return;
    stand(i); b.arm.r = arms[i];
    b.fingers.r = h.grip = apart(b, h.mixed, others[i], Math.min(0.004, Math.max(-0.0025, h.room)));
    own[i] = fig.surface(b.world(), points);
  });
  const even = (list, k) => { const was = list.map((v) => v.clone()); list.forEach((v, i) => { if (plan[i].moves) v.multiplyScalar(1 - k).addScaledVector(was[(i + 1) % n], k / 2).addScaledVector(was[(i - 1 + n) % n], k / 2); }); };
  let deep = 0, lap = 0;
  for (; lap < laps; lap++) {
    if (lap % 4 === 0) loosen();
    const push = plan.map(() => V(0, 0, 0));
    deep = 0;
    plan.forEach((h, i) => {
      if (!h.moves) return;
      const { P } = own[i], o = own[(i + half) % n], left = cloud(mirrorX(o.P), mirrorX(o.N)), sum = V(0, 0, 0);
      let total = 0, most = 0;
      for (const dist of [others[i], left]) for (let k = 0; k < P.length; k += 3) {
        const d = h.room - dist(P[k], P[k + 1], P[k + 2], 0.045);
        if (d > 0) { const w = d ** 3; sum.addScaledVector(V(...dist.n), w * d); total += w; most = Math.max(most, d); }
      }
      if (total) push[i].addScaledVector(sum, 1 / total);
      const far = Math.max(0, long[i].length() - span);
      if (far && h.soft > 0.9) { push[i].addScaledVector(long[i].clone().normalize(), -far); most = Math.max(most, far * 0.4); }
      deep = Math.max(deep, most);
    });
    if (deep < 0.002) break;
    for (let k = 0; k < 3; k++) even(push, 0.5);
    plan.forEach((h, i) => { if (h.moves) h.off.addScaledVector(push[i], 1.5); });
    even(plan.map((h) => h.off), 0.2); // весь путь остаётся плавным, у голеней поправка сходит на нет
    plan.forEach((h, i) => { if (h.moves) { const { short } = arm(i, 8); if (short.length() > 0.004) h.off.addScaledVector(short, 0.5); } });
  }
  // локоть идёт плавно: его путь сглаживается, и рука подбирается ещё раз
  const elbows = plan.map((_, i) => { arm(i); return b.joint('forearm_r'); });
  for (let k = 0; k < 4; k++) even(elbows, 0.5);
  plan.forEach((h, i) => { const r = arm(i, 30, h.moves ? elbows[i] : null); worst = Math.max(worst, r.short.length() * 1000); turned = Math.max(turned, r.tilt); });
  loosen();
  for (let k = 0; k < 3; k++) { const was = plan.map((h) => h.grip); plan.forEach((h, i) => { if (h.moves) h.grip = mixHand(mixHand(was[(i + 1) % n], was[(i - 1 + n) % n], 0.5), was[i], 0.5); }); } // и пальцы без рывков
  log?.(`руки: путь поправлен за ${lap} кругов, осталось тесноты ${(deep * 1000).toFixed(1)} мм, наибольшая поправка ${cm(Math.max(...plan.map((h) => h.off.length())))} см; рука вытянута до ${cm(Math.max(...long.map((v) => v.length())))} см, запястье от пути до ${worst.toFixed(1)} мм, кисть довёрнута не больше чем на ${turned.toFixed(0)}°`);
  return (i) => {
    stand(i);
    b.arm.r = arms[(i + half) % n]; mirrored('arm'); b.fingers.l = plan[(i + half) % n].grip;
    b.arm.r = arms[i]; b.fingers.r = plan[i].grip;
  };
}
/** Каждая k-я точка участка: для касания хватает, а считается быстрее. */
const thin = (part, k) => {
  const ids = part.ids.filter((_, i) => i % k === 0), take = (a, n) => { const o = new a.constructor(ids.length * n); for (let i = 0; i < ids.length; i++) for (let e = 0; e < n; e++) o[i * n + e] = a[i * k * n + e]; return o; };
  return { ids, P: take(part.P, 3), N: take(part.N, 3), J: take(part.J, 4), W: take(part.W, 4) };
};
const mirrorX = (a) => { const o = a.slice(); for (let i = 0; i < o.length; i += 3) o[i] = -o[i]; return o; };

/** Сустав, за которым точка следует больше всего. */
const jointOf = (rig, part, i) => { let k = 0; for (let e = 1; e < 4; e++) if (part.W[i * 4 + e] > part.W[i * 4 + k]) k = e; return rig.joints[part.J[i * 4 + k]].name; };

/** Не проходят ли кисти сквозь тело: по кадрам — самое близкое место правой кисти к ногам, корпусу и другой руке, мм. */
export function clearance(b, frames, log, { every = 1, limit = 3 } = {}) {
  const { fig, rig } = b, pick = (n, re) => b.patch(n, re);
  const hand = thin(pick('handAll', /^(hand|index|middle|ring|little|thumb)(_0\d)?_r/), 3), fore = thin(pick('foreAll', /^(forearm|radius)(_ease\d)?_r/), 3);
  const others = { 'правая нога': pick('legAll_r', /^(thigh|shin|foot|toes)(_ease\d)?_r/), 'левая нога': pick('legAll_l', /^(thigh|shin|foot|toes)(_ease\d)?_l/), корпус: pick('bodyAll', /^(pelvis|spine|neck|head)/), 'левая рука': pick('armAll_l', /^(forearm|radius|hand|index|middle|ring|little|thumb)(_0\d)?(_ease\d)?_l/) };
  const rows = [];
  frames.forEach((f, i) => {
    if (i % every) return;
    const w = rig.world(f.q, f.shift), out = [];
    for (const [n, part] of Object.entries(others)) {
      const d = skin(fig, w, part);
      for (const p of [hand, fore]) {
        const { P } = fig.surface(w, p);
        let m = Infinity, id = 0;
        for (let k = 0; k < P.length; k += 3) { const g = d(P[k], P[k + 1], P[k + 2], 0.03); if (g < m) { m = g; id = k / 3; } }
        if (m * 1000 < -limit) out.push(`${jointOf(rig, p, id)} в ${n} ${(m * 1000).toFixed(0)}`);
      }
    }
    if (out.length) rows.push(`  ${(i / 15).toFixed(2)} с: ${out.join(', ')}`);
  });
  log(rows.length ? `руки заходят в тело глубже ${limit} мм:\n${rows.join('\n')}` : `руки нигде не заходят в тело глубже ${limit} мм`);
}
