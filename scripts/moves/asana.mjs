// Йога стоя: дерево, воины и треугольник.
import { tempo } from './lib/kit.mjs';
import { Body, cm } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { dress } from './lib/hands.mjs';
import { MAT, SIDES, V, X, Z, arc, armSpan, armState, between, bezier, chest, holding, inLine, joint, leaving, legSpan, lerp, longHand, openHand, palmOnShin, part, planted, rad, soleOnThigh, stance, through, together, yogaMat } from './lib/asana-pose.mjs';

const F = MAT.thick;
/** Передняя поверхность одного бедра: по отдельным мышцам, иначе загорается и связка другой ноги. */
const thigh = (s, k) => Object.fromEntries(['rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'].map((m) => [`${m}@${s}`, k]));

export const moves = {
  // Стоит на правой ноге, левая стопа высоко на внутренней стороне бедра, ладони вместе над головой; выход — стопа на пол, ладони к груди
  'tree-pose': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -9 }, log), rhythm = tempo(holding({ out: 2, back: 2 })), state = leaving(rhythm);
    dress(b, H);
    const right = { x: 0.05, z: 0, y: F, yaw: 5 }, left = { x: 0.13, z: 0, y: F, yaw: 5 }, long = legSpan(b, 4), mid = (left.x - right.x) / 2;
    // куда приходит левая стопа, когда встаёт на пол
    b.hipsAt(V(mid, 0.88, 0)); b.step('l', left);
    const ground = (({ c, q }) => ({ p: c, q }))(joint(b, 'foot_l'));
    /** Таз над опорой: центр тяжести — в x, z; опорное колено почти прямое. raised ставит левую ногу. */
    const balance = (x, z, raised, times = 5) => {
      for (let i = 0; i < times; i++) {
        b.step('r', right); raised();
        const c = b.com();
        b.shift.x += x - c.x; b.shift.z += z - c.z;
        const hip = b.joint('thigh_r'), an = b.joint('foot_r');
        b.shift.y += an.y + Math.sqrt(long * long - (hip.x - an.x) ** 2 - (hip.z - an.z) ** 2) - hip.y;
      }
      return [b.step('r', right), raised()];
    };
    const over = V(-right.x, 0, b.arch(right));
    // стопа прижимается к бедру один раз, дальше держится за него
    let on;
    const press = (say) => { on = soleOnThigh(b, 'l', { y: 0.685, z: 0, turn: 12, slant: 16 }, say); return b.legTo('l', { ...on, pole: V(1, 0, 0.5) }); };
    b.hipsAt(V(-0.08, 0.88, 0));
    balance(over.x, over.z, press); press(log);
    const pin = joint(b, 'thigh_r').pin(on);
    const pose = (t) => {
      const { out, breath, x } = state(t), sway = breath * Math.sin(2 * Math.PI * 2 * x), a = part(out, 0, 0.92), f = part(out, 0, 0.76), w = part(out, 0.6, 1);
      b.roll = 0.35 * sway;
      b.spine = { flexion: [0, 0, -0.3 * breath, -0.4 * breath, -0.4 * breath] };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(0, 4, a), elevation: lerp(-2, -4, a) + 0.8 * breath });
      const [r, l] = balance(lerp(over.x + 0.004 * sway, mid, w), over.z, () => {
        const from = joint(b, 'thigh_r').place(pin), p = bezier([from.p, from.p.clone().add(V(0.1, -0.05, 0.05)), ground.p.clone().add(V(0.03, 0.16, 0.03)), ground.p], f);
        return b.legTo('l', { p, q: from.q.slerp(ground.q, f), pole: arc(V(1, 0, 0.5), V(0.1, 0, 1), f) });
      });
      const { y, z } = bezier([V(0, 0.625, 0.05), V(0, 0.52, 0.33), V(0, 0.18, 0.36), V(0, -0.1, 0.235)], a); // ладони обходят лицо
      const arm = together(b, H, { y, z, tilt: lerp(0, 16, a), pole: through(V(-1, 0, 0.6), V(-0.6, -0.8, 0.6), V(-0.7, -1, 0), a) });
      return { r, l, arm };
    };
    b.aimAt('r', b.joint('upper_arm_r').add(V(0.1, 0.45, 0.02)), V(-1, 0, 0.2), -90);
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.55, 'tensor_fasciae_latae@r': 0.7, 'calves@r': 1, 'soleus@r': 1, abs: 0.4, abductors: 0.4 }, gear: () => [yogaMat(-0.2)] });
    for (const [name, t] of [['в позе', 0], ['на двух ногах', 5.2]]) { const { r, l, arm } = pose(t); log(`${name}: колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} и ${l.miss.toFixed(1)} мм, таз ${b.hips().toArray().map(cm).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}, руки: ошибка ${arm.error.toFixed(2)}, кисть довёрнута на ${arm.tilt.toFixed(1)}°, ${b.text()}`); }
    return res;
  },

  // Правая нога впереди, колено над голеностопом; левая прямая, стопа развёрнута и вся на полу; таз смотрит вперёд, руки вверх. Выход — ноги прямые, руки вниз
  'warrior-one': (fig, log) => {
    const b = new Body(fig), rhythm = tempo(holding({ out: 2.2, back: 2.2 })), state = leaving(rhythm), bend = 80;
    dress(b, longHand);
    const trunk = (k, breath) => {
      b.yaw = lerp(8, 6, k); b.pitch = lerp(20, 8, k);
      b.spine = { flexion: [-5, -5, -5, -4, -4].map((v, i) => lerp(v, -1.5, k) - (i > 1 ? 0.35 * breath : 0)), rotation: lerp(-1.5, -1.2, k) };
      b.neck = { flexion: lerp(1, 0, k) };
    };
    // ширина шага — такая, чтобы переднее колено встало ровно над голеностопом
    let long = 1.1, feet, stand;
    for (let i = 0; i < 12; i++) {
      feet = { r: { x: 0.085, z: long / 2 - 0.02, y: F, yaw: 3 }, l: { x: 0.1, z: -long / 2 - 0.02, y: F, yaw: 45 } };
      trunk(0, 0); stand = stance(b, feet); stand({ r: legSpan(b, bend), l: legSpan(b, 4) });
      long += b.joint('shin_r').z - b.joint('foot_r').z;
    }
    log(`шаг ${cm(long)} см`);
    const pose = (t) => {
      const { out, breath } = state(t), k = part(out, 0, 1), a = part(out, 0, 0.97);
      trunk(k, breath);
      const legs = stand({ r: legSpan(b, lerp(bend, 5, k)), l: legSpan(b, 4) });
      const C = chest(b), f = rad(lerp(173, 6, a));
      for (const s of SIDES) {
        Object.assign(b.arm[s], { protraction: 0, elevation: lerp(4, -2, a) + 0.8 * breath });
        b.aim(s, { u: C.dir(V((s === 'r' ? -1 : 1) * lerp(0.02, 0.16, a), -Math.cos(f), Math.sin(f)).normalize()), m: C.dir(V(0, Math.sin(f), Math.cos(f))), bend: lerp(4, 12, a), twist: 0 });
      }
      return { legs };
    };
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...thigh('r', 1), 'gluteus_maximus@r': 0.7, 'gluteus_medius@r': 0.7, front_deltoids: 0.5 }, gear: () => [yogaMat(-0.02)] });
    for (const [name, t] of [['в позе', 0], ['ноги прямые', 5.3]]) { const { legs: [r, l] } = pose(t); log(`${name}: колени ${r.knee.toFixed(0)} и ${l.knee.toFixed(0)}°, не достаёт ${r.miss.toFixed(1)} и ${l.miss.toFixed(1)} мм, таз ${b.hips().toArray().map(cm).join(' ')}, колено над голеностопом ${cm(b.joint('shin_r').z - b.joint('foot_r').z)} см, центр тяжести ${b.com().toArray().map(cm).join(' ')}, кисть ${b.hand('r').wrist.toArray().map(cm).join(' ')}`); }
    return res;
  },

  // Стойка вдоль коврика: левая нога впереди, колено над голеностопом, правая прямая; корпус отвесно, руки в стороны, взгляд через левую ладонь. Выход — ноги прямые, руки вниз
  'warrior-two': (fig, log) => {
    const b = new Body(fig), rhythm = tempo(holding()), state = leaving(rhythm), bend = 82;
    dress(b, longHand);
    const trunk = (k, breath) => {
      b.yaw = lerp(18, 6, k); b.pitch = lerp(8, 5, k);
      b.spine = { flexion: [-2, -2, -2, -1.5, -1.5].map((v, i) => lerp(v, -1, k) - (i > 1 ? 0.35 * breath : 0)), rotation: lerp(-2.8, -1.2, k) };
      b.neck = { rotation: lerp(25, 0, part(k, 0, 0.9)), flexion: 0.5 };
    };
    let long = 1.28, feet, stand;
    const place = (k, knee) => { // центр тяжести — над линией стоп
      let legs, z = b.hips().z;
      for (let i = 0; i < 5; i++) { legs = stand({ r: legSpan(b, 4), l: legSpan(b, knee) }, z); z += 0.025 - b.com().z; }
      return legs;
    };
    for (let i = 0; i < 12; i++) {
      feet = { l: { x: long / 2 - 0.04, z: 0.03, y: F, yaw: 90 }, r: { x: long / 2 + 0.04, z: -0.03, y: F, yaw: -8 } };
      trunk(0, 0); stand = stance(b, feet, X); place(0, bend);
      long += b.joint('shin_l').x - b.joint('foot_l').x;
    }
    log(`стойка ${cm(long)} см`);
    const pose = (t) => {
      const { out, breath } = state(t), k = part(out, 0, 1), f = rad(lerp(90, 17, k));
      trunk(k, breath);
      for (const s of SIDES) {
        Object.assign(b.arm[s], { protraction: lerp(-2, 0, k), elevation: lerp(-4, -2, k) + 0.6 * breath });
        inLine(b, s, V((s === 'r' ? -1 : 1) * Math.sin(f), -Math.cos(f), lerp(0, 0.12, k)), V(0, 0, 1), { bend: lerp(0, 9, k), straight: 1 - k });
      }
      return { legs: place(k, lerp(bend, 5, k)) };
    };
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { ...thigh('l', 1), 'gluteus_maximus@l': 0.7, 'gluteus_medius@l': 0.7, front_deltoids: 0.5, abductors: 0.45 }, gear: () => [yogaMat(0, 'x')] });
    for (const [name, t] of [['в позе', 0], ['ноги прямые', 5]]) { const { legs: [r, l] } = pose(t); log(`${name}: колени ${l.knee.toFixed(0)} и ${r.knee.toFixed(0)}°, не достаёт ${l.miss.toFixed(1)} и ${r.miss.toFixed(1)} мм, таз ${b.hips().toArray().map(cm).join(' ')}, колено над голеностопом ${cm(b.joint('shin_l').x - b.joint('foot_l').x)} ${cm(b.joint('shin_l').z - b.joint('foot_l').z)} см, центр тяжести ${b.com().toArray().map(cm).join(' ')}, кисти ${cm(b.hand('r').wrist.y)} и ${cm(b.hand('l').wrist.y)}, плечи ${cm(b.joint('upper_arm_r').y)} и ${cm(b.joint('upper_arm_l').y)}`); }
    return res;
  },

  // Ноги прямые, стойка вдоль коврика, левая стопа впереди. Корпус вытянут вбок над левой ногой, левая ладонь на голени, правая рука отвесно вверх. Выход — корпус поднимается, руки остаются в одну линию
  'triangle-pose': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: -8 }), rhythm = tempo(holding({ out: 2, back: 2 })), state = leaving(rhythm), long = 1.04;
    dress(b, longHand);
    const feet = { l: { x: long / 2 - 0.03, z: 0.03, y: F, yaw: 90 }, r: { x: long / 2 + 0.03, z: -0.03, y: F, yaw: -10 } };
    // таз повёрнут к передней ноге и наклонён над ней, грудь развёрнута обратно вперёд: так обе стороны талии остаются длинными
    const trunk = (k, breath) => {
      b.roll = lerp(55.5, 0, k); b.pitch = lerp(6, 4, k); b.pelvis = { rotation: lerp(32, 6, k) };
      b.spine = { side_bend: lerp(3.5, 0, k), rotation: [-4, -5, -6.5, -7, -7].map((v) => lerp(v, -1.2, k)), flexion: [0, 0, 1, 1, 1].map((v) => lerp(0, -0.8, k) - v * 0.35 * breath) };
      b.neck = { rotation: lerp(-16, 0, part(k, 0, 0.9)), side_bend: lerp(-1, 0, k) };
    };
    trunk(0, 0);
    const stand = stance(b, feet, X), span = { r: legSpan(b, 4), l: legSpan(b, 4) };
    const place = () => { // центр тяжести — над линией стоп
      let legs, z = b.hips().z;
      for (let i = 0; i < 5; i++) { legs = stand(span, z); z += 0.025 - b.com().z; }
      return legs;
    };
    const scapulas = (k, breath) => { Object.assign(b.arm.r, { protraction: lerp(-3, -2, k), elevation: lerp(0, -4, k) + 0.6 * breath }); Object.assign(b.arm.l, { protraction: lerp(3, -2, k), elevation: lerp(-2, -4, k) + 0.6 * breath }); };
    // ладонь ложится на голень там, куда достаёт почти прямая рука
    place(); scapulas(0, 0);
    const down = b.joint('foot_l').sub(b.joint('shin_l')).normalize(), L = armSpan(b, 7), arm = () => on.p.clone().sub(b.joint('upper_arm_l'));
    let on, up = 0.2;
    b.fingers.l = H.fingers;
    for (let i = 0; i < 15; i++) {
      on = palmOnShin(b, 'l', H, { up, round: 24, turn: 5 }, log);
      inLine(b, 'l', arm(), Z, { bend: 7, straight: 0 }); // плечевой сустав сдвигается вслед за рукой
      const v = arm(); up += (v.length() - L) / v.normalize().dot(down);
    }
    const wrapped = on.wrap(), hold = () => planted(b, 'l', { p: on.p, q: on.q, wrist: -25, rest: (h) => (h.a.supination + 60) * 0.1, lim: { elbow: [0, 40] } });
    b.fingers.l = wrapped;
    for (let i = 0; i < 6; i++) hold();
    log(`запястье над голеностопом ${cm(up)} см, левая рука: ${b.text('l')}, мимо ${(b.hand('l').wrist.distanceTo(on.p) * 1000).toFixed(1)} мм, от отвеса ${cm(arm().x)} и ${cm(arm().z)} см`);
    const high = V(0, 1, 0).applyQuaternion(chest(b).q.clone().invert());
    let rest;
    const pose = (t) => {
      const { out, breath } = state(t), k = part(out, 0, 1);
      trunk(k, breath);
      const legs = place(); scapulas(k, breath);
      const C = chest(b);
      inLine(b, 'r', C.dir(arc(high, V(-1, 0, 0), k)), C.dir(arc(V(0, 0.7, 0.7), Z, k)), { twist: lerp(45, 0, k) });
      if (k > 0) { b.fingers.l = longHand.fingers; inLine(b, 'l', C.dir(X), C.dir(Z)); between(b, 'l', rest, armState(b, 'l'), part(k, 0, 0.8)); }
      else { b.fingers.l = wrapped; hold(); }
      return { legs };
    };
    for (let i = 0; i < 6; i++) pose(0); // поднятая рука сдвигает центр тяжести: левая запоминается, когда всё встало на место
    rest = armState(b, 'l');
    const res = cycle(b, log, { rhythm, pose: (_, t) => { pose(t); return {}; }, levels: { 'hamstring@l': 1, obliques: 1, abductors: 0.6 }, gear: () => [yogaMat(0, 'x')] });
    for (const [name, t] of [['в позе', 0], ['корпус прямо', 5.2]]) { const { legs: [r, l] } = pose(t), C = chest(b); log(`${name}: колени ${l.knee.toFixed(0)} и ${r.knee.toFixed(0)}°, не достаёт ${l.miss.toFixed(1)} и ${r.miss.toFixed(1)} мм, таз ${b.hips().toArray().map(cm).join(' ')}, центр тяжести ${b.com().toArray().map(cm).join(' ')}, грудь вдоль ${C.dir(V(0, 1, 0)).toArray().map((v) => v.toFixed(2)).join(' ')}, смотрит ${C.dir(Z).toArray().map((v) => v.toFixed(2)).join(' ')}, левая рука: ${b.text('l')}`); }
    return res;
  },
};
