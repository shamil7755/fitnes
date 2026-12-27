// Пакет matquad, «птица-собака» со снарядом: полотенца, скользящие по полу, и петля от стопы к противоположной кисти.
import { lay } from '../../../src/body/gear/bands.ts';
import { V, lerp, round, s5 } from './kit.mjs';
import { cm } from './body.mjs';
import { ring } from './bands-ring.mjs';
import { armMix, side, sideQ } from './deadbug-prone.mjs';
import { armTo } from './flow-limbs.mjs';
import { gripFor } from './grip.mjs';
import { skinOf } from './pilates2-mat.mjs';
import { mixHands, turnOf } from './plankwork.mjs';
import { tiptoe } from './prone.mjs';
import { minimize, root } from './solve.mjs';
import { F, FLAT, SHIN, THIGH, handOver, lean, legWay, overLine, quad, say, shape, wristOf } from './matquad.mjs';
import { armSpan, kneel, legSpan } from './yoga-floor.mjs';

const DIP = 0.0075, SAG = 2.3; // колено с подвёрнутыми пальцами стоит ниже, чем с лежащей стопой, м; для этого таз на этой стороне опускается, °
/** Стоящая на коленях нога с подвёрнутыми пальцами: где голеностоп, если колено — над K, подошва наклонена на sole °. Для правой. */
function tucked(fig, knee, { x, yaw = 4, sole }) {
  const K = knee.clone().add(V(0, -DIP, 0)), at = tiptoe(fig, { x, z: 0, yaw, floor: F }), o = at.on(sole), dx = o.p.x - K.x, dy = o.p.y - K.y, z = K.z - Math.sqrt(SHIN ** 2 - dx * dx - dy * dy) - o.p.z;
  return { K, p: o.p.clone().add(V(0, 0, z)), q: o.q, toes: o.toes, ball: at.ball.clone().add(V(0, 0, z)), at };
}

/**
 * Левая кисть и правая стопа лежат на полотенцах и медленно разъезжаются: рука — вперёд на slide, нога — назад, пока не выпрямится; опора — правая ладонь на полу и левое колено на сложенном коврике.
 * sole — наклон подошвы [в начале, в конце], bow — сгиб опорного локтя в конце, sway — корпус подаётся вперёд, м. pose(u): 0 — на четвереньках, 1 — вытянуты.
 */
export function slideDog(fig, log, { base = 0.47, hand = 0.17, half = 0.1, slide = 0.26, sole = [80, 60], foot = 0.09, bow = 16, sway = 0.05, knee = 4, girdle = { protraction: 13, elevation: 5 } } = {}) {
  const Q = quad(fig, log, { base, hand, half }), { b, palm, hands, spot, pole } = Q, P = { r: palm.p.clone().setY(palm.p.y - F), l: side('l', palm.p) }, K = side('l', spot.K), start = tucked(fig, spot.K, { x: foot, sole: sole[0] });
  let d0 = null, twist = 0, z1 = start.ball.z - 0.3, error = 0, r, l, leg;
  const trunk = (u) => {
    const far = lerp(Q.far, armSpan(fig, bow), u), reach = d0 === null ? null : lerp(d0, armSpan(fig, 2), s5(Math.min(1, 1.4 * u))), palmL = P.l.clone().add(V(0, 0, slide * u));
    shape(b, FLAT);
    Object.assign(b.arm.l, { protraction: lerp(FLAT.protraction, girdle.protraction, u), elevation: lerp(FLAT.elevation, girdle.elevation, u) });
    const sag = -SAG * (1 - s5(Math.min(1, 5 * u))), put = ([p, y, z, t]) => { b.pitch = p; lean(b, sag, t); b.shift.y = y / 100; b.shift.z = z / 100; b.shift.x -= b.hips().x; };
    for (let i = 0; i < 2; i++) {
      const m = minimize([b.pitch, b.shift.y * 100, b.shift.z * 100, twist], (v) => {
        put(v);
        const w = b.world(), S = b.joint('upper_arm_r', w), H = b.joint('thigh_l', w), hip = b.hips(w);
        return [(S.distanceTo(P.r) - far) * 1000, (H.distanceTo(K) - THIGH) * 1000, (S.z - P.r.z + hip.z - K.z - sway * u) * 1000, reach === null ? v[3] : (b.joint('upper_arm_l', w).distanceTo(palmL) - reach) * 1000];
      }, [], { iters: 30, h: 1e-3 });
      put(m.x); twist = m.x[3]; error = Math.sqrt(m.cost);
      b.fingers.r = b.fingers.l = hands.H.fingers;
      r = armTo(b, 'r', { p: P.r, q: palm.q, pole }, { straight: -8 });
      l = armTo(b, 'l', { p: palmL, q: sideQ('l', palm.q), pole: side('l', pole) }, { straight: -8 });
    }
    kneel(b, 'l', spot);
  };
  const toeAt = (u) => { const o = start.at.on(lerp(sole[0], sole[1], u)); return { p: o.p.clone().add(V(0, 0, lerp(start.ball.z, z1, u))), q: o.q, toes: o.toes }; };
  const pose = (u) => { trunk(u); leg = b.legTo('r', { ...toeAt(u), pole: V(-0.04, -0.7, 1) }); return { r, l, leg, error, twist }; };
  trunk(0); d0 = b.joint('upper_arm_l').distanceTo(P.l);
  trunk(1); z1 = root((z) => { z1 = z; return (b.joint('thigh_r').distanceTo(toeAt(1).p) - legSpan(fig, knee)) * 100; }, z1, z1 - 0.01, 1e-5);
  /** Середины полотенец [x, z]: под ладонью и под голенью (вначале на нём стоят и колено, и носок). */
  const size = { hand: [0.2, 0.3, F], foot: [0.21, 0.56, F] }, tracks = (u) => ({ clothHand: [round(P.l.x + 0.005), round(P.l.z + 0.055 + slide * u)], clothFoot: [round(-foot - 0.005), round(lerp(start.ball.z, z1, u) - 0.06 + size.foot[1] / 2)] });
  log(`носок едет от ${cm(start.ball.z)} до ${cm(z1)} см, ладонь — на ${cm(slide)} см`);
  for (const u of [0, 0.1, 0.25, 0.5, 0.75, 1]) { const o = pose(u); log(`${Q.tell(`скольжение ${u}`)}; ошибка ${o.error.toFixed(2)}, поворот плеч ${o.twist.toFixed(1)}°, локти ${o.r.bend.toFixed(0)}° и ${o.l.bend.toFixed(0)}° (не достаёт ${o.l.miss.toFixed(1)}), запястья ${['r', 'l'].map((s) => wristOf(b, s).map((v) => v.toFixed(0)).join('/')).join(' | ')}, кисть над полотенцем ${handOver(b, 'l').toFixed(1)} мм`); }
  const cloths = [{ track: 'clothHand', size: size.hand }, { track: 'clothFoot', size: size.foot }, { at: [round(K.x), round(K.z - 0.17)], size: [0.2, 0.56, F], pad: true }];
  return { ...Q, pose, tracks, cloths };
}

/**
 * Петля надета на правую стопу и проходит под левой ладонью: на четвереньках ладонь прижимает её к коврику, а когда рука идёт вперёд, пальцы смыкаются на ленте.
 * Пальцы правой стопы подвёрнуты, лента держится на подошве. free — вытянутые рука и нога (для правой); half, hand, foot — колени, ладони и стопа от середины; belt — ширина ленты.
 * pose(u, снята ли нога с коврика), tracks() — места ленты, gear(tracks) — сама лента.
 */
export function bandDog(fig, log, { base = 0.485, hand = 0.15, half = 0.13, foot = 0.09, sole = 82, free, shed = 2.6, limit = 0.05, belt = 0.03, thick = 0.004, tight = 1.05, above = 0.035, wide = 0.043 }) {
  const Q = quad(fig, log, { base, hand, half }), { b, hands, palm, pole, spot } = Q, R = 0.011, start = tucked(fig, spot.K, { x: foot, sole });
  b.grasp({ ...gripFor(fig, R, 8, log), slant: 8 }, ['l']);
  const clench = b.fingers.l, hold = b.holds.l, shut = (k) => s5(Math.min(1, k * 1.7)), own = { between: (k) => mixHands(hands.H.fingers, clench, shut(k)), soft: { turn: hands.H.turn } };
  let x = 0, k = 0;
  const pose = (u, off = 1) => {
    k = u;
    const r = Q.stand({ x: x * u, tilt: lerp(-SAG, shed, off) * (1 - u), arms: { r: 1, l: 1 - s5(Math.min(1, 6 * u)) }, knees: { r: 0, l: 1 } });
    return { ...r, a: armMix(b, 'l', own, palm, pole, free.arm, u), l: legWay(b, 'r', start, free.leg, u, { toes: 0, slow: 1, out: 0.12, inward: 0.2, clear: 0.006 * Math.min(1, u * 12) }) }; // колено чуть наружу: лента проходит мимо него
  };
  pose(0, 0);
  x = overLine(b, (v) => { x = v; pose(1); }, palm.p.clone().add(V(0, 0, 0.06)), side('l', spot.K).add(V(0, 0, -0.12)), { limit }, log);
  pose(0.6);
  const sling = ring(b, 'r', 'foot', { above, reach: 0.032 }), over = [{ track: 'tieFoot', skin: sling.skin }, { track: 'tieHand', half: wide, squeeze: 0.6 }];
  // под раскрытой ладонью лента лежит у самой кожи, в кулаке — в середине хвата
  const tracks = (w = b.world()) => {
    const m = w[b.id('hand_l')], p = hold.at.clone().addScaledVector(hold.palm, -(R - 0.0035) * (1 - shut(k))).applyMatrix4(m), q = turnOf(m).multiply(hold.frame).normalize();
    return { tieFoot: sling.pose(w), tieHand: [...p.toArray().map((v) => round(v)), ...q.toArray().map((v) => round(v, 1e5))] };
  };
  const gear = (list, say2) => {
    const long = list.tieFoot.map((_, i) => lay({ over, loop: true, width: belt, thick, rest: 1e9 }, { at: { tieFoot: list.tieFoot[i], tieHand: list.tieHand[i] } }).length), min = Math.min(...long), max = Math.max(...long), rest = round(min / tight);
    say2?.(`лента: в покое ${cm(rest)} см, натянута в ${(min / rest).toFixed(2)}–${(max / rest).toFixed(2)} раза`);
    return { kind: 'band', over, loop: true, width: belt, thick, rest };
  };
  for (const [u, off] of [[0, 0], [0, 1], [0.1], [0.25], [0.5], [0.75], [1]]) { const o = pose(u, off), t = tracks(); log(`${Q.tell(`вытянуты ${u}`)}; рука ${o.a.bend.toFixed(0)}° ${say(b.joint('hand_l'))}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, кисть над ковриком ${handOver(b, 'l').toFixed(0)} мм, лента в кисти ${say(V(...t.tieHand))}, на стопе ${say(V(...t.tieFoot))}`); }
  return { ...Q, pose, tracks, gear };
}

/** Сколько от свободных участков ленты до кожи, мм, по кадрам через один-два, и чего она ближе всего касается. skip — части тела у самих опор, far — на сколько отступить от них, м. */
export function bandGap(b, { frames, extra }, band, { skip, far = 0.08, step = 4 }) {
  const all = b.rig.joints.filter((j) => !j.ease && !skip.test(j.name)).map((j) => j.name), groups = {};
  for (const n of all) (groups[n.replace(/_0\d.*$/, '')] ??= []).push(n);
  const out = [];
  for (let i = 0; i < frames.length; i += step) {
    const at = Object.fromEntries(Object.entries(extra.tracks ?? {}).map(([k, l]) => [k, l[i]])), hand = (g) => g && { p: V(...g), q: { x: g[3], y: g[4], z: g[5], w: g[6] } };
    const s = { at, grip: hand(extra.grip?.[i]), gripL: hand(extra.gripL?.[i]) }, ribs = lay(band, s).ribs, ends = band.over.map((o) => { const g = o.fist ? (o.fist === 'l' ? extra.gripL : extra.grip)[i] : o.track ? at[o.track] : o.at; return o.fist === 'l' ? V(-g[0], g[1], g[2]) : V(g[0], g[1], g[2]); });
    let best = { d: 0.099, n: '' };
    for (const [n, list] of Object.entries(groups)) {
      const skin = skinOf(b, b.patch('лента ' + n, new RegExp(`^(${list.join('|')})(_ease\\d)?$`)), frames[i].world, 0.05);
      for (const rib of ribs) if (ends.every((e) => e.distanceTo(rib[2]) > far)) for (const p of [rib[0], rib[2], rib[4]]) { const d = skin(p.x, p.y, p.z); if (d < best.d) best = { d, n, y: p.y, z: p.z }; }
    }
    out.push(`${(best.d * 1000).toFixed(0)}${best.n ? ` ${best.n}` : ''}`);
  }
  return out.join(', ');
}
