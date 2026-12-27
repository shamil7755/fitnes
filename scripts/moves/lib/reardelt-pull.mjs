// Высокая тяга штанги из виса: таз и ноги разгоняют гриф вдоль бёдер, дальше он летит вверх у самого тела, а локти идут за ним; потом спокойный путь назад.
import { V, lerp, round, s5 } from './kit.mjs';
import { SIDES, along, at, cm, elbowTo, toLine } from './body.mjs';
import { step } from './delts-press.mjs';
import { OVER, span } from './hang.mjs';
import { legSpan } from './hinge-bar.mjs';
import { ride } from './dbpress-rig.mjs';
import { root } from './solve.mjs';
import { fast, shifted } from './swings.mjs';

const R = 0.014, FPS = 30, p3 = (v) => v.toArray().map(cm).join(' ');
/** Сгладить замкнутый ряд чисел. */
const soft = (y, times) => { let a = y; const n = y.length; for (let k = 0; k < times; k++) a = a.map((v, i) => (a[(i + n - 1) % n] + 2 * v + a[(i + 1) % n]) / 4); return a; };

/**
 * from — высота грифа внизу (сразу под коленными чашечками), to — наверху; knee — сгиб колен внизу, °; наклон корпуса подбирается так, чтобы прямые руки как раз держали гриф на высоте from.
 * T — когда что происходит, с: go — начало рывка, open — ноги и таз выпрямились (пятки оторвались), fly — руки начинают сгибаться, up — гриф наверху, hold — до какого мига он там стоит,
 * lower — руки снова прямые, hinge — начинается наклон, end — конец. first — с какого мига начинается цикл (картинка). share — вес штанги в долях веса тела.
 */
export function hipPull(b, log, { feet, half = 0.24, from = 0.425, to = 1.3, knee = 44, share = 0.3, wrist = 0, T = { go: 1, open: 1.56, fly: 1.52, up: 1.96, hold: 2.9, lower: 3.9, hinge: 3.6, end: 5 }, first = T.up + 0.1, levels, gear }) {
  const mid = b.arch(feet), part = b.patch('front', /^(pelvis|spine|scapula|clavicle|thigh|shin|foot)/, (p, n) => n[2] > -0.3), wide = feet.x + 0.12, N = Math.round(T.end * FPS), time = (i) => i / FPS, from0 = Math.round(first * FPS);
  const long = 0.581; // от плеча до грифа на почти прямой руке
  let bent = 60;
  const curves = () => ({
    lean: ride([[0, bent, 0], [T.go, bent, 0], [lerp(T.go, T.open, 0.52), bent * 0.6], [T.open + 0.02, -4, 0], [T.up, 0, 0], [T.hold, 0, 0], [T.hinge, 1.5, 0], [T.end, bent, 0]]),
    knee: ride([[0, knee, 0], [T.go, knee, 0], [lerp(T.go, T.open, 0.52), knee * 0.72], [T.open + 0.02, 3, 0], [T.up - 0.05, 13, 0], [T.hold, 9, 0], [T.hinge, 8, 0], [T.end, knee, 0]]),
  });
  const heel = ride([[0, 0, 0], [T.open - 0.16, 0, 0], [T.open + 0.06, 24, 0], [T.up - 0.02, 0, 0], [T.end, 0, 0]]);
  // на миг вес уходит на подушечки стоп: плавно, раньше пяток, и так же плавно возвращается
  const toes = ride([[0, 0, 0], [T.open - 0.34, 0, 0], [T.open + 0.08, 0.055, 0], [T.up + 0.12, 0, 0], [T.end, 0, 0]]);
  const arms = (t) => (t < T.fly ? 0 : t < T.up ? step(T.fly, T.up, t) : t < T.hold ? 1 : 1 - s5(Math.min(1, (t - T.hold) / (T.lower - T.hold))));
  const shrug = (t) => (t < T.up ? step(T.open - 0.08, T.up - 0.12, t) : arms(t));
  let C = curves();
  const hz = Array.from({ length: N + 1 }, () => -0.15);
  /** Поза без рук: колено, наклон и пятка заданы, таз — там, где центр тяжести вместе с грифом над стопой (на носках — над их подушечками). */
  const body = (t, i, bar, rounds = 6) => {
    const lean = C.lean(t), k = C.knee(t), h = Math.max(0, heel(t)), e = Math.max(0, lean) / 60, K = arms(t), U = shrug(t), L = legSpan(b, k), f = { ...feet, ...(h > 0.05 ? { heel: h } : {}) };
    b.pitch = lean; b.spine = { flexion: [0, 0, -e, -e, -e] }; b.neck = { flexion: [-1 - 8 * e, -1 - 8 * e, -7 * e] };
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(5, 0, U), elevation: lerp(-5, 13, U), upward: lerp(0, 13, K) });
    const over = mid + toes(t);
    // где стоит голеностоп, зависит только от пятки: таз сначала опускается, чтобы нога точно достала
    b.hipsAt(V(0, 0.62, hz[i])); b.steps(f);
    const a = b.joint('foot_r'), x = b.joint('thigh_r').x;
    let legs;
    for (let n = 0; n < rounds; n++) {
      const z = hz[i];
      b.hipsAt(V(0, a.y + Math.sqrt(L ** 2 - (x - a.x) ** 2 - (z - a.z) ** 2), z));
      legs = b.steps(f);
      hz[i] += (over - b.com([[share, bar]]).z) * 0.85;
    }
    return legs;
  };
  const straight = (z) => { const s = b.joint('upper_arm_r'); return s.y - Math.sqrt(long ** 2 - (s.z - z) ** 2 - (half + s.x) ** 2); };
  /** Где гриф на высоте y касается тела спереди. */
  const touch = (y, z0) => { const P = b.surface(part); let z = z0 + 0.14; for (let k = 0; k < 60; k++) { const g = toLine(P, V(-wide, y, z), V(wide, y, z)).gap - R; z -= g; if (g < 1e-5) break; } return z; };
  b.hipsAt(V(0, 0.8, -0.15)); b.steps(feet); b.hipsAt(V(0, 0.8, -0.15)); b.steps(feet);

  // наклон внизу: прямые руки держат гриф на высоте from, гриф у самых голеней
  const bar = V(0, from, 0.1);
  bent = root((v) => { bent = v; C = curves(); for (let n = 0; n < 4; n++) { body(0, 0, bar); bar.z = touch(from, bar.z) + 0.004; } return (straight(bar.z) - from) * 100; }, bent, bent + 4, 1e-3, 14);
  C = curves();
  log(`внизу: наклон ${bent.toFixed(1)}°, гриф ${cm(from)} ${cm(bar.z)}, плечи ${p3(b.joint('upper_arm_r'))}, таз ${p3(b.hips())}, колено ${p3(b.joint('shin_r'))}`);

  // путь грифа: пока руки прямые, его высоту задают плечи; дальше он летит сам и тормозит наверху; спереди он всё время рядом с телом
  const ys = Array.from({ length: N + 1 }, () => from), zs = Array.from({ length: N + 1 }, () => bar.z), clear = (t) => lerp(0.004, 0.022, Math.max(arms(t), 0)) + 0.012 * Math.sin(Math.PI * arms(t));
  hz.fill(hz[0]);
  for (let pass = 0; pass < 5; pass++) {
    const S = [], free = [];
    for (let i = 0; i <= N; i++) { if (i && !pass) hz[i] = hz[i - 1]; body(time(i), i, V(0, ys[i], zs[i]), pass ? 5 : 12); S.push(straight(zs[i])); free.push(touch(ys[i], zs[i]) + clear(time(i))); }
    const j = Math.round(T.fly * FPS), v = (S[j] - S[j - 1]) * FPS, w = T.up - time(j);
    for (let i = 0; i <= N; i++) {
      const t = time(i), k = Math.min(1, (t - time(j)) / w);
      ys[i] = i <= j ? S[i] : t <= T.hold ? S[j] * (2 * k ** 3 - 3 * k ** 2 + 1) + v * w * (k ** 3 - 2 * k ** 2 + k) + to * (3 * k ** 2 - 2 * k ** 3) : lerp(S[i], to, arms(t));
    }
    let z = free.slice(0, N);
    for (let k = 0; k < 14; k++) z = soft(z, 2).map((q, i) => Math.max(q, free[i]));
    z = soft(z, 3);
    for (let i = 0; i <= N; i++) zs[i] = z[i % N];
  }
  const pole = (t) => V(-0.8, 0, -0.35).lerp(V(-0.9, 1, -0.15), Math.sqrt(arms(t)));
  const hold = (t, iters) => {
    const i = Math.round(t * FPS) % N, p = V(-half, ys[i], zs[i]), legs = body(t, i, V(0, p.y, p.z), 3), q = pole(t);
    const r = b.reach('r', (h) => [at(h.hold, p), along(h.dir, OVER), elbowTo(h, q, 160)], { wrist, iters, lim: { hand: [-40, 40] } });
    b.mirror('r', ['arm']);
    return { p, r, legs };
  };
  for (const s of SIDES) b.setArm(s, { flexion: bent, abduction: 6, elbow: 15, supination: -120 });
  body(0, 0, V(0, ys[0], zs[0]));
  b.aimAt('r', b.joint('upper_arm_r').add(V(-0.04, -span(18), -0.02)), pole(0), -90);
  for (let i = 0; i < 4; i++) hold(0, 200);
  for (let i = 0; i < N; i++) {
    const t = time(i), { r, legs } = hold(t, 60);
    if (i % 6 === 0 || Math.abs(t - T.open) < 0.05) { const h = b.hand('r'); log(`${t.toFixed(2)}: колено ${legs[0].knee.toFixed(0)}°, наклон ${C.lean(t).toFixed(0)}°, пятка ${heel(t).toFixed(0)}°, гриф ${cm(ys[i])} ${cm(zs[i])}, плечо ${p3(h.shoulder)}, локоть ${p3(h.elbow)}, таз ${p3(b.hips())}, не достаёт ${legs[0].miss.toFixed(0)}, ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
  }
  const rhythm = shifted({ total: T.end, u: () => 0, phases: [{ id: 'touch', from: 0, to: T.go }, { id: 'up', from: T.go, to: T.up }, { id: 'top', from: T.up, to: T.hold }, { id: 'down', from: T.hold, to: T.end }] }, time(from0));
  for (let i = 0; i <= from0; i++) hold(time(i), 40);
  let worst = 0;
  const res = fast(b, log, { rhythm, levels, gear, pose: (_, t) => { const i = (Math.round(t * FPS) + from0) % N, { p, r } = hold(time(i), 40); worst = Math.max(worst, r.error); return { at: { r: p }, tracks: { bar: [round(p.y), round(p.z)] } }; } });
  const gaps = res.extra.bar.map(([y, z], i) => toLine(b.surface(part, res.frames[i].world), V(-wide, y, z), V(wide, y, z)).gap - R), v = Math.max(...ys.slice(1).map((y, i) => (y - ys[i]) * FPS));
  log(`руки: ошибка не больше ${worst.toFixed(1)}; гриф до тела ${cm(Math.min(...gaps))}…${cm(Math.max(...gaps))} см; самая большая скорость грифа ${v.toFixed(2)} м/с`);
  return res;
}
