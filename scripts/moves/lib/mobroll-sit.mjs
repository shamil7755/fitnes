// Сидя на коврике: перекаты с обхваченными коленями, «колыбель» с голенью на руках, прижатие колена к валику.
import { V, lerp, rad, round, s5 } from './kit.mjs';
import { Body, SIDES, X, Y, Z, at, cm, elbowTo, facing, flip, xyz } from './body.mjs';
import { F, propped } from './breath-floor.mjs';
import { sitter } from './calves4-strap.mjs';
import { legAlong } from './mobroll-mat.mjs';
import { cushion, pace, rolling } from './pilates2-mat.mjs';
import { bisect } from './rollers.mjs';
import { touches } from './still-stretcha.mjs';
import { legSpan } from './stretch-pose.mjs';
import { drape, keep, legShell } from './stretch2-skin.mjs';
import { layLeg } from '../stretch2.mjs';

export { F, pace };

/**
 * Ладонь стороны s лежит на бедре или голени ноги leg (bone — thigh или shin) и ходит вместе с ней: k — место от верхнего сустава до нижнего (0…1, у голени больше 1 — под стопой),
 * out — с какой стороны, dir — куда пальцы, elbow — куда локоть (всё в мире, в нынешней позе). Возвращает hold(iters) → { miss, tilt }.
 */
export function onLeg(b, s, leg, { bone = 'shin', k, out, dir, elbow, twist = -60, to = 1.05, lim = {}, ...more }, log) {
  const w = b.world(), H = b.joint('thigh_' + leg, w), K = b.joint('shin_' + leg, w), A = b.joint('foot_' + leg, w), low = bone === 'shin', d = low ? A.clone().sub(K) : K.clone().sub(H), L = d.length();
  d.normalize();
  const front = low ? K.clone().sub(H) : K.clone().sub(A); front.addScaledVector(d, -front.dot(d)).normalize();
  const held = drape(b, s, legShell(b, leg, { bone, face: front, from: low ? -0.1 : 0.02, to, world: w }), { at: { s: k * L, out: out(d, front) }, dir: dir(d, front), name: `кисть ${s}: ${low ? 'голень' : 'бедро'}`, ...more }, log), grab = keep(b, `${bone}_${leg}`, held, w);
  b.fingers[s] = held.fingers; b.aimAt(s, grab().p, elbow, twist);
  return (iters) => { const g = grab(); b.reach(s, (h) => [at(h.wrist, g.p), facing(h.m, g.q, 14), elbowTo(h, elbow, 40)], { iters, lim: { hand: [-70, 60], ...lim } }); return { miss: b.joint('hand_' + s).distanceTo(g.p) * 1000, tilt: b.plant(s, g.q) }; };
}

/**
 * Сидя с обхваченными коленями: округлая спина перекатывается по коврику до лопаток и обратно, форма тела не меняется. Внизу стопы стоят на коврике, у лопаток голова не достаёт до него.
 * thigh, knee, spread — сгиб бедра и колена и разведение коленей, °; to — наклон таза у лопаток, hands — где ладони на голени. Возвращает { b, pose(u) }: u = 1 — сидя.
 */
export function rocker(fig, log, { thigh = 109, knee = 124, spread = 5, spine = [17, 18, 18, 18, 17], neck = [13, 13, 12], to = -157, hands = 0.3, air = -36 } = {}) {
  const b = new Body(fig), back = b.patch('back', /^(pelvis|spine|scapula|clavicle|thigh|neck|head|upper_arm)/, (p, n) => n[2] < 0.5 && p[1] > 0.6), bed = cushion(b, { part: back, top: F, volume: 1e-5 });
  const az = fig.joint(fig.pose({}).world, 'foot_r').z, soles = b.patch('подошвы', /^(foot|toes)_[rl]$/), heel = b.patch('пятки', /^foot_r$/, (p, n) => n[1] < -0.5 && p[2] < az - 0.005), ball = b.patch('носки', /^(foot|toes)_r$/, (p, n) => n[1] < -0.5 && p[2] > az + 0.09), head = b.patch('голова', /^(neck|head)/);
  b.spine = { flexion: spine }; b.neck = { flexion: neck };
  let flat = -20;
  const legs = (point) => { for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh, abduction: spread }, shin: { flexion: knee }, foot: { dorsiflexion: point }, toes: {} }; };
  const lean = (p) => { b.pelvis = { flexion: p }; b.shift.set(0, 0, 0); };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 12, elevation: 2 });
  legs(flat);
  // сидя: таз наклонён так, что стопы касаются коврика, и касаются всей подошвой
  const down = () => bisect((p) => { lean(p); bed.settle(); return -(b.gap(soles, Y, F) + 0.002); }, -75, -10, 20);
  let sit = down();
  flat = bisect((a) => { flat = a; legs(a); sit = down(); lean(sit); return b.gap(ball, Y, 0) - b.gap(heel, Y, 0); }, -45, 15, 14); legs(flat); sit = down(); lean(sit);
  // ладони лежат на голенях под коленями, пальцы — навстречу друг другу
  const hold = onLeg(b, 'r', 'r', { k: hands, out: (d, front) => front.clone().multiplyScalar(0.8).add(V(-0.6, 0, 0)), dir: (d, front) => V(1, 0, 0).addScaledVector(front, 0.7).addScaledVector(d, 0.3), elbow: V(-1, -0.7, -0.1), curl: [14, 26] }, log);
  b.fingers.l = b.fingers.r;
  let r; for (let i = 0; i < 3; i++) r = hold(120); b.mirror('r', ['arm']);
  const shift = rolling(b, bed, (k) => lean(lerp(sit, to, k)));
  const pose = (u) => { legs(lerp(flat, air, s5(Math.min(1, (1 - u) / 0.22)))); lean(lerp(to, sit, u)); b.shift.z = shift(1 - u); return bed.settle(); };
  for (const u of [1, 0.75, 0.5, 0.25, 0]) { const o = pose(u); log(`u ${u}: таз наклонён на ${b.pelvis.flexion.toFixed(0)}°, тазобедренные ${xyz(b.hips())}, коврик вдавлен на ${(o.deep * 1000).toFixed(1)}, стопы над ним на ${cm(b.gap(soles, Y, F))}, голова на ${cm(b.gap(head, Y, F))} см, центр тяжести ${cm(b.com().z - o.z)} от опоры`); }
  log(`сидя таз ${sit.toFixed(1)}°, стопа ${flat.toFixed(0)}°; ладони мимо ${r.miss.toFixed(1)}, доворот ${r.tilt.toFixed(0)}°, ${b.text()}, локоть ${xyz(b.joint('forearm_r'))}; ${touches(b, ['кисть r/кисть l', 'кисть r/голень l', 'предплечье r/бедро r', 'плечо r/бедро r', 'бедро r/бедро l', 'голень r/голень l', 'бедро r/корпус', 'голова/бедро r'])}`);
  return { b, pose };
}

/**
 * Сидя, левая нога вытянута: правая голень лежит поперёк перед грудью на двух ладонях — одна под коленом, другая под пяткой — и покачивается вправо-влево. Спина ровная.
 * out и up — насколько бедро отведено наружу и поднято, °, swing — на сколько ° оно качается; near — на сколько ° стопа ближе к телу, чем колено, rise — стопа выше колена, °. Возвращает { b, pose(w) }: w = 1 — нога ушла к колену, −1 — к стопе.
 */
export function cradle(fig, log, { out = 36, up = 41, swing = 7, near = 12, rise = 2, lean = 9, hands = [0.87, 1.12], sway = 1.5 } = {}) {
  const b = new Body(fig), sit = sitter(b, { sink: 0.008 });
  let w = 0, z;
  const right = () => { const a = rad(out + swing * w), e = rad(up + 1.5 * w), n = rad(near), t = rad(rise - 2.5 * w); return legAlong(b, 'r', V(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), V(Math.cos(n) * Math.cos(t), Math.sin(t), -Math.sin(n) * Math.cos(t)), 6); };
  const legs = () => { const l = layLeg(b, 'l', { x: 0.13, z, bend: 8, point: 18, roll: 8 }); return { l, r: right() }; };
  b.spine = { flexion: [2, 3, 3, 2, 1] }; b.neck = { flexion: [3, 4, 5] };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 1 });
  const trunk = () => { b.pitch = -lean; b.roll = -sway * w; b.spine.side_bend = (sway * w) / 5; };
  trunk(); z = sit(legs, 6).l.z; const y = b.hips().y;
  // правая ладонь снаружи и снизу обхватывает бедро у самого колена, левая лежит под пяткой, пальцы — вдоль голени
  const holds = {
    r: onLeg(b, 'r', 'r', { bone: 'thigh', k: hands[0], out: () => V(-0.75, -0.7, 0), dir: () => V(0.5, -0.45, 0.75), elbow: V(-1, -0.7, -0.4), twist: 0, curl: [16, 26] }, log),
    l: onLeg(b, 'l', 'r', { k: hands[1], to: 1.35, out: () => V(0.3, -1, 0), dir: () => V(-0.76, 0, 0.65), elbow: V(1, -0.35, -0.3), twist: 30, curl: [10, 16] }, log),
  };
  const pose = (at, iters = 40) => { w = at; trunk(); b.hipsAt(V(0, y, 0)); const l = legs(); return { l, o: Object.fromEntries(SIDES.map((s) => [s, holds[s](iters)])) }; };
  pose(0, 200);
  for (const at of [0, 1, 0, -1]) { const { l, o } = pose(at, 120); log(`${at}: таз ${xyz(b.hips())}, колено ${xyz(b.joint('shin_r'))} ${l.r.knee.toFixed(0)}/${l.r.miss.toFixed(0)}, голеностоп ${xyz(b.joint('foot_r'))}, левое колено ${l.l.knee.toFixed(0)}/${l.l.miss.toFixed(0)}, плечи ${xyz(b.joint('upper_arm_r'))} | ${xyz(b.joint('upper_arm_l'))}, локти ${xyz(b.joint('forearm_r'))} | ${xyz(b.joint('forearm_l'))}; руки ${SIDES.map((s) => `${o[s].miss.toFixed(1)}/${o[s].tilt.toFixed(0)}° ${b.text(s)}`).join(' | ')}; ${touches(b, ['кисть r/голень r', 'кисть r/бедро r', 'кисть l/стопа r', 'кисть l/голень r', 'предплечье r/бедро r', 'предплечье l/корпус', 'предплечье r/корпус', 'голень r/корпус', 'бедро r/корпус', 'стопа r/плечо l', 'стопа r/предплечье l'])}`); }
  return { b, pose, X, Z };
}

/**
 * Сидя с опорой на руки сзади: правая нога лежит коленом на валике из полотенца. Бедро напрягается и прижимает колено на press м, носок идёт на себя; левая нога согнута, стопа стоит.
 * bend — сгиб правого колена в покое, °: от него зависит толщина валика. Возвращает { P, pose(u), gear }: u = 1 — колено прижато.
 */
export function kneePress(fig, log, { bend = 22, press = 0.01, foot = [66, 86], x = 0.1, left = { x: 0.15, z: 0.4, yaw: 8 }, lean = 37, hands = { x: 0.04, back: 0.12 } } = {}) {
  let now = 1, less = null, heel = null;
  const under = (b) => b.gap(b.patch('под коленом', /^(thigh|shin)(_ease\d)?_r$/, (p, n) => n[2] < -0.3 && p[1] > 0.4 && p[1] < 0.5), Y, F);
  const right = (b, u, k) => {
    const h = b.heelOn('r', { x, z: 0, y: F, yaw: lerp(9, 4, u), up: lerp(...foot, u), sink: 0.003 }), H = b.joint('thigh_r'), l = legSpan(b.fig, k), p = V(h.p.x, h.p.y, H.z + Math.sqrt(l * l - (h.p.x - H.x) ** 2 - (h.p.y - H.y) ** 2));
    const r = b.legTo('r', { p, q: h.q, pole: V(-0.06, 1, 0) }); b.leg.r.toes = { extension: lerp(2, 14, u) }; heel = p.z - h.p.z;
    return r;
  };
  const legs = (b) => { const l = b.step('l', { y: F, ...left, pole: V(0.1, 1, 0) }), k = bend - (less === null ? 0 : less * now); return { l, r: right(b, now, k) }; };
  now = 0;
  const P = propped(fig, { lean, spine: [2, 2, 2, 2, 1], neck: [5, 6, 6], legs, hands }, log), { b } = P;
  // валик подходит под расслабленное колено; напряжённое опускается ровно на press
  const rest = under(b), knee = () => b.joint('shin_r').z, z = knee() - 0.012;
  less = bisect((d) => { right(b, 1, bend - d); return rest - under(b) - press; }, 0, 14, 18);
  const sink = 0.012, top = rest + sink, r = round(top / 2);
  const pose = (u) => { now = u; const l = legs(b); P.arms(); return { l, down: rest - under(b) }; };
  for (const u of [0, 0.5, 1]) { const { l, down } = pose(u); log(`u ${u}: колено ${l.r.knee.toFixed(1)}° ${xyz(b.joint('shin_r'))}, под ним ${cm(under(b))} см, опустилось на ${(down * 1000).toFixed(1)} мм, пятка ${heel.toFixed(3)}; левое ${l.l.knee.toFixed(0)}/${l.l.miss.toFixed(0)}; таз ${xyz(b.hips())}`); }
  log(`валик: радиус ${cm(r)}, середина z ${z.toFixed(3)}, верх ${cm(r * 2)}, под коленом в покое ${cm(rest)}`);
  return { P, b, pose, gear: { kind: 'kneeroll', radius: r, floor: F, x: -x + 0.005, z: round(z), width: 0.3 } };
}
export { flip };
