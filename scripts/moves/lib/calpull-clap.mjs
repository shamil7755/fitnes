// Подтягивание с хлопком: рывок вверх, кисти отрываются от перекладины, хлопок над ней, руки снова берутся и мягко принимают вес.
// Полёт — настоящий: тело летит по параболе, скорость на отрыве равна скорости, с которой оно падает на руки.
import * as THREE from 'three';
import { Body, along, at, cm, elbowTo, toLine, xyz } from './body.mjs';
import { BAR, held, shape } from './calpull.mjs';
import { elbowWay } from './calpull-swap.mjs';
import { armTo, wristOf } from './flow-limbs.mjs';
import { OVER } from './hang.mjs';
import { openHand } from './hands.mjs';
import { V, lerp } from './kit.mjs';
import { clear } from './muscleup.mjs';
import { ease, film } from './pushfloor.mjs';

const G = 9.81, FPS = 30;
const mixed = (a, c, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(c)])].map((j) => [j, Object.fromEntries([...new Set([...Object.keys(a[j] ?? {}), ...Object.keys(c[j] ?? {})])].map((d) => [d, lerp(a[j]?.[d] ?? 0, c[j]?.[d] ?? 0, k)]))]));
const curve = (a, b, c, d, t) => { const u = 1 - t; return V(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };

/**
 * half — кисти от середины; off — на сколько плечи ниже перекладины в миг отрыва, м; fly, down, touch, up — полполёта, путь вниз, вис и рывок, в кадрах (30 в секунду); soft — за сколько секунд руки гасят скорость падения;
 * back — на сколько центр тяжести позади перекладины в полёте, м; clap — где сходятся ладони: [над перекладиной, перед ней], м. Показ начинается с хлопка.
 */
export function clapPull(fig, log, { half = 0.27, off = 0.03, fly = 5, down = 62, touch = 14, up = 19, soft = 0.36, back = 0.115, clap = [0.13, -0.045], body, straight = 7, levels, gear }) {
  const b = new Body(fig, held(fig, 7, log)), H = BAR.height, P = V(-half, H, 0), fist = b.fingers.r, pole = [V(-1, 0, 0.25), V(-0.5, -1, 0.08)];
  const flat = openHand(fig, { spread: 1 }), N = 2 * fly + down + touch + up, tf = fly / FPS, v0 = G * tf, yr = H - off, dur = N / FPS, td = down / FPS, tu = up / FPS;
  let low = H - 0.556;
  const middle = () => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
  /** t — от хлопка, с. y — высота плеч, k — насколько руки согнуты (0 — вис, 1 — отрыв), c — рука в воздухе: 1 — ладони вместе, 0 — на перекладине, null — держит. */
  const state = (t) => {
    const T = ((t % dur) + dur) % dur, s = T > dur / 2 ? T - dur : T;
    if (Math.abs(s) <= tf + 1e-9) return { id: 'clap', y: yr + (G * (tf * tf - s * s)) / 2, c: 1 - Math.abs(s) / tf, z: 1, tuck: 1 };
    if (T < tf + td) { // скорость падения гаснет за soft секунд, потом тело медленно идёт в вис
      const q = T - tf, x = Math.min(1, q / soft), D = yr - low - v0 * soft * 0.5;
      return { id: 'down', y: yr - v0 * soft * (x - x ** 3 + x ** 4 / 2) - D * ease(q, 0, td), c: null, z: 1 - ease(q, 0, 0.75 * td), tuck: 1 - ease(q, 0.1, 0.9 * td), loose: 1 - ease(q, -0.03, 0.17) };
    }
    if (T < tf + td + touch / FPS) return { id: 'touch', y: low, c: null, z: 0, tuck: 0, loose: 0 };
    const x = (T - tf - td - touch / FPS) / tu, D = yr - low, S = v0 * tu, A = -3 * tu * tu; // рывок: из покоя — точно в ту скорость, с которой начнётся полёт
    return { id: 'up', y: low + (10 * D - 4 * S + A / 2) * x ** 3 + (-15 * D + 7 * S - A) * x ** 4 + (6 * D - 3 * S + A / 2) * x ** 5, c: null, z: ease(x, 0.2, 1), tuck: ease(x, 0.25, 1), loose: ease(x, 0.74, 1.05) };
  };
  const posture = (s) => { const k = Math.min(1, Math.max(0, (s.y - low) / (yr - low))); shape(b, k, 0, body); b.leg.l = { ...b.leg.l, thigh: { ...b.leg.l.thigh, flexion: b.leg.l.thigh.flexion - 7 * s.tuck }, shin: { flexion: b.leg.l.shin.flexion - 9 * s.tuck } }; return k; };
  /** Рука на перекладине; в воздухе — где она была бы, если бы ещё держалась. */
  const grab = (k, iters) => { const e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, OVER, 40), elbowTo(h, pole[0].clone().lerp(pole[1], k), 160)], { iters, lim: { hand: [-40, 40] } }); b.mirror('r', ['arm']); return e.error; };
  const palmTurn = flat.turn(V(-1, 0, 0), V(0, 0.95, 0.3)), palmAt = V(-flat.lift - 0.002, H + clap[0] - 0.08, clap[1] - 0.03), out = V(-0.3, -1, 0.1); // локти под кистями, предплечья проходят позади перекладины
  let kept = null; // рука, которая держит (или держала бы) перекладину: следующий кадр начинает подбор от неё
  const place = (t, { times = 2, iters = 30 } = {}) => {
    const s = state(t), k = posture(s);
    let error = 0;
    if (kept) b.arm.r = { ...kept, protraction: b.arm.r.protraction, elevation: b.arm.r.elevation };
    b.fingers.r = fist; b.fingers.l = fist;
    for (let i = 0; i <= times; i++) {
      b.shift.y += s.y - middle().y;
      b.shift.x -= b.com().x;
      error = grab(k, iters);
      b.shift.z += -back * s.z - b.com().z;
    }
    b.shift.y += s.y - middle().y;
    error = grab(k, iters);
    kept = { ...b.arm.r };
    if (s.c !== null) {
      const h = b.hand('r'), d = h.wrist.clone().sub(h.shoulder).normalize(), E = elbowWay(b, 'r', d), W = h.wrist.clone(), Q = new THREE.Quaternion().setFromRotationMatrix(h.m);
      const hold = armTo(b, 'r', { p: W, q: Q, pole: E }, { straight: -7 }), fa = b.arm.r.fixed.clone(), meet = armTo(b, 'r', { p: palmAt, q: palmTurn, pole: out }, { straight: -7 }), fz = b.arm.r.fixed.clone();
      const x = s.c, go = 0.45 * ease(x, 0, 1) + 0.55 * (1.5 * x * x - 0.5 * x ** 3), p = curve(W, W.clone().add(V(0.01, 0.1, -0.015)), palmAt.clone().add(V(-0.1, 0.01, -0.005)), palmAt, go);
      armTo(b, 'r', { p, q: Q, pole: E.clone().lerp(out, ease(x, 0, 1)).normalize() }, { straight: -7 });
      Object.assign(b.arm.r, { supination: lerp(hold.supination, meet.supination, ease(x, 0.05, 0.95)), fixed: fa.slerp(fz, ease(x, 0.05, 0.95)) });
      b.fingers.r = mixed(fist, flat.fingers, 0.4 + 0.6 * ease(x, -0.2, 0.9));
      b.mirror('r', ['arm']); b.fingers.l = b.fingers.r;
    } else if (s.loose) { b.fingers.r = b.fingers.l = mixed(fist, flat.fingers, 0.4 * s.loose); }
    return { s, k, error };
  };
  // начало подбора: вис на прямых руках
  shape(b, 0, 0, body);
  b.aim('r', { u: V(-0.2, 1, 0.05).normalize(), m: V(1, 0, 0), bend: 8, twist: 0 }); b.mirror('r', ['arm']);
  b.shift.y = H - 0.59 - b.joint('upper_arm_r').y;
  for (let i = 0; i < 8; i++) { const q = P.clone(), e = b.reach('r', (h, [d]) => [at(h.hold, q.setY(H + d)), along(h.dir, OVER, 40), elbowTo(h, pole[0], 160), (h.a.elbow - straight) * 3], { extra: [[0, -0.4, 0.4]], iters: 120, lim: { hand: [-40, 40] } }); b.mirror('r', ['arm']); b.shift.y -= e.extra[0]; b.shift.z -= b.com().z; }
  low = middle().y; kept = { ...b.arm.r };
  log(`вис: плечи ${xyz(middle())}, стопы ${xyz(b.joint('foot_r'))}, ${b.text()}; отрыв при ${cm(yr)} см, скорость ${v0.toFixed(2)} м/с, подлёт ${cm((G * tf * tf) / 2)} см, повтор ${dur.toFixed(2)} с`);
  const from = (tf * FPS + down + touch / 2) / FPS, hand = b.patch('кисть', /^(hand|index|middle|ring|little|thumb)(?!.*_l$)/), fore = b.patch('предплечье', /^(forearm|radius)(?!.*_l$)/), line = [V(-0.6, H, 0), V(0.6, H, 0)], rows = [];
  let was = null;
  for (let i = 0; i < N; i++) { // от виса по кругу
    const t = from + i / FPS, r = place(t, { times: 3, iters: 50 }), now = b.joint('hand_r'), tip = b.joint('middle_03_r'), near = (part) => ((toLine(b.surface(part), ...line).gap - BAR.r) * 1000).toFixed(0);
    if (r.s.id !== 'touch' && (r.s.c !== null || i % 4 === 0)) { const [a, d] = r.s.c === null ? [b.arm.r.hand, b.arm.r.deviation] : wristOf(b, 'r'); rows.push(`${((t % dur)).toFixed(3)} ${r.s.id}: плечи ${cm(middle().y)} ${cm(middle().z)}, ошибка ${r.error.toFixed(1)}, локоть ${b.arm.r.elbow.toFixed(0)}°, запястье ${xyz(now)} (${a.toFixed(0)}/${d.toFixed(0)}°), разворот ${b.arm.r.supination.toFixed(0)}, перекладина до кисти ${near(hand)}, до предплечья ${near(fore)}, до тела ${(clear(b, H, BAR.r) * 1000).toFixed(0)} мм${was ? `, за кадр ${(now.distanceTo(was[0]) * 1000).toFixed(0)}/${(tip.distanceTo(was[1]) * 1000).toFixed(0)}` : ''}`); }
    was = [now, tip];
  }
  log(rows.join('\n     '));
  const palms = b.patch('ладонь', /^(hand|index|middle|ring|little)(?!.*_l$)/); place(0, { times: 3, iters: 50 });
  log(`хлопок: ладонь не доходит до середины на ${(b.gap(palms, V(-1, 0, 0), 0) * 1000).toFixed(1)} мм`);
  for (let i = 0; i < 8; i++) place(dur - (8 - i) / FPS);
  return film(b, log, {
    dur, fps: FPS, levels, pose: (t) => place(t), gear: () => gear,
    phases: [{ id: 'clap', dur: tf }, { id: 'down', dur: td }, { id: 'touch', dur: touch / FPS }, { id: 'up', dur: tu }, { id: 'clap', dur: tf }],
  });
}
