// Планка, в которой ладони по очереди отрываются от пола и касаются противоположного плеча. Вес сначала уходит на опорную руку, таз при этом не поворачивается.
import * as THREE from 'three';
import { armTo, wristOf } from './flow-limbs.mjs';
import { V, lerp } from './kit.mjs';
import { Prone, clock, cm, ease, elbow, film, level, mirrored, palm, placed, spin, underHand, xyz } from './pushfloor.mjs';
import { lay } from './stretch-touch.mjs';
import { into } from './stretch2-skin.mjs';

/** Углы пальцев между двумя положениями кисти. */
const mixed = (a, c, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(c)])].map((j) => [j, Object.fromEntries([...new Set([...Object.keys(a[j] ?? {}), ...Object.keys(c[j] ?? {})])].map((d) => [d, lerp(a[j]?.[d] ?? 0, c[j]?.[d] ?? 0, k)]))]));
/** Кривая через четыре опорные точки (Безье): сходит от a к b и подходит к d от c. */
const curve = (a, b, c, d, t) => { const u = 1 - t; return V(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };

/**
 * x, z — запястья от середины и вперёд от носков, shoulders — плечи вперёд от носков, side — на сколько плечи уходят к опорной руке, м; bend — сгиб опорной руки, °.
 * Здесь считается правая рука. Показ начинается с касания левой, вторая половина повтора — то же правой.
 */
export function taps(fig, log, { feet, x = 0.185, z = 1.205, shoulders = 1.25, side = 0.055, bend = 7, line = 1, yaw = 6, time = [['shift', 0.5], ['lift', 1.2], ['touch', 0.4], ['down', 1.2], ['hold', 0.3]], levels, gear }) {
  const H = palm(fig, log, yaw), b = new Prone(fig, { hand: H, feet }), spot = placed(H, x, z), clocked = clock(time), T = clocked.total;
  const from = (id) => { let t = 0; for (const [n, d] of time) { if (n === id) return Math.round(t * 15) / 15; t += Math.round(d * 15) / 15; } return t; }, first = from('touch') + 0.2, c = clock(time, { first, half: true });
  const blades = (k) => b.blades({ r: lerp(5, 13, k), l: lerp(5, 8, k) }, { r: lerp(-5, 0, k), l: -6 });
  /** Сдвиг плеч за полповтора: от нуля к опорной руке и обратно, без остановок — дальше он продолжается в другую сторону. */
  const sway = (t) => side * Math.sin((Math.PI / 2) * Math.sin((Math.PI * t) / T));
  const body = (at, k) => { blades(k); b.lay({ at, line }); };
  /** Тело стоит на такой высоте, чтобы опорная рука была почти прямой. */
  const place = (dx, k) => { level(b, (at) => body(at, k), { x: dx, z: shoulders, s: 'l', spot, bend }, 0.56); b.prop('l', spot); };

  // касание: ладонь ложится на переднюю сторону левого плеча
  place(side, 1);
  const chest = b.turn(), up = V(0, 1, 0).applyQuaternion(chest), S = b.joint('upper_arm_l'), belly = V(0, 0, 1).applyQuaternion(chest); // к голове и вперёд от груди
  const n = up.clone().multiplyScalar(0.72).addScaledVector(belly, 0.68).add(V(0.12, 0, 0)).normalize(), dir = V(1, 0, 0).addScaledVector(belly, -0.35).addScaledVector(up, 0.1), pole = V(-0.45, -1, -0.1);
  log(`грудь: к голове ${xyz(up)}, вперёд ${xyz(belly)}`);
  b.setArm('r', { flexion: 90, abduction: 0, rotation: 0, elbow: 110, supination: -90, hand: 0 });
  const held = lay(b, 'r', { host: /^(upper_arm|clavicle|scapula|spine_05|spine_04|neck_01)(?!.*_r$)/, hold: 'spine_05', to: S.clone().addScaledVector(n, 0.06).add(V(-0.03, 0, 0)), n, dir, pole, flex: [12, 18], thumb: [0, 16, 8], wrist: 0, lim: { hand: [-45, 50], deviation: [-22, 28] } }, log);
  const E = b.joint('forearm_r'), A = b.joint('upper_arm_r'), W = b.joint('hand_r'), d = W.clone().sub(A).normalize(), touching = E.clone().sub(A).addScaledVector(d, -E.clone().sub(A).dot(d)).normalize(), start = elbow(30);
  log(`касание: плечо ${xyz(A)}, локоть ${xyz(E)}, запястье ${xyz(W)}, локоть смотрит ${xyz(touching)}`);

  const free = (o) => { armTo(b, 'r', o, { straight: -7 }); return { ...b.arm.r }; }, turnOf = () => new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('hand_r')]);
  /**
   * x — доля пути по времени: 0 — ладонь на полу, 1 — на плече. Сначала поднимается её основание, потом запястье расслабляется, кисть проходит под шеей впереди опорной руки и ложится на плечо по нормали.
   * Между полом и плечом меняются сами углы предплечья и запястья, поэтому кисть нигде не выворачивается; всё меняется плавно и вместе.
   */
  const hand = (x) => {
    const goal = held.follow(b.world()), a = spot.p, p = curve(a, a.clone().add(V(0.02, 0.17, 0.05)), goal.p.clone().addScaledVector(n, 0.12).add(V(-0.06, -0.04, 0)), goal.p, ease(x, 0, 1));
    const pole = start.clone().lerp(touching, ease(x, 0, 1)).normalize(), floor = free({ p: a, q: spot.q, pole: start }), on = free({ ...goal, pole: touching });
    b.fingers.r = mixed(H.fingers, held.fingers, ease(x, 0.2, 1));
    let r = armTo(b, 'r', { p, q: spot.q, pole }, { straight: -7 });
    Object.assign(b.arm.r, { supination: lerp(floor.supination, on.supination, ease(x, 0.1, 1)), fixed: floor.fixed.clone().slerp(on.fixed, ease(x, 0.05, 0.9)) });
    const peel = Math.asin(Math.min(0.85, ((p.y - a.y) / 0.165) * 0.92)), q = spin(V(1, 0, 0), (peel * 180) / Math.PI).multiply(spot.q).slerp(turnOf(), ease(x, 0.06, 0.55));
    r = armTo(b, 'r', { p, q, pole }, { straight: -7 });
    return (b.info.r = r);
  };
  const pose = (t) => { // t — от начала сдвига
    const s = c.k(((t - first) % T + T) % T), k = s.id === 'lift' ? s.x : s.id === 'touch' ? 1 : s.id === 'down' ? 1 - s.x : 0;
    place(sway(s.t), ease(k, 0, 1));
    hand(k);
    return k;
  };
  const parts = { arm: b.patch('предплечье', /^(forearm|radius)(?!.*_l$)/), palm: b.patch('кисть', /^(hand|index|middle|ring|little|thumb)(?!.*_l$)/), trunk: b.patch('грудь и голова', /^(spine|clavicle|scapula|neck|head)(?!.*_r$)/), other: b.patch('левая рука', /^(upper_arm|forearm|radius)(?!.*_r$)/) };
  const again = (t) => { // всё о кадре одной строкой: где кисть, не заломлено ли запястье, не задевает ли рука тело
    const k = pose(t), w = b.world(), [f, dev] = wristOf(b, 'r'), near = [['предплечье — тело', 'arm', 'trunk'], ['кисть — тело', 'palm', 'trunk'], ['кисть — левая рука', 'palm', 'other']].map(([name, i, j]) => `${name} ${((o) => `${o.mm.toFixed(0)}${o.mm < -3 ? ` у ${o.where.map((v) => v.toFixed(2)).join(' ')}, точек ${o.count}` : ''}`)(into(b, parts[i], parts[j], w))}`);
    log(`${t.toFixed(2)} с, ход ${k.toFixed(2)}: сгиб ${b.info.r.bend.toFixed(0)}°, разворот ${b.info.r.supination.toFixed(0)}°, кисть ${f.toFixed(0)}/${dev.toFixed(0)}°, запястье ${xyz(b.joint('hand_r'))}, до пола ${cm(underHand(b, 'r'))} см, равновесие ${b.balance().toFixed(1)} см, ${near.join(', ')} мм; левая ${b.info.l.bend.toFixed(0)}°`);
  };
  for (const t of [0, from('lift'), ...[0.27, 0.33, 0.4, 0.47, 0.53, 0.6, 0.67, 0.8, 0.93].map((d) => from('lift') + d), from('touch') + 0.2, from('hold')]) again(t);
  { // насколько плавно идёт кисть: путь запястья и кончика среднего пальца за кадр, мм
    const way = []; let was = null;
    for (let t = from('lift') - 1 / 15; t < from('touch') + 0.1; t += 1 / 15) { pose(t); const now = [b.joint('hand_r'), b.joint('middle_03_r')]; if (was) way.push(now.map((v, i) => (v.distanceTo(was[i]) * 1000).toFixed(0)).join('/')); was = now; }
    log(`за кадр, мм: ${way.join(' ')}`);
  }
  const cut = Math.round((T - first) * 15), flip = (list) => list.map((f) => mirrored(fig, f));
  return film(b, log, {
    dur: T, phases: c.phases, levels, pose: (t) => pose(t + first),
    rest: (f) => { const a = f.slice(0, cut), e = f.slice(cut); return [...flip(a), ...e, ...a, ...flip(e)]; }, // после опускания ладони очередь другой руки; первой — левая: она касается плеча, которое ближе к зрителю
    gear: () => { place(0, 0); hand(0); return gear(b); },
  });
}
