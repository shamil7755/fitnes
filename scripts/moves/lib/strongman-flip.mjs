// Переворот большой покрышки: ближний край поднимают ногами и грудью, под него ставят колено, перехватывают руки и толкают ладонями, дальше она падает сама. Человек шагает следом, и круг начинается у нового края.
// Всё задано в мире, где ближний край лежащей покрышки — на z = 0; за один переворот она уходит вперёд на 2R + W, и на столько же вперёд уезжает взгляд (путь cam), а полоса под ногами — назад.
import { V, deg, lerp, rad, round, s5, tempo } from './kit.mjs';
import { SIDES, at, cm, elbowTo, facing, flip, flipQ } from './body.mjs';
import { armOf, free, mixArm, mixFingers } from './balls.mjs';
import { course } from './strongman-load.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), HALF = Math.PI / 2;

/** Покрышка радиуса R и ширины W: где она при повороте a (0 — лежит, π/2 — стоит на протекторе, π — перевёрнута). Оси самой покрышки: x — вбок, v — вдоль её оси (вверх, пока лежит), u — вперёд. */
export function tyre(R, W) {
  const h = W / 2, D = 2 * R, go = D + W;
  const place = (a) => { if (a <= HALF) return { y: h * Math.cos(a) + R * Math.sin(a), z: D + h * Math.sin(a) - R * Math.cos(a), a }; const f = a - HALF; return { y: R * Math.cos(f) + h * Math.sin(f), z: D + W + R * Math.sin(f) - h * Math.cos(f), a }; };
  const out = ({ y, z, a }, x, v, u) => V(x, y + v * Math.cos(a) - u * Math.sin(a), z + v * Math.sin(a) + u * Math.cos(a));
  const turn = (a, x, v, u) => V(x, v * Math.cos(a) - u * Math.sin(a), v * Math.sin(a) + u * Math.cos(a));
  // сечение вместе с грунтозацепами: [расстояние от оси, вдоль оси]
  const hole = R * 0.52, low = [[hole, -h * 0.62], [hole + 0.02, -h * 0.8], [R * 0.72, -h], [R * 0.88, -h * 0.97], [R - 0.012, -h * 0.955], [R - 0.001, -h * 0.93]], ring = [...low, ...low.map(([p, v]) => [p, -v]).reverse()];
  /** От точки мира до резины, м; минус — внутри. */
  const far = (P, p) => {
    const dy = p.y - P.y, dz = p.z - P.z, c = Math.cos(P.a), s = Math.sin(P.a), v = dy * c + dz * s, u = dz * c - dy * s, q = Math.hypot(p.x, u);
    if (q > R + 0.3 || Math.abs(v) > h + 0.3) return 0.3;
    let best = Infinity, inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j], [bx, by] = ring[i], ex = bx - ax, ey = by - ay, k = clamp(((q - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey), 0, 1);
      best = Math.min(best, Math.hypot(q - ax - ex * k, v - ay - ey * k));
      if ((by > v) !== (ay > v) && q < ((ax - bx) * (v - by)) / (ay - by) + bx) inside = !inside;
    }
    return inside ? -best : best;
  };
  return { R, W, h, go, place, out, turn, far };
}

/** Падение: с какого угла и с какой скоростью отпустили — сколько ещё до пола; у пола покрышка чуть подскакивает. */
function fall(T, a0, w0, bounce = 0.2) {
  const { R, h, W } = T, k = (9.81 * Math.hypot(R, h)) / ((R * R + (0.52 * R) ** 2) / 4 + (W * W) / 12 + R * R + h * h), lean = Math.atan2(h, R), dt = 1 / 1200, list = [];
  let f = a0 - HALF, w = w0, down = null;
  for (let i = 0; i < 2400; i++) { list.push(f); w += k * Math.sin(f - lean) * dt; f += w * dt; if (f >= HALF) { f = HALF; down ??= i * dt; w = w > 0.35 ? -bounce * w : 0; if (!w) { list.push(HALF); break; } } }
  return { down, still: list.length * dt, at: (t) => HALF + list[Math.min(list.length - 1, Math.round(t / dt))] };
}

/**
 * angle — [[когда, °], …] до того, как её отпустили (времена человека: 0 — сел у края); off — когда отпустили; total — длина круга.
 * body — узлы [от, до, { y, z, lean }] или [когда, …]: таз; spine, neck, girdle — узлы course(); feet — { r, l }: узлы [когда, { x, z, y, yaw, heel }] (z — у стопы, стоящей целиком);
 * knee — { x, shin }: место правого колена, упёртого в низ покрышки, и на сколько ° голень отклонена назад (когда — узлы стопы с { knee: true, x, yaw, heel });
 * hook — хват снизу: { hand, x, from, to, way: узлы [когда, [ρ, v, ε, насколько отведена]] }; push — ладони: { hand, x, e, yaw, from, to }; rest — свободные руки (углы), over — рука, отведённая к груди: через неё проходит перехват;
 * press — [от, до, за сколько прилегает, за сколько отходит]: когда грудь прижата к протектору; cam — [от, до]: когда взгляд уезжает; first — с какого момента начинается круг в приложении; phases — [{ id, dur }] с этого момента.
 */
export function flipping(b, log, { r: R, width: W, top, angle, off, total, body, spine, neck, girdle, feet, knee, hook, push, rest, over, cam, first, phases, levels, gear, press, fps = 15 }) {
  const T = tyre(R, W), go = T.go, lift = course(angle.map((n) => [...n.slice(0, -1), rad(n.at(-1))]), total * 2), w0 = (lift(off) - lift(off - 0.01)) / 0.01, drop = fall(T, lift(off), w0);
  const turnAt = (t) => (t <= off ? lift(t) : drop.at(t - off));
  // перевёрнутая и успокоившаяся — та же лежащая, только на go дальше
  const ty = (t) => { const w = ((t % total) + total) % total, p = w > off + drop.still ? { y: T.h, z: R + go, a: 0 } : T.place(turnAt(w)); return { ...p, y: p.y + top }; };
  log(`покрышка: отпущена на ${off} с при ${deg(lift(off)).toFixed(0)}° со скоростью ${deg(w0).toFixed(0)}°/с, на полу через ${drop.down.toFixed(2)} с, за круг уходит на ${cm(go)} см`);
  const eye = (t) => go * s5(clamp((t - cam[0]) / (cam[1] - cam[0]), 0, 1));
  // последний узел держится до конца круга: дальше всё то же самое, но на go ближе
  const list = (nodes, keys) => course(nodes.map((n, i) => [n[0], ...(i === nodes.length - 1 ? [total - 1e-3] : n.length > 2 ? [n[1]] : []), keys.map((k) => n.at(-1)[k] ?? 0)]), total);
  const trunk = list(body, ['y', 'z', 'lean']), S = course(spine, total), N = course(neck, total), G = course(girdle, total), foot = { l: list(feet.l, ['x', 'z', 'y', 'yaw', 'heel']) };
  const n = Math.round(total * fps), own = Array.from({ length: n }, (_, i) => (first + i / fps) % total), miss = { mm: 0, t: 0 };
  // грудь на покрышке: таз чуть сдвигается вдоль z, чтобы она касалась
  const chest = b.patch('flipChest', /^(spine_0[345]|scapula|clavicle)/, (p, q) => q[2] > 0.1), torso = b.patch('flipTorso', /^(pelvis|spine|scapula|clavicle|neck|head)/), P0 = V();
  const nearest = (part, place, w, skip = 3) => { const P = b.surface(part, w); let m = Infinity; for (let i = 0; i < P.length; i += skip * 3) m = Math.min(m, T.far(place, P0.set(P[i], P[i + 1], P[i + 2]))); return m; };
  const shin = b.joint('shin_r').distanceTo(b.joint('foot_r')), thigh = b.joint('thigh_r').distanceTo(b.joint('shin_r'));
  let glued = () => 0;
  const trunkAt = (t, dz = glued(t)) => { const [y, z, lean] = trunk(t), g = G(t); b.pitch = lean; b.spine = { flexion: S(t) }; b.neck = { flexion: N(t) }; for (const s of SIDES) b.arm[s] = { ...b.arm[s], protraction: g[0], elevation: g[1] }; b.hipsAt(V(0, y + top, z + dz)); };
  const kneeAt = (t) => { // колено на нижней боковине: такое место, до которого бедро как раз достаёт
    const p = ty(t), H = b.joint('thigh_r'); let best = null;
    for (let e = 0.02; e < 0.3; e += 0.002) { const c = T.out(p, -knee.x, -T.h, -(R - e)).addScaledVector(T.turn(p.a, 0, -1, 0), knee.skin ?? 0.048), d = Math.abs(c.distanceTo(H) - thigh); if (!best || d < best.d) best = { d, c, e }; }
    return best;
  };
  // узлы стопы с { knee: true }: голеностоп — под коленом, которое упёрлось снизу в покрышку
  const underKnee = (t, { heel, x, yaw }) => { trunkAt(t); const K = kneeAt(t), A = K.c.clone().add(V(0, -Math.cos(rad(knee.shin)) * shin, -Math.sin(rad(knee.shin)) * shin)), H = b.hips(); b.step('r', { x, z: H.z, y: 0.3, yaw, heel }); const o = b.joint('foot_r').sub(V(0, 0.3, H.z)); log(`колено под краем в ${t} с: ${(K.e * 100).toFixed(0)} см от кромки, не достаёт ${(K.d * 1000).toFixed(0)} мм`); return { x, yaw, heel, z: A.z - o.z, y: A.y - o.y - top }; };
  foot.r = list(feet.r.map((n) => (n.at(-1).knee ? [...n.slice(0, -1), underKnee(n[0], n.at(-1))] : n)), ['x', 'z', 'y', 'yaw', 'heel']);
  const legs = (t) => SIDES.map((s) => { const [x, z, y, yaw, heel] = foot[s](t); return b.step(s, { x, z, y: y + top, yaw, heel }); });
  // ---------- грудь: таз сдвигается вдоль z, пока она не коснётся протектора; дальше сдвиг плавно уходит ----------
  if (press) {
    const list = []; let d = 0;
    for (let t = press[0]; t <= press[1] + 1e-6; t += 1 / fps) { for (let i = 0; i < 10; i++) { trunkAt(t, d); d = clamp(d + clamp(nearest(chest, ty(t)) - 0.005, -0.04, 0.04) * 0.9, -0.08, 0.03); } trunkAt(t, d); list.push([t, d, nearest(chest, ty(t))]); }
    log(`грудь к протектору, сдвиг таза: ${list.filter((_, i) => i % 3 === 0)
      .map(([t, v, g]) => `${t.toFixed(2)}: ${cm(v)} (${(g * 1000).toFixed(0)} мм)`).join(', ')}`);
    const soft = list.map(([t, v], i) => [t, [-2, -1, 0, 1, 2].reduce((s, k) => s + (list[clamp(i + k, 0, list.length - 1)][1]) * [1, 4, 6, 4, 1][k + 2], 0) / 16]);
    const way = course([[press[0] - press[2], 0], [press[0] - press[2] + 0.01, press[0], soft[0][1]], ...soft.slice(1, -1).filter((_, i) => i % 2), soft.at(-1), [press[1] + press[3], total + press[0] - press[2] - 0.01, 0]].slice(1), total);
    glued = way;
  }
  const pose = (i) => { const t = own[i]; trunkAt(t); const k = legs(t); k.forEach((l) => { if (l.miss > miss.mm) Object.assign(miss, { mm: l.miss, t }); }); return k; };
  // ---------- руки ----------
  const way = course(hook.way, total), bad = { tilt: 0, miss: 0 };
  const reachTo = (place, Q, pole, t, { wrist = 0, iters, soft = 60, clear = 1 }) => {
    const p = ty(t), P = V(), gap = (a, k, e, q) => Math.min(0, T.far(p, P.copy(a).lerp(e, k)) - q) * 500 * clear;
    const q = b.reach('r', (h) => [at(h.wrist, place), facing(h.m, Q, 12), elbowTo(h, pole, soft), gap(h.elbow, 0.1, h.wrist, 0.043), gap(h.elbow, 0.5, h.wrist, 0.034), gap(h.shoulder, 0.8, h.elbow, 0.046), gap(h.shoulder, 0.5, h.elbow, 0.05)], { iters, wrist, stiff: 0.2, lim: { hand: [-80, 66] } });
    return { miss: b.hand('r').wrist.distanceTo(place) * 1000, tilt: b.plant('r', Q), cost: q.error };
  };
  const grips = {
    hook: (t, iters) => { const p = ty(t), [q, v, tip, away = 0] = way(t), e = rad(tip), u = -Math.sqrt(q * q - hook.x * hook.x), rx = -hook.x / q, ru = u / q, n = T.turn(p.a, rx * Math.cos(e), -Math.sin(e), ru * Math.cos(e)), d = T.turn(p.a, -rx * Math.sin(e) + (hook.in ?? 0), -Math.cos(e), -ru * Math.sin(e)); d.addScaledVector(n, -d.dot(n)).normalize(); return reachTo(T.out(p, -hook.x, v, u).addScaledVector(n, hook.hand.lift + away).addScaledVector(d, -0.068), hook.hand.turn(n, d), hook.pole, t, { iters, wrist: hook.wrist, soft: hook.soft }); },
    push: (t, iters) => { const p = ty(t), n = T.turn(p.a, 0, -1, 0), y = rad(push.yaw), d = T.turn(p.a, Math.sin(y), 0, -Math.cos(y)); return reachTo(T.out(p, -push.x, -T.h, -(R - push.e)).addScaledVector(n, push.hand.lift).addScaledVector(d, -0.068), push.hand.turn(n, d), push.pole, t, { iters, wrist: -50 }); },
  };
  const arm = new Array(n).fill(null), when = (t, { from, to }) => (from <= to ? t >= from && t <= to : t >= from || t <= to);
  for (const [name, spec] of [['hook', hook], ['push', push]]) {
    const start = own.map((t, i) => [((t - spec.from) % total + total) % total, i]).sort((a, c) => a[0] - c[0]).map((k) => k[1]).filter((i) => when(own[i], spec));
    let was = null;
    for (const lap of [0, 1]) start.forEach((i, k) => {
      const time = own[i], g = G(time), copy = (a) => ({ ...a, quat: a.quat.clone(), fixed: a.fixed?.clone(), protraction: g[0], elevation: g[1] });
      pose(i);
      if (was && (k || lap)) b.arm.r = copy(k ? was : arm[i].a);
      else { // первый кадр хвата: лучшая из нескольких начальных поз
        let best = null;
        for (const a of spec.starts) { b.setArm('r', { ...a, protraction: g[0], elevation: g[1] }); const e = grips[name](time, 200), cost = e.tilt + e.miss * 2 + e.cost; if (!best || cost < best.cost) best = { cost, arm: armOf(b, 'r') }; }
        b.arm.r = copy(best.arm);
      }
      const e = grips[name](time, 50);
      if (lap) { if (e.tilt > bad.tilt) Object.assign(bad, { tilt: e.tilt, tiltAt: time }); if (e.miss > bad.miss) Object.assign(bad, { miss: e.miss, missAt: time }); }
      was = armOf(b, 'r');
      arm[i] = { a: was, f: spec.hand.fingers };
    });
    log(`${name === 'hook' ? 'пальцы под краем' : 'толчок ладонями'} ${spec.from}–${spec.to} с: запястью не хватило ${bad.tilt.toFixed(0)}° (${bad.tiltAt?.toFixed(2)}), мимо ${bad.miss.toFixed(1)} мм (${bad.missAt?.toFixed(2)}); ${start.filter((_, k) => k % 4 === 0 || k === start.length - 1).map((i) => { pose(i); b.arm.r = arm[i].a; return `${own[i].toFixed(2)}: локоть ${arm[i].a.elbow.toFixed(0)}`; }).join(', ')}`);
    Object.assign(bad, { tilt: 0, miss: 0 });
  }
  // между хватами — плавно, суставами; посередине локоть чуть раскрывается, чтобы кисть обошла край
  const ends = (name) => { const s = name === 'hook' ? hook : push, idx = own.map((t, i) => [((t - s.from) % total + total) % total, i]).filter(([, i]) => when(own[i], s)).sort((a, c) => a[0] - c[0]); return { first: idx[0][1], last: idx.at(-1)[1] }; };
  const H = ends('hook'), U = ends('push'), relaxed = (i) => { pose(i); return { a: free(b, 'r', { ...rest.arm, protraction: 0, elevation: 0 }), f: rest.fingers }; };
  const span = (i, a, c) => { const d = (x) => ((own[x] - own[a]) % total + total) % total; return d(i) / d(c); };
  const blend = (A, B, k) => { mixArm(b, 'r', A.a, B.a, k); return { a: armOf(b, 'r'), f: mixFingers(A.f, B.f, k) }; };
  // дуга из A в B в сторону M: дальше всего к M посередине
  const ease = (k) => k * k * (3 - 2 * k), arc = (A, M, B, k) => blend(blend(A, M, k), blend(M, B, k), k), posed = (i, m) => { pose(i); return { a: free(b, 'r', { ...m, protraction: 0, elevation: 0 }), f: rest.fingers }; };
  own.forEach((t, i) => {
    if (arm[i]) return;
    const s = ((t % total) + total) % total;
    pose(i);
    if (s > own[H.last] && s < own[U.first]) arm[i] = { late: () => arc(arm[H.last], posed(i, over), arm[U.first], ease(span(i, H.last, U.first))) };
    else { const R0 = relaxed(i), k = span(i, U.last, H.first), a = rest.at[0], c = rest.at[1]; arm[i] = { late: () => (k < a ? blend(arm[U.last], R0, s5(k / a)) : k > c ? blend(R0, arm[H.first], s5((k - c) / (1 - c))) : R0) }; }
  });
  for (let i = 0; i < n; i++) if (arm[i].late) { pose(i); arm[i] = arm[i].late(); }
  // ---------- проверка и кадры ----------
  const parts = { корпус: torso, 'бедро и голень': b.patch('flipLegs', /^(thigh|shin)/), рука: b.patch('flipArms', /^(upper_arm|forearm|radius)/), кисть: b.patch('flipHands', /^(hand|thumb|index|middle|ring|little)/) }, deep = {}, stage = (t) => (when(t, hook) ? 'пальцы под краем' : when(t, push) ? 'толчок' : t > hook.to && t < push.from ? 'перехват' : 'шаг и вниз');
  const rhythm = tempo(phases);
  const { frames, tracks } = b.repeat(rhythm, (_, i) => {
    const t = own[i], c = eye(t), p = ty(t);
    pose(i);
    b.arm.r = { ...arm[i].a, quat: arm[i].a.quat.clone(), fixed: arm[i].a.fixed?.clone() }; b.fingers.r = arm[i].f; b.fingers.l = arm[i].f; b.mirror('r', ['arm']);
    const w = b.world();
    const row = (deep[stage(t)] ??= {}); for (const [k, part] of Object.entries(parts)) { const m = nearest(part, p, w); if (!row[k] || m < row[k].m) row[k] = { m, t }; }
    b.shift.z -= c;
    return { tracks: { tyre: [round(p.y), round(p.z - c), round(Math.cos(p.a), 1e5), round(Math.sin(p.a), 1e5)], belt: [round(Math.cos((2 * Math.PI * c) / go), 1e5), round(Math.sin((2 * Math.PI * c) / go), 1e5)] } };
  }, { log, fps });
  for (const [name, row] of Object.entries(deep)) log(`до покрышки — ${name}: ${Object.entries(row).map(([k, v]) => `${k} ${(v.m * 1000).toFixed(0)} мм (${v.t.toFixed(2)})`).join(', ')}`);
  log(`ноги${miss.mm > 0.5 ? `; НОГА НЕ ДОСТАЁТ ${miss.mm.toFixed(0)} мм на ${miss.t.toFixed(2)}` : ' достают'}`);
  return { frames, tempo: rhythm, extra: { tracks, levels, gear: gear(go) } };
}
