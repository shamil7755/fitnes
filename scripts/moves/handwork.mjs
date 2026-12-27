// Кисти, хват и предплечья: рычаги с грузом на одном конце, пронация и супинация, удержания, резинки, гибкий стержень, рис.
import { BENCH, FLEX, HOLD, KNEEL, LIFTS, SIDES, STANCE, V, X, Y, along, at, breath, breathing, cm, deg, elbowTo, flexLap, frameOf, lerp, lever, onEdge, oneArm, rad, right, round, smooth, tempo, turnHand, turnOf } from './lib/handwork.mjs';
import { stand } from './lib/base.mjs';
import { Body } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { gripFor } from './lib/grip.mjs';

/** Кисть к большому пальцу поднимают сгибатель и разгибатели у лучевой кости, к мизинцу — у локтевой. */
const RADIAL = { flexor_carpi_radialis: 1, extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, thumb_extensors: 0.6, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5, brachioradialis: 0.4 };
const ULNAR = { flexor_carpi_ulnaris: 1, extensor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 0.5, flexor_digitorum_profundus: 0.5 };
const FLEXORS = { flexor_carpi_radialis: 1, palmaris_longus: 1, flexor_carpi_ulnaris: 1, flexor_digitorum_superficialis: 1 };
const EXTENSORS = { extensor_carpi_radialis_longus: 1, extensor_carpi_radialis_brevis: 1, extensor_carpi_ulnaris: 1, extensor_digitorum: 1 };
/** Кисть и предплечье поворачивают: вниз — пронаторы, вверх — супинатор, а лёгкий груз всё время держат пальцы. */
const TURNERS = { pronator_teres: 1, supinator: 1, brachioradialis: 0.7, flexor_carpi_radialis: 0.6, flexor_digitorum_superficialis: 0.5, biceps: 0.3 };
/** Гибкий стержень: вниз — медленно, около трёх секунд. */
const SLOW = [{ id: 'top', dur: 0.5 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.4 }];
const BAR = 0.0145; // радиус рукояти гантели с блинами на одном конце, м
const held = (fig, log, r, slant) => new Body(fig, { ...gripFor(fig, r, slant, log), slant });
const bell = (side, plates, long = 0.21) => ({ kind: 'leverbell', r: BAR, side, long, plates });

export const moves = {
  // Рука опущена, блины впереди: кисть поднимает их к большому пальцу
  'n1697': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 5), range: [32, -24], toe: -1, load: [0.05, 0.24], rhythm: tempo(LIFTS), levels: right(RADIAL), gear: () => [bell(-1, [2.5, 1.25])] }),
  // То же, но наверху стоит неподвижно
  'n1698': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 5), range: [32, -24], toe: -1, load: [0.05, 0.24], rhythm: tempo(HOLD), levels: right(RADIAL), gear: () => [bell(-1, [2.5, 1.25])] }),
  // Блины сзади: кисть поднимает их за спиной, к мизинцу. Рукоять чуть развёрнута наружу, чтобы блины проходили мимо бедра
  'n1711': (fig, log) => lever(fig, log, { b: held(fig, log, BAR, 16), arm: { fore: -0.02, palm: V(1, 0, -0.17).normalize() }, range: [-24, 32], toe: 1, load: [0.05, 0.24], rhythm: tempo(LIFTS), levels: right(ULNAR), gear: () => [bell(1, [2.5, 1.25])] }),
  // Кувалда за нижний край рукояти: головка описывает дугу перед телом
  'n1710': (fig, log) => lever(fig, log, { b: held(fig, log, 0.016, 5), range: [32, -24], toe: -1, load: [0.05, 0.6], rhythm: tempo(LIFTS), levels: right(RADIAL), gear: () => [{ kind: 'sledgehammer', r: 0.016, side: -1, long: 0.6, kg: 4 }] }),

  // Предплечье на бедре, кисть согнута до упора и стоит; потом гантель опускается и поднимается снова
  'n1701': (fig, log) => {
    const b = held(fig, log, KNURL, 10), L = oneArm(b, { up: true, wrist: [0.21, 0.025], elbow: 0.18, slope: 26, free: 11 }, log), breathe = breathing(b);
    const pose = (u, t = 0) => { breathe(breath(t)); turnHand(b, L.hand(lerp(-36, 46, u))); return { at: { r: b.hand('r').hold.clone() }, tracks: {} }; };
    return cycle(b, log, { rhythm: tempo(HOLD), pose, levels: right({ ...FLEXORS, flexor_digitorum_profundus: 1, flexor_pollicis_longus: 0.6 }), gear: (frames) => [...dumbbells(8, { only: 'r' })(b, frames), BENCH], grips: 'r', warm: false });
  },

  // Предплечье на бедре и лежит на месте, поворачивается вокруг себя: гиря висит под кулаком, в середине пути выходит вперёд
  'n1699': (fig, log) => {
    const b = held(fig, log, 0.015, 10), L = oneArm(b, { up: true, wrist: [0.205, 0.045], elbow: 0.18, slope: 22, free: 0 }, log), a = b.arm.r;
    Object.assign(a, { hand: 0, deviation: 0, fixed: undefined });
    const h0 = b.hand('r'), fore = h0.wrist.clone().sub(h0.elbow).setY(0).normalize(), top = a.supination;
    log(`ладонь вверх: ${b.text()}, рукоять к полу под ${deg(Math.asin(h0.dir.y)).toFixed(0)}°`);
    const pose = (u) => {
      const k = Math.sin(Math.PI * u);
      a.supination = lerp(-172, top, u); a.deviation = 9 * k;
      const h = b.hand('r'), across = (v) => v.clone().addScaledVector(h.dir, -v.dot(h.dir)), down = across(V(0, -1, 0)).addScaledVector(across(fore), 0.9 * k).normalize();
      return { at: { r: h.hold.clone() }, tracks: { bell: frameOf(h.hold, h.dir, down.negate()) } };
    };
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const { tracks } = pose(u), h = b.hand('r'), q = tracks.bell; log(`${u}: рукоять ${h.hold.toArray().map(cm).join(' ')}, к полу под ${deg(Math.asin(h.dir.y)).toFixed(0)}°, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, поворот ${q.slice(3).join(' ')}`); }
    return cycle(b, log, { rhythm: tempo([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 2 }]), pose, levels: right(TURNERS), gear: () => [{ kind: 'kettlebell', kg: 8 }, BENCH], grips: '', warm: false });
  },

  // Предплечье лежит на скамье ребром, блины над кулаком наклонены наружу на 45° и стоят: их удерживают мышцы, которые поворачивают ладонь вниз
  'n1700': (fig, log) => {
    const slant = 8, b = held(fig, log, BAR, slant), P = onEdge(b, { ...KNEEL, wrist: [0.2, 0.04], elbow: 0.21, slope: 4, slant }, log), breathe = breathing(b, { amount: 0.4 });
    const pose = (u, t = 0) => { breathe(breath(t)); b.arm.r.supination += 45 * u; return { at: { r: b.hand('r').hold.clone() }, tracks: {} }; };
    for (const u of [0, 1]) { pose(u); const h = b.hand('r'); log(`${u}: рукоять от отвеса наружу на ${deg(Math.atan2(h.dir.x, -h.dir.y)).toFixed(0)}°, вперёд на ${deg(Math.asin(-h.dir.z)).toFixed(0)}°, кулак ${h.hold.toArray().map(cm).join(' ')}, груз ${h.hold.clone().addScaledVector(h.dir, -0.19).toArray().map(cm).join(' ')}, ${b.text()}`); }
    return cycle(b, log, { rhythm: tempo(HOLD), pose, levels: right({ pronator_teres: 1, pronator_quadratus: 1, flexor_carpi_radialis: 0.7, flexor_digitorum_superficialis: 0.6, flexor_digitorum_profundus: 0.5, brachioradialis: 0.5 }), gear: () => [bell(-1, [2.5], 0.17), ...P.gear], grips: 'r', warm: false });
  },

  // Гибкий стержень: левая рука держит конец на месте, правая кисть разгибается и скручивает его
  'n1656': (fig, log) => flexLap(fig, log, { up: false, lap: { wrist: [0.13, 0.03], elbow: 0.185, slope: 21, press: 0.008 }, range: [36, -42], still: 0.5, share: 0.4, rhythm: tempo(SLOW), levels: right(EXTENSORS) }),
  // То же ладонями вверх: кисть сгибается
  'n1657': (fig, log) => flexLap(fig, log, { up: true, slant: 18, lap: { wrist: [0.085, 0.025], elbow: 0.125, slope: 26 }, range: [-44, 38], rhythm: tempo(SLOW), levels: right(FLEXORS) }),

  // Стержень скручен вытянутыми руками, правая кисть отогнута вверх и медленно уступает; потом руки сгибаются, стержень встаёт перед грудью, левая кисть скручивает его снова
  'n1658': (fig, log) => {
    const b = held(fig, log, FLEX.r, -10), rhythm = tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 4 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }, { id: 'up', dur: 1.1 }, { id: 'up', dur: 1.7 }]);
    stand(b, { ...STANCE, lean: 0 }, log);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 6, elevation: 0 });
    // где середина стержня, куда смотрит его левый конец и куда — локти: руки вытянуты и стержень стоит перед грудью
    const FAR = [V(0, 1.18, 0.542), X, { r: V(-0.9, -0.5, 0), l: V(0.9, -0.5, 0) }], NEAR = [V(0.04, 1.21, 0.46), V(0.36, 0.93, 0.05).normalize(), { r: V(-0.5, -0.9, -0.3), l: V(0.8, 0.4, 0) }];
    // на границах отрезков: насколько стержень у груди, сгиб правой и левой кисти, °
    const KEYS = [[0, -43, 32], [0, -43, 32], [0, 40, 32], [0, 40, 32], [1, -43, 0], [1, -43, 32], [0, -43, 32]];
    let own = null, err = 0, turned = 0;
    const put = ([k, wr, wl], iters = 40) => {
      const at0 = {};
      const c = FAR[0].clone().lerp(NEAR[0], k), a = FAR[1].clone().lerp(NEAR[1], k).normalize(), hands = {};
      for (const s of SIDES) {
        const g = s === 'r' ? -1 : 1, p = c.clone().addScaledVector(a, g * FLEX.half), d = a.clone().multiplyScalar(g), wrist = g < 0 ? wr : wl, pole = FAR[2][s].clone().lerp(NEAR[2][s], k).normalize();
        err = Math.max(err, b.reach(s, (h) => [at(h.hold, p), along(h.dir, d), (h.a.hand - wrist) * 1.5, elbowTo(h, pole, 100), h.a.deviation * 0.15], { iters, stiff: 0.05 }).error);
        hands[s] = b.hand(s); at0[s] = p;
      }
      const { r, l } = hands, y = own ? own.clone().applyQuaternion(turnOf(l)) : r.palm;
      turned = deg(Math.atan2(r.palm.clone().cross(y).dot(a), r.palm.dot(y)));
      return { at: at0, tracks: { flexR: frameOf(r.hold, r.dir, r.palm), flexL: frameOf(l.hold, l.dir, y) } };
    };
    for (const s of SIDES) { const g = s === 'r' ? -1 : 1; b.aimAt(s, V(g * 0.12, 1.2, 0.45), V(g * 0.9, -0.5, 0), -90); }
    const pose = (_, t, iters) => { const i = rhythm.phases.findIndex((p) => t < p.to - 1e-6), p = rhythm.phases[i], k = smooth((t - p.from) / (p.to - p.from)); return put(KEYS[i].map((v, j) => lerp(v, KEYS[i + 1][j], k)), iters); };
    for (let i = 0; i < 4; i++) put(KEYS[0], 150);
    for (let t = 0; t < 6.8; t += 0.1) pose(0, t, 80);
    for (let i = 0; i < 4; i++) put(KEYS[4], 150);
    own = b.hand('r').palm.clone().applyQuaternion(turnOf(b.hand('l')).invert()); // здесь стержень не скручен: левая рука взялась за него
    for (const t of [6.8, 7.9, 8.75, 0.6, 1.6, 2.6, 3.6, 4.6, 5.4, 5.9]) {
      err = 0; for (let i = 0; i < 3; i++) pose(0, t, 80);
      log(`${t} с: ошибка ${err.toFixed(1)}, скручен на ${turned.toFixed(0)}°`);
      for (const s of SIDES) { const h = b.hand(s); log(`   ${s}: ${b.text(s)}; локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}`); }
    }
    return cycle(b, log, { rhythm, pose: (u, t) => pose(u, t), levels: { ...right(EXTENSORS), 'flexor_carpi_radialis@l': 0.35, 'flexor_carpi_ulnaris@l': 0.35, 'palmaris_longus@l': 0.35 }, gear: () => [FLEX], grips: '' });
  },

  // Гриф стоит на месте и крутится: кисти разгибаются по очереди, свободная в это время возвращается, чуть раскрывшись; потом всё в обратную сторону
  'n875': (fig, log) => {
    const slant = 9, own = gripFor(fig, 0.014, slant, log), b = new Body(fig, { ...own, slant }), half = 0.215, strokes = 4, one = 0.9, range = [30, -30]; // сгиб кисти в начале и в конце разгибания, °
    for (let i = 0; i < 2; i++) stand(b, { ...STANCE, lean: 0, neck: [3, 3, 3], load: [[0.14, V(0, 1, 0.36)]] }, i ? log : null);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 2, elevation: 0 });
    const sh = b.joint('upper_arm_r'), P = V(0, sh.y - 0.345, sh.z + 0.33), out = V(...fig.meta.anchors.palm_r.back).negate().normalize(), rest = 0.4;
    /** Хват: o — насколько раскрыта возвращающаяся кисть, она скользит по грифу. */
    const hold = (o) => ({ grip: Object.fromEntries(Object.entries(own.grip).map(([k, a]) => [k, k.startsWith('thumb') ? { ...a, abduction: (a.abduction ?? 0) + (k === 'thumb_01' ? 6 * o : 0), flexion: a.flexion * (1 - 0.25 * o) } : { ...a, flexion: a.flexion * (1 - 0.2 * o) }])), offset: V(...own.offset).addScaledVector(out, 0.004 * o).toArray(), slant });
    const rhythm = tempo([{ id: 'touch', dur: rest }, { id: 'up', dur: strokes * one }, { id: 'top', dur: rest }, { id: 'down', dur: strokes * one }]), turn = range[0] - range[1];
    let err = 0;
    const pose = (_, t, iters = 40) => {
      const s = t < rest ? 0 : t < rest + strokes * one ? (t - rest) / one : t < 2 * rest + strokes * one ? strokes : Math.max(0, strokes - (t - 2 * rest - strokes * one) / one), i = Math.min(strokes - 1, Math.floor(s + 1e-9)), e = smooth(s - i), open = Math.sin(Math.PI * e) ** 2;
      SIDES.forEach((side, j) => {
        const works = i % 2 === j, bend = lerp(...range, works ? e : 1 - e), g = side === 'r' ? -1 : 1, p = V(g * half, P.y, P.z);
        b.grasp(hold(works ? 0 : open), [side]);
        err = Math.max(err, b.reach(side, (h) => [at(h.hold, p), along(h.dir, X.clone().multiplyScalar(g)), (h.a.hand - bend) * 1.5, elbowTo(h, V(g * 0.55, -1, -0.4), 120)], { iters, stiff: 0.05, lim: { hand: [-50, 50] } }).error);
      });
      return { at: { r: V(-half, P.y, P.z), l: V(half, P.y, P.z) }, tracks: { bar: [round(P.y), round(P.z), round(-rad(turn) * (i + e), 1e5)] } };
    };
    for (const s of SIDES) b.aimAt(s, V((s === 'r' ? -1 : 1) * half, P.y + 0.03, P.z - 0.08), V(s === 'r' ? -0.25 : 0.25, -1, -0.5), -90);
    for (let i = 0; i < 4; i++) pose(0, 0, 150);
    for (const t of [0, rest + one / 2, rest + one, rest + 1.5 * one]) { for (let i = 0; i < 3; i++) { err = 0; pose(0, t, 80); } log(`${t.toFixed(2)} с: правая ${b.text()}; левая ${b.text('l')}; ошибка ${err.toFixed(1)}`); for (const s of SIDES) { const h = b.hand(s); log(`   ${s}: локоть ${h.elbow.toArray().map(cm).join(' ')}, запястье ${h.wrist.toArray().map(cm).join(' ')}, ладонь ${h.palm.toArray().map((v) => v.toFixed(2)).join(' ')}`); } }
    return cycle(b, log, { rhythm, pose, levels: { ...EXTENSORS, brachioradialis: 0.7, ...Object.fromEntries(Object.keys(FLEXORS).map((k) => [k, 0.6])) }, gear: () => [{ kind: 'shortbar', plates: [5] }] });
  },
};
