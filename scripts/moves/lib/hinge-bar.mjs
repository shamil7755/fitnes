// Тяги и наклоны со штангой: ноги, корпус и гриф считаются вместе, потому что всё зависит от всего.
// Заданы сгиб колена и наклон корпуса; гриф висит на прямых руках у самых ног, центр тяжести остаётся над стопами.
import { V, deg, lerp, rad, round } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, toLine } from './body.mjs';
import { cycle } from './cycle.mjs';
import { OVER, span } from './hang.mjs';
import { root } from './solve.mjs';

export const SHAFT = 0.014; // радиус грифа, м
const CLEAR = 0.004;        // просвет между грифом и ногами, м
const mix = (a, k) => (Array.isArray(a) ? a.map((v) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v)) : a);
/** Больше из двух, но с плавным переходом: k — его ширина, м. */
const above = (a, b, k = 0.006) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };
/** Сгладить ряд чисел; края стоят на месте. */
const soft = (y, times) => { let a = y; for (let k = 0; k < times; k++) a = a.map((v, i) => (i === 0 || i === a.length - 1 ? v : (a[i - 1] + 2 * v + a[i + 1]) / 4)); return a; };
/** Кривая через точки (x по возрастанию) без изломов. */
function spline(x, y) {
  const n = x.length, m = y.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return (y[b] - y[a]) / (x[b] - x[a]); });
  return (v) => {
    let i = 0;
    while (i < n - 2 && x[i + 1] < v) i++;
    const h = x[i + 1] - x[i], t = Math.min(1, Math.max(0, (v - x[i]) / h));
    return (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (3 * t ** 2 - 2 * t ** 3) * y[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1];
  };
}
/** Из a в c мимо угла b с закруглением: чем больше w, тем ближе к углу. */
export const corner = (a, b, c, w) => (t) => { const p = (1 - t) ** 2, q = 2 * t * (1 - t) * w, r = t * t; return (a * p + b * q + c * r) / (p + q + r); };

/** Расстояние от тазобедренного сустава до голеностопа, если колено согнуто на knee °. */
export function legSpan(b, knee) {
  const J = (n) => b.rig.joints[b.id(n)], e = J('shin_r').dof.find(([n]) => n === 'flexion')[1];
  return J('foot_r').offset.clone().applyAxisAngle(e, rad(knee)).add(J('shin_r').offset).length();
}
/** Стопы на полу; возвращает, как поставить таз на z: его высота — такая, чтобы колени согнулись ровно на knee °. */
export function onFeet(b, feet) {
  b.hipsAt(V(0, 0.6, feet.z ?? 0));
  b.steps(feet);
  const a = b.joint('foot_r');
  return (knee, z) => { b.hipsAt(V(0, a.y + Math.sqrt(legSpan(b, knee) ** 2 - (b.joint('thigh_r').x - a.x) ** 2 - (z - a.z) ** 2), z)); return b.steps(feet); };
}
const legsOf = (b) => b.patch('front', /^(pelvis|spine_0[12]|thigh|shin|foot)/, (p, n) => n[2] > -0.3);

/**
 * Тяга с грифом перед собой. path(s) → { knee, lean }: сгиб колена и наклон корпуса (s = 0 — гриф внизу, 1 — стоя).
 * over и line — [внизу, стоя], z от голеностопов: над какой точкой стопы центр тяжести и позади какой линии гриф не уходит, даже если ноги ушли дальше.
 * share — вес штанги в долях веса тела; spine, neck — углы, у каждого сустава число или пара [внизу, стоя]; girdle — [внизу, стоя]: лопатки [вперёд, вверх].
 * floor — штанга внизу лежит на полу, ось грифа на этой высоте: тогда path — это (сгиб колена внизу) → (s) → { knee, lean }, а сгиб подбирается.
 */
export function pull(b, log, { feet, half, axis = OVER, path, floor = null, spine, neck, girdle, pole, share, over, line, straight = 6, wrist = [0, 0], rhythm, levels, gear }) {
  const stand = onFeet(b, feet), legs = legsOf(b), wide = feet.x + 0.12, N = 36, S = Array.from({ length: N + 1 }, (_, i) => i / N), pair = (p, s) => lerp(p[0], p[1], s);
  let long = 0.598; // от плеча до грифа на прямой руке: уточняется по ходу
  const posture = (s) => {
    const p = path(s);
    b.pitch = p.lean; b.spine = { flexion: mix(spine, s) }; b.neck = { flexion: mix(neck, s) };
    for (const k of SIDES) Object.assign(b.arm[k], { protraction: lerp(girdle[0][0], girdle[1][0], s), elevation: lerp(girdle[0][1], girdle[1][1], s) });
    return p;
  };
  /** Руки держат гриф на z; высота грифа — такая, чтобы локти были согнуты ровно на straight. */
  const hang = (s, y, z, iters) => {
    const p = V(-half, y, z), q = p.clone(), e = pole[0].clone().lerp(pole[1], s);
    const r = b.reach('r', (h, [d]) => [at(h.hold, q.copy(p).setY(y + d)), along(h.dir, axis), elbowTo(h, e, 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.3, 0.3]], wrist: lerp(wrist[0], wrist[1], s), iters, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
    const h = b.hand('r');
    long = h.hold.distanceTo(h.shoulder);
    return { y: y + r.extra[0], error: r.error };
  };
  // рука ищется шагами от прошлой позы; перескочить сразу далеко нельзя — кисть может взяться за гриф не той стороной
  const grab = () => ({ ...b.arm.r, quat: b.arm.r.quat.clone() }), give = (a) => { b.arm.r = { ...a, quat: a.quat.clone() }; b.mirror('r', ['arm']); };
  const barY = (z) => { const h = b.joint('upper_arm_r'); return h.y - Math.sqrt(long ** 2 - (h.z - z) ** 2 - (half + h.x) ** 2); };
  /** Где гриф на высоте y касается ног спереди. */
  const contact = (y, from) => {
    const P = b.surface(legs);
    let z = from + 0.12;
    for (let k = 0; k < 60; k++) { const g = toLine(P, V(-wide, y, z), V(wide, y, z)).gap - SHAFT - CLEAR; z -= g; if (g < 1e-5) break; }
    return z;
  };
  /** Найти таз (по центру тяжести) и гриф (z задан или вплотную к ногам) для доли пути s. Руки меняют и плечи, и центр тяжести, поэтому в несколько заходов. */
  const settle = (s, hip, z = null, rounds = 2) => {
    const { knee } = posture(s);
    let hz = hip, bz = z ?? pair(line, s), free = bz, h;
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < 5; i++) {
        stand(knee, hz);
        if (z === null) { free = contact(barY(bz), Math.max(bz, free)); bz = above(free, pair(line, s)); }
        hz += (pair(over, s) - b.com([[share, V(0, barY(bz), bz)]]).z) * 0.85;
      }
      stand(knee, hz);
      h = hang(s, barY(bz), bz, 40);
    }
    if (z !== null) free = contact(h.y, bz);
    return { hz, bz, by: h.y, free, error: h.error, arm: grab() };
  };
  const low = path;
  if (floor) path = low(85);
  posture(0);
  stand(path(0).knee, -0.3);
  for (const k of SIDES) b.setArm(k, { flexion: path(0).lean, abduction: 8, elbow: 20, supination: -120 });
  b.aimAt('r', b.joint('upper_arm_r').add(V(-0.03, -span(20), -0.03)), pole[0], -90);
  hang(0, barY(pair(line, 0)), pair(line, 0), 150);

  /** Согнуть колени внизу так, чтобы гриф лёг ровно на свою высоту. */
  const lay = (from, z, rounds) => { let hz = hips[0]; const k = root((x) => { path = low(x); const r = settle(0, hz, z, rounds); hz = r.hz; return r.by - floor; }, from, from + 2, 2e-5, 8); hips[0] = hz; return k; };
  let hips = S.map((s) => lerp(-0.3, 0, s)), bars = S.map(() => null), rows, bent = floor && lay(85, null, 4);

  // таблица по доле пути: сначала гриф вплотную к ногам, потом его путь сглаживается и всё пересчитывается
  for (let pass = 0; pass < 4; pass++) {
    if (pass) give(rows[0].arm);
    if (floor && pass) bent = lay(bent, bars[0], 2);
    rows = S.map((s, i) => settle(s, hips[i], bars[i]));
    hips = soft(rows.map((r) => r.hz), pass === 3 ? 0 : 2);
    if (pass === 3) break;
    const legsAt = rows.map((r) => r.free), want = legsAt.map((v, i) => above(v, pair(line, S[i])));
    bars = want;
    for (let k = 0; k < 12; k++) bars = soft(bars, 3).map((v, i) => Math.max(v, legsAt[i]));
    bars = soft(bars, 2);
  }
  if (floor) log(`внизу гриф лежит на полу, ось на ${cm(rows[0].by)} см: колени согнуты на ${bent.toFixed(1)}°`);
  const hipAt = spline(S, hips), barAt = spline(S, bars), way = [0];
  for (let i = 1; i <= N; i++) { const [p, q] = [path(S[i - 1]), path(S[i])]; way.push(way[i - 1] + Math.hypot((rows[i].by - rows[i - 1].by) / 0.3, (q.lean - p.lean) / 50, (q.knee - p.knee) / 50)); }
  const share01 = spline(way.map((v) => v / way[N]), S);
  const place = (u, iters) => {
    const s = share01(u), { knee } = posture(s), z = barAt(s);
    const ok = stand(knee, hipAt(s)), h = hang(s, barY(z), z, iters);
    return { s, z, y: h.y, error: h.error, legs: ok };
  };
  for (const s of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
    const i = Math.round(s * N), r = rows[i], p = path(S[i]);
    give(r.arm);
    settle(S[i], hips[i], bars[i]);
    const sh = b.joint('upper_arm_r'), k = b.joint('shin_r'), a = b.joint('foot_r'), h = b.hips();
    log(`${(way[i] / way[N]).toFixed(2)}: колено ${p.knee.toFixed(0)}°, наклон ${p.lean.toFixed(0)}°, гриф ${cm(r.by)} ${cm(bars[i])} (до ног ${cm(bars[i] - r.free + CLEAR)}), плечо ${cm(sh.y)} ${cm(sh.z)}, впереди грифа на ${cm(sh.z - bars[i])}, таз ${cm(h.y)} ${cm(h.z)}, колено ${cm(k.y)} ${cm(k.z)}, голень ${deg(Math.atan2(k.z - a.z, k.y - a.y)).toFixed(0)}°, тяжесть ${cm(b.com([[share, V(0, r.by, bars[i])]]).z)}, ${b.text()}, ошибка ${r.error.toFixed(1)}`);
  }
  give(rows[0].arm);
  let worst = 0;
  const move = cycle(b, log, { rhythm, levels, gear, pose: (u) => { const { y, z, error } = place(u, 30); worst = Math.max(worst, error); return { at: { r: V(-half, y, z) }, tracks: { bar: [round(y), round(z)] } }; } });
  log(`руки: ошибка не больше ${worst.toFixed(1)}`);
  return move;
}

/**
 * Наклон со штангой на спине: гриф лежит на верху спины, кисти держат его на месте; относительно груди ничего не двигается.
 * path(s) → { knee, lean }: s = 0 — в наклоне, 1 — стоя. high — насколько ось грифа выше основания шеи, м; sink — насколько он вдавлен в мышцы.
 * pole — куда смотрят локти стоя, girdle — лопатки [вперёд, вверх]; остальное — как в pull.
 */
export function carry(b, log, { feet, half, axis = OVER, high, sink = 0.002, path, spine, neck, girdle, pole, wrist = -10, stiff = 1, share, over, rhythm, levels, gear }) {
  const stand = onFeet(b, feet), back = b.patch('upper', /^(spine_0[45]|scapula|clavicle|neck|upper_arm)/, (p, n) => n[2] < 0.5), pair = (p, s) => lerp(p[0], p[1], s);
  const posture = (s) => { const p = path(s); b.pitch = p.lean; b.spine = { flexion: mix(spine, s) }; b.neck = { flexion: mix(neck, s) }; return p; };
  const chest = () => b.world()[b.id('spine_05')];
  posture(1);
  b.pitch = 0;
  for (const k of SIDES) Object.assign(b.arm[k], { protraction: girdle[0], elevation: girdle[1] });
  stand(path(1).knee, 0);
  // гриф подводится сзади к спине, руки берутся за него; лопатки при этом сдвигаются, поэтому несколько раз
  const p = V(0, 0, 0);
  let r;
  for (let i = 0; i < 5; i++) {
    const P = b.surface(back), y = b.joint('neck_01').y + high;
    let z = -0.4;
    for (let k = 0; k < 60; k++) { const g = toLine(P, V(-0.24, y, z), V(0.24, y, z)).gap - SHAFT + sink; z += g; if (g < 1e-5) break; }
    p.set(0, y, z);
    const q = V(-half, y, z);
    if (!i) b.aimAt('r', q.clone().add(V(0, -0.075, -0.03)), pole, 20);
    r = b.reach('r', (h) => [at(h.hold, q), along(h.dir, axis), elbowTo(h, pole, 40)], { wrist, stiff, iters: 200, lim: { hand: [-32, 32] } });
    b.mirror('r', ['arm']);
  }
  const h = b.hand('r'), P = b.surface(back);
  log(`гриф на спине: ${cm(p.y)} ${cm(p.z)}, выше плечевых суставов на ${cm(p.y - h.shoulder.y)} и позади на ${cm(h.shoulder.z - p.z)}, вдавлен на ${cm(SHAFT - toLine(P, V(-0.24, p.y, p.z), V(0.24, p.y, p.z)).gap)}, локоть ${h.elbow.toArray().map(cm).join(' ')}, кисть ${h.wrist.toArray().map(cm).join(' ')}, ошибка ${r.error.toFixed(1)}, ${b.text()}`);
  const local = p.clone().applyMatrix4(chest().clone().invert()), hold = V(-half, p.y, p.z).applyMatrix4(chest().clone().invert());
  let hz = -0.1;
  const place = (s, times) => {
    const { knee } = posture(s);
    let bar, legs;
    for (let i = 0; i < times; i++) { legs = stand(knee, hz); bar = local.clone().applyMatrix4(chest()); hz += (pair(over, s) - b.com([[share, bar]]).z) * 0.85; }
    legs = stand(knee, hz);
    return { bar: local.clone().applyMatrix4(chest()), hand: hold.clone().applyMatrix4(chest()), legs };
  };
  for (const s of [1, 0.75, 0.5, 0.25, 0]) {
    const f = place(s, 14), { knee, lean } = path(s), hip = b.hips(), k = b.joint('shin_r'), a = b.joint('foot_r');
    log(`${s}: колено ${knee.toFixed(0)}°, наклон ${lean.toFixed(0)}°, гриф ${cm(f.bar.y)} ${cm(f.bar.z)}, таз ${cm(hip.y)} ${cm(hip.z)}, голень ${deg(Math.atan2(k.z - a.z, k.y - a.y)).toFixed(0)}°, тяжесть ${cm(b.com([[share, f.bar]]).z)}`);
  }
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { const { bar, hand } = place(u, 6); return { at: { r: hand }, tracks: { bar: [round(bar.y), round(bar.z)] } }; } });
}
