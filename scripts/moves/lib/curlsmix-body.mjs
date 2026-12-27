// Двигается всё тело: сгибания рук под перекладиной и тяга блоков с выпрямлением спины.
import * as THREE from 'three';
import { V, deg, lerp, round } from './kit.mjs';
import { SIDES, X, Y, Z, along, at, cm, elbowTo, toLine } from './body.mjs';
import { elbowOnly, square, stand } from './base.mjs';
import { cycle } from './cycle.mjs';
import { straight } from './prone.mjs';
import { root } from './solve.mjs';
import { plankOn } from './trx.mjs';

const turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(m);

/** Ритм, который помнит, какой сейчас момент: rhythm.t — секунда последнего запроса (для дыхания в удержании). */
export const clocked = (r) => { const own = { ...r, t: 0, u: (t, s) => { own.t = t; return r.u(t, s); } }; return own; };

/**
 * Сгибания под перекладиной хватом снизу: пятки на полу, тело прямое, плечи смотрят от груди к перекладине, работают только локти.
 * high — наклон тела к полу наверху, °; bend — сгиб локтя [внизу, наверху]. Высота перекладины находится сама: наверху плечо стоит точно поперёк корпуса.
 * Возвращает движение и высоту перекладины (gear получает её).
 */
export function curlUnder(b, log, { high, bend: [open, shut], half, r, toe = -14, feet = { x: 0.08, yaw: 6 }, protraction, elevation, spine, neck, wrist = 0, out = 0.06, pole = V(-0.12, -0.5, 1), rhythm, levels, gear }) {
  let heel = 0;
  const set = plankOn(b, (pitch) => b.heelOn('r', { ...feet, z: heel, up: -pitch + toe }), { spread: 0 });
  const posture = (k) => { b.spine = { flexion: spine }; b.neck = { flexion: neck }; for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(...protraction, k), elevation: lerp(...elevation, k) }); };
  const axes = () => { const q = turnOf(b.world()[b.id('spine_05')]); return { q, up: Y.clone().applyQuaternion(q), front: Z.clone().applyQuaternion(q) }; };
  // ---------- верх: плечо поперёк корпуса, локоть согнут — здесь и должна быть перекладина ----------
  posture(1); set(high - 90);
  const { up, front } = axes(), u = front.clone().add(V(-out, 0, 0)).normalize(), m = square(u, up);
  for (const e of [30, 70, shut]) { if (e === 30) b.aim('r', { u, m, bend: e, twist: 90 }); for (let i = 0; i < 2; i++) elbowOnly(b, 'r', { u, m, bend: e, twist: 90, axis: X, half, wrist }); }
  const top = b.hand('r').hold.clone();
  heel -= top.z;
  const P = V(-half, round(top.y), 0);
  const arms = (iters) => { const o = pole.clone().applyQuaternion(axes().q), e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, X), elbowTo(h, o, 160)], { wrist, iters, lim: { hand: [-32, 32] } }); b.mirror('r', ['arm']); return e; };
  const put = (k, pitch, iters) => { posture(k); set(pitch); return arms(iters); };
  put(1, high - 90, 150);
  const say = (name) => {
    const h = b.hand('r'), a = axes(), s = h.elbow.clone().sub(h.shoulder).normalize();
    log(`${name}: тело ${(90 + b.pitch).toFixed(1)}° к полу, локоть ${h.a.elbow.toFixed(0)}°, плечо к корпусу ${deg(Math.atan2(s.dot(a.front), -s.dot(a.up))).toFixed(0)}°, локоть до перекладины ${cm(h.elbow.distanceTo(V(h.elbow.x, P.y, 0)))} см, плечевой сустав ${h.shoulder.toArray().map(cm).join(' ')}, ${b.text()}; линия тела, мм: ${JSON.stringify(straight(b))}`);
  };
  say(`перекладина на высоте ${cm(P.y)} см, пятки в ${cm(heel)} см от неё; наверху`);
  // ---------- низ: руки почти прямые; по дороге запоминается, какому наклону отвечает какой сгиб ----------
  const N = 16, table = [];
  const reach = (pitch, k) => { put(k, pitch, 60); return b.arm.r.elbow; };
  let low = high - 90 - 4;
  for (; low > -80 && reach(low, 1 - (high - 90 - low) / 14) > open; low -= 1);
  low = root((p) => { put(0, p, 80); return b.arm.r.elbow - open; }, low + 1, low + 2, 1e-3, 14);
  for (let i = 0; i <= N; i++) { const p = lerp(low, high - 90, i / N); put(i / N, p, i ? 60 : 150); if (!i) say('внизу'); table.push([b.arm.r.elbow, i / N]); }
  /** Доля пути тела, при которой локоть согнут на e °. */
  const way = (e) => { const i = Math.max(1, table.findIndex(([v]) => v >= e)), [a, ka] = table[(table.at(-1)[0] <= e ? N : i) - 1], [c, kc] = table[table.at(-1)[0] <= e ? N : i]; return lerp(ka, kc, Math.min(1, Math.max(0, (e - a) / (c - a)))); };
  const res = cycle(b, log, { rhythm, levels, grips: '', pose: (v) => { const k = way(lerp(open, table.at(-1)[0], v)); put(k, lerp(low, high - 90, k), 40); return { at: { r: P } }; }, gear: () => gear(P.y) });
  const far = { голова: /^(head|neck)/, грудь: /^(spine|clavicle|pelvis)/ };
  log(`перекладина до тела, см: ${Object.entries(far).map(([n, re]) => { let g = Infinity, when = 0; res.frames.forEach((f, i) => { if (i % 2) return; const v = toLine(b.surface(b.patch('under ' + n, re), f.world), V(-0.4, P.y, 0), V(0.4, P.y, 0)).gap - r; if (v < g) { g = v; when = f.t; } }); return `${n} ${cm(g)} (${when.toFixed(1)} с)`; }).join(', ')}`);
  return res;
}

/**
 * Стойка, которая сама меняется по ходу повтора: from и to — параметры stand для начала и конца. Равновесие находится один раз в каждом из них
 * с руками, вытянутыми примерно к hands[i] (от плеча), дальше таз идёт между двумя положениями по дуге, а стопы стоят на месте.
 * Возвращает body(u) и shoulder(u) — где в этот момент правый плечевой сустав.
 */
export function standing(b, { feet, from, to, hands, girdle }, log) {
  const ends = [from, to].map((pose, i) => {
    for (const s of SIDES) Object.assign(b.arm[s], girdle(i));
    for (let n = 0; n < 3; n++) { stand(b, { feet, ...pose }, n === 2 ? log : undefined); b.aimAt('r', b.joint('upper_arm_r').clone().add(hands[i]), V(-0.4, -0.7, -0.6), 0); b.mirror('r', ['arm']); }
    return { hips: b.hips().clone(), pose };
  });
  const mix = (key, u) => { const list = ends.map((e) => [e.pose[key] ?? 0].flat()), n = Math.max(...list.map((v) => v.length)), out = Array.from({ length: n }, (_, i) => lerp(list[0][i] ?? list[0][0], list[1][i] ?? list[1][0], u)); return n > 1 ? out : out[0]; };
  const body = (u) => {
    b.pitch = mix('lean', u); b.spine = { ...b.spine, flexion: mix('spine', u) }; b.neck = { ...b.neck, flexion: mix('neck', u) };
    b.hipsAt(ends[0].hips.clone().lerp(ends[1].hips, u).add(V(0, 0.012 * Math.sin(Math.PI * u), 0)));
    b.steps({ r: feet, l: feet });
  };
  const N = 24, list = Array.from({ length: N + 1 }, (_, i) => { body(i / N); for (const s of SIDES) Object.assign(b.arm[s], girdle(i / N)); return b.joint('upper_arm_r').clone(); });
  return { body, shoulder: (u) => { const x = Math.min(1, Math.max(0, u)) * N, i = Math.min(N - 1, Math.floor(x)); return list[i].clone().lerp(list[i + 1], x - i); } };
}
