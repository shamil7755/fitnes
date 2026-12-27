// Пресс на блоках и повороты: рукоять сбоку, канат сверху и через плечо, тренажёр для поворотов, лэндмайн, штанга, медбол, резина.
import * as THREE from 'three';
import { V, deg, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, along, at, cm, elbowTo, flipQ, sign, taking } from './lib/body.mjs';
import { sit, stand } from './lib/base.mjs';
import { shortest, wheelOf } from './lib/cable.mjs';
import { cycle } from './lib/cycle.mjs';
import { gripFor } from './lib/grip.mjs';
import { dress, openHand, planted } from './lib/hands.mjs';
import { loop } from './lib/jumps-air.mjs';
import { yoke } from './lib/lunges3-bar.mjs';
import { cuffOn } from './lib/kick-cuff.mjs';
import { hipCurl, pair } from './lib/legraises.mjs';
import { backOf, behindEars, matGear } from './lib/supine.mjs';
import { onKnees } from './lib/prone.mjs';
import { bothHands, ropeOf } from './lib/absgear-hands.mjs';
import { onWaist } from './lib/cablecurls-hold.mjs';
import { BALL } from './lib/absgear-ball.mjs';
import { arc } from './lib/cablefly.mjs';
import { armOf, ballWay, bump, calm, carry, ease, facingHand, flight, free, look, mixArm, onSphere, player, reachHold } from './lib/balls.mjs';
import { facing, wheelAt } from './lib/cablats2-more.mjs';
import { balance, chestOf } from './lib/still-abs.mjs';
import { bracket, clearance, legsText, pivot, ringBand, route, stacked, stages, through, weigh, withChest } from './lib/abscable-turn.mjs';
import { HOOK, hold, lengthOf, roped, shouldered, sideRope, threads } from './lib/abscable-rope.mjs';
import { BOSU, overDome, toDome } from './lib/abscable-bosu.mjs';
import { bowed, holdAtChest, riding, yoked } from './lib/abscable-crunch.mjs';

/** Одиночная рукоять блока. */
const HANDLE = 0.0165;
/** Повтор начинается с конца усилия: это кадр для картинки. */
const fromTop = (top, down, touch, up) => tempo([{ id: 'top', dur: top }, { id: 'down', dur: down }, { id: 'touch', dur: touch }, { id: 'up', dur: up }]);
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const mid = (b) => b.joint('upper_arm_r').add(b.joint('upper_arm_l')).multiplyScalar(0.5);
const say = (e) => `ошибки ${e.l.toFixed(1)} и ${e.r.toFixed(1)}, правая довёрнута на ${e.tilt.toFixed(0)}°, мимо ${e.off.toFixed(1)} мм`;
/** Рукоять встаёт поперёк и руки, и троса: тогда скоба проходит по обе стороны предплечья. like — куда она смотрела бы сама, k — насколько её довернуть. */
const across = (arm, line, like, k) => { const n = arm.clone().cross(line).normalize(); if (n.dot(like) < 0) n.negate(); return like.clone().normalize().multiplyScalar(1 - k).addScaledVector(n, k).normalize(); };
const FORE = [/^(forearm|radius)(_ease\d)?_l/], HEAD = [/^(head|neck)/];

export const moves = {
  // Стойка слева, ролик внизу: из приседа к блоку прямые руки идут наискось вверх, над дальнее плечо; задняя стопа поворачивается на носке
  'n756': (fig, log) => {
    const H = bothHands(fig, {}, log), b = H.dress(new Body(fig)), post = { at: [1.24, 0.95], turn: -90, pulley: 0.2, r: HANDLE, side: 'l', picked: 4 }, foot = pivot(fig, [0.225, 0.1]);
    const from = V(0.62, -0.54, 0.46), to = V(-0.24, 0.78, 0.58), W = wheelAt(post);
    let legs, e;
    const pose = (u, iters = 40, times = 3) => {
      const k = u * (1 + 0.3 * (1 - u)), d = arc(from, to, u), way = deg(Math.atan2(d.x, d.z)) - 3 * u * u; // ноги начинают первыми; грудь смотрит туда же, куда вытянуты руки
      b.yaw = 0.64 * way; b.pitch = lerp(20, 0, k); b.spine = { flexion: lerp(3, -1.4, k), rotation: 0.076 * way }; b.neck = { flexion: lerp(-3, -6, u), rotation: 0.02 * way };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(12, 7, u), elevation: lerp(-2, 15, u) });
      legs = weigh(b, { hip: lerp(0.7, 0.858, k), over: [lerp(0.05, -0.07, k), 0.03], feet: { r: foot(lerp(-10, 16, k), lerp(14, 0, k ** 0.7)), l: foot(lerp(16, -36, k), lerp(0, 38, k ** 1.3)) } }, times);
      const p = mid(b).addScaledVector(d, lerp(0.522, 0.512, u)), side = V(1, 0, 0).transformDirection(chestOf(b)), low = V(0, -1, 0).addScaledVector(d, d.y), h = b.hand('l');
      // наверху трос идёт почти вдоль левой руки: её локоть уходит назад, от троса
      e = H.put(b, { p, axis: across(h.hold.clone().sub(h.elbow), W.clone().sub(p), low, 0.75 * smooth((u - 0.2) / 0.8)), poles: { l: side.clone().multiplyScalar(lerp(1, 0.3, u)).add(V(0, lerp(-0.9, -0.72, u), -0.45 * smooth(u * 1.4))), r: side.clone().negate().add(V(0, -0.9, 0)) }, roll: side.clone().multiplyScalar(-0.77).addScaledVector(d, -0.64), firm: lerp(20, 4.5, smooth(u * 1.4)) }, iters);
      return { at: { l: p } };
    };
    b.hipsAt(V(0, 0.8, 0));
    for (let i = 0; i < 5; i++) pose(0.5, 150, 6);
    for (let i = 5; i <= 10; i++) pose(i / 10, 100, 5);
    const fore = b.patch('левое предплечье', ...FORE), head = b.patch('голова', ...HEAD);
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { for (let i = 4; i >= 0; i--) pose(Math.min(1, u + i * 0.05), 80); const c = b.com(), h = b.hand('l').hold; log(`u ${u}: рукоять ${h.toArray().map(cm).join(' ')}, ${legsText(legs)}, центр тяжести ${cm(c.x)} ${cm(c.z)}; ${say(e)} | ${b.text('l')} | ${b.text('r')}; скоба до предплечья ${cm(bracket(b, 'l', fore, W))}, трос до головы ${cm(clearance(b, head, h, W))} см`); }
    return cycle(b, log, {
      rhythm: fromTop(0.5, 2.2, 0.3, 1.5), pose: (u) => pose(u), grips: 'rl',
      levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, 'external_oblique@r': 0.7, 'internal_oblique@l': 0.7, rectus_abdominis: 0.6, front_deltoids: 0.6, deltoid_lateral: 0.4, gluteal: 0.25, quadriceps: 0.2 },
      gear: (_, t) => [{ kind: 'onecable', ...post, rope: ropeOf(post, t.gripL) }],
    });
  },

  // Стойка слева на уровне плеч: выжать рукоять вперёд, на прямых руках повернуть только грудь от блока, вернуться и подтянуть рукоять к груди
  'n532': (fig, log) => {
    const H = bothHands(fig, {}, log), b = stand(H.dress(new Body(fig)), { feet: { x: 0.165, z: 0, yaw: 10 }, hip: 0.85, lean: 3, spine: 0, neck: [-1, -1, -1] }, log), sh = b.joint('upper_arm_r'), hip = b.hips();
    const post = { at: [1.12, round(sh.z + 0.55)], turn: -90, pulley: 1.32, r: HANDLE, side: 'l', picked: 3 }, near = V(0, sh.y - 0.13, sh.z + 0.235), far = V(0, sh.y - 0.05, sh.z + 0.545), share = [0.12, 0.19, 0.24, 0.25, 0.2], W = wheelAt(post);
    const pole = (x, out) => V(x * lerp(1, 0.3, out), -0.8, -0.1), ride = withChest(b);
    let e;
    const pose = ({ out, turn }, iters = 40) => {
      b.spine = { flexion: 0, rotation: share.map((k) => -40 * k * turn) }; b.neck = { flexion: -1, rotation: 2.5 * turn };
      b.hipsAt(hip); b.steps({ x: 0.165, z: 0, yaw: 10 });
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(-2, 12, out), elevation: -3 });
      const r = ride(), p = r.p(near.clone().lerp(far, out).add(V(0.02 * turn, 0, 0)));
      e = H.put(b, { p, axis: r.d(V(0, -1, lerp(0.05, -0.12, out))), poles: { l: r.d(pole(1, out)), r: r.d(pole(-1, out)) }, roll: r.d(V(-0.77, 0, -0.64)), firm: 20 }, iters);
      return { at: { l: p } };
    };
    for (let i = 0; i < 4; i++) pose({ out: 0, turn: 0 }, 150);
    const fore = b.patch('левое предплечье', ...FORE);
    for (const [out, turn] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1]]) { for (let i = 3; i >= 0; i--) pose({ out: Math.max(0, out - (turn ? 0 : i * 0.1)), turn: Math.max(0, turn - i * 0.12) }, 80); const h = b.hand('l').hold; log(`руки ${out}, поворот ${turn}: рукоять ${h.toArray().map(cm).join(' ')}; ${say(e)} | ${b.text('l')} | ${b.text('r')}; трос до предплечья ${cm(clearance(b, fore, h, W, 0.2))} см`); }
    const rhythm = stages([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.6, turn: 0 }, { id: 'in', dur: 1, out: 0 }, { id: 'touch', dur: 0.2 }, { id: 'press', dur: 1, out: 1 }, { id: 'up', dur: 1.4, turn: 1 }], { turn: 1, out: 1 });
    return cycle(b, log, {
      rhythm, pose: (u, t) => pose(rhythm.at(t)), grips: 'rl',
      levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8, transversus_abdominis: 0.8, deltoid_anterior: 0.35, chest: 0.3, triceps: 0.25 },
      gear: (_, t) => [{ kind: 'onecable', ...post, rope: ropeOf(post, t.gripL) }],
    });
  },

  // Стойка справа вплотную, ролик наверху: рукоять у плеча, локоть у бока, рука не двигается — вниз к блоку наклоняется корпус
  'n490': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, HANDLE, slant, log), slant }), feet = { x: 0.125, z: 0, yaw: 8 }, post = { at: [-0.63, 0.05], turn: 90, pulley: 2, r: HANDLE, side: 'r', picked: 4 }, C = facing(post), way = [5, -27], share = [0.8, 1.15, 1.2, 1.05, 0.8];
    b.pitch = 1; b.spine = { flexion: 0 }; b.neck = { flexion: 0 };
    balance(b, feet, { hip: 0.868 }, log); onWaist(b, log);
    const hip = b.hips(), wrist = b.joint('hand_l'), q = new THREE.Quaternion().setFromRotationMatrix(b.world()[b.id('hand_l')]);
    // локоть прижат к рёбрам, предплечье почти отвесно, ладонь смотрит к голове и назад; рукоять — поперёк троса
    Object.assign(b.arm.r, { elevation: -2, protraction: 2 });
    const S = b.joint('upper_arm_r'), E = S.clone().add(V(-0.035, -0.2505, 0.09)), F = V(-0.34, 1, 0.06).normalize(), P = V(0.78, 0, -0.62);
    b.aimAt('r', E.clone().addScaledVector(F, 0.2476), V(0, -1, -0.2), 40);
    let r;
    for (let i = 0; i < 4; i++) r = b.reach('r', (h) => [at(h.elbow, E, 600), h.wrist.clone().sub(h.elbow).normalize().sub(F).toArray().map((v) => v * 60), h.dir.dot(C.wheel.clone().sub(h.hold).normalize()) * 57, along(h.palm, P, 12)], { iters: 200, lim: { hand: [-45, 45] } });
    { const h = b.hand('r'), side = b.surface(b.patch('бок', /^(spine|pelvis)/)), elbow = b.surface(b.patch('локоть', /^(forearm|upper_arm)(_ease\d)?_r/, (v) => v[1] < 1.2 && v[1] > 1.02)); let m = Infinity; for (let i = 0; i < elbow.length; i += 3) for (let k = 0; k < side.length; k += 9) m = Math.min(m, Math.hypot(elbow[i] - side[k], elbow[i + 1] - side[k + 1], elbow[i + 2] - side[k + 2])); log(`рука: рукоять от плеча ${h.hold.clone().sub(S).toArray().map(cm).join(' ')}, ось ${h.dir.toArray().map((v) => v.toFixed(2)).join(' ')}, локоть до бока ${cm(m)} см, ${b.text('r')}, ошибка ${r.error.toFixed(1)}`); }
    let e, legs;
    const pose = (u, iters = 40) => {
      const s = lerp(...way, u), x = -s * 0.0008; // таз чуть уходит от блока: вес остаётся над стопами
      b.spine = { flexion: 0.4 * u, side_bend: share.map((k) => (k * s) / 5) }; b.neck = { flexion: 0, side_bend: s * 0.05 };
      b.hipsAt(hip.clone().add(V(x, 0, 0))); legs = b.steps(feet);
      e = planted(b, 'l', { p: wrist.clone().add(V(x, 0, 0)), q, pole: V(1, 0.05, -0.35), wrist: -60, rest: (h) => (h.a.supination - lerp(-60, -72, u)) * 3 }, { iters });
      return {};
    };
    const head = b.patch('голова', ...HEAD);
    for (let i = 0; i < 4; i++) pose(0.3, 120);
    for (const u of [0, 0.5, 1]) { for (let i = 5; i >= 0; i--) pose(Math.max(0, u - i * 0.05)); const h = b.hand('r'); log(`u ${u}: рукоять ${h.hold.toArray().map(cm).join(' ')}, до ролика ${cm(h.hold.distanceTo(C.wheel))}, трос до головы ${cm(clearance(b, head, h.hold, C.wheel))} см, локоть ${h.elbow.toArray().map(cm).join(' ')}, ${legsText(legs)}; левая кисть: ошибка ${e.error.toFixed(1)}, довёрнута ${e.tilt.toFixed(0)}°, ${b.text('l')}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.5, 2.1, 0.3, 1.5), pose: (u) => pose(u), grips: 'r',
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, 'external_oblique@l': 0.35, 'internal_oblique@l': 0.35, rectus_abdominis: 0.4, 'lower_back@r': 0.4, 'latissimus_dorsi@r': 0.35, 'biceps@r': 0.3 },
      gear: (frames) => [C.gear(b, frames)],
    });
  },

  // Стойка слева, ролик у пола: человек поворачивается к блоку спиной, канат ложится на ближнее плечо, вес переходит на дальнюю ногу
  'n120': (fig, log) => {
    const r = 0.0145, slant = 14, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), post = { at: [1.5, 0.2], turn: -90, pulley: 0.2, r, picked: 4 }, W = wheelAt(post), foot = pivot(fig, [0.34, 0.06]);
    // место кулаков в осях груди: сначала прямые руки тянутся к блоку, потом проходят перед ближним плечом на высоте подбородка и опускаются к груди
    const ride = withChest(b), M = mid(b), way = through([[0, V(0.25, -0.27, 0.34)], [0.42, V(0.24, 0.15, 0.24)], [0.68, V(0.2, 0.2, 0.17)], [1, V(0.175, -0.01, 0.165)]]), half = 0.042;
    const pole = { r: through([[0, V(-0.4, -1, 0)], [0.55, V(-0.5, -1, 0.35)], [1, V(-0.4, -1, 0.5)]]), l: through([[0, V(0.5, -1, 0)], [0.55, V(-0.1, -1, 0.7)], [1, V(0.3, -1, 0.45)]]) };
    const skin = b.patch('плечи, спина и таз', /^(spine|clavicle|scapula|pelvis|thigh|upper_arm|neck)/, (p) => p[1] > 0.7 && (Math.abs(p[0]) < 0.17 || p[1] > 1.27));
    const ends = [];
    let legs, e, R;
    const pose = (u, iters = 40, times = 3) => {
      const k = u * (1 + 0.15 * (1 - u)), rise = Math.sin(Math.PI * k); // таз начинает поворот раньше плеч и рук, посередине человек чуть выпрямляется
      b.yaw = lerp(28, -78, k); b.pitch = lerp(14, 12, k) - 3 * rise; b.spine = { flexion: lerp(3, 5, k) - 1.5 * rise, rotation: lerp(4.4, -4.4, u) }; b.neck = { flexion: lerp(-3, -1, u), rotation: lerp(3, -3, u), side_bend: lerp(0, -4, u) };
      Object.assign(b.arm.r, { protraction: 14, elevation: lerp(-2, 4, u) }); Object.assign(b.arm.l, { protraction: lerp(6, 4, u), elevation: lerp(-4, 2, u) });
      legs = weigh(b, { hip: lerp(0.74, 0.73, k) + 0.05 * rise, over: [lerp(0.09, -0.17, k), 0.03], feet: { r: foot(lerp(8, 72, k), 8 * rise), l: foot(lerp(26, -58, k), lerp(0, 44, k ** 1.4)) } }, times);
      // пока блок сбоку, правый кулак выше левого: иначе его прядь прошла бы сквозь левую руку
      const c = ride(), m = c.p(M.clone().add(way(u))), d = W.clone().sub(m).normalize(), low = 1.45 * smooth(u / 0.25) * (1 - smooth((u - 0.42) / 0.55)), n = c.d(V(Math.cos(low), -Math.sin(low), 0));
      n.addScaledVector(d, -n.dot(d)).normalize();
      const p = { r: m.clone().addScaledVector(n, -half), l: m.clone().addScaledVector(n, half) }, S = b.fig.surface(b.world(), skin), outOf = (s) => { const h = b.hand(s); return h.hold.addScaledVector(h.dir, -0.05); };
      // кулаки держат канат, как молоток: большие пальцы вверх, а канат гнётся у пальцев сам
      const from = d.clone().negate();
      e = hold(b, { p, axis: { r: from, l: from } }, { pole: Object.fromEntries(SIDES.map((s) => [s, c.d(pole[s](u))])), bend: 0.5, free: 90, roll: 0.35 }, iters);
      R = shouldered(S, { r: outOf('r'), l: outOf('l') }, W, r);
      return { at: p, tracks: { ...threads('strandR', R.strand.r), ...threads('strandL', R.strand.l) } };
    };
    b.hipsAt(V(0, 0.8, 0)); b.setArms({ flexion: 60, abduction: 10, rotation: 0, elbow: 60, supination: -90 });
    for (let i = 0; i < 4; i++) pose(0.3, 150, 6);
    const start = route(b, pose);
    const kink = (s) => { const h = b.hand(s); return deg(h.dir.angleTo(h.hold.clone().addScaledVector(h.dir, -0.05).sub(R.strand[s][1]))); };
    for (let i = 0; i <= 10; i++) { start(i / 10); pose(i / 10); const c = b.com(), h = { r: b.hand('r'), l: b.hand('l') }; log(`u ${i / 10}: кулаки ${h.r.hold.toArray().map(cm).join(' ')} | ${h.l.hold.toArray().map(cm).join(' ')}, карабин ${R.knot.toArray().map(cm).join(' ')}, левое плечо ${h.l.shoulder.toArray().map(cm).join(' ')}; точек на прядях ${R.strand.r.length} и ${R.strand.l.length}, длина ${cm(lengthOf(R.strand.r))} и ${cm(lengthOf(R.strand.l))}, на тросе ${R.rest.length}; ${legsText(legs)}, центр тяжести ${cm(c.x)} ${cm(c.z)}; излом ${kink('r').toFixed(0)} и ${kink('l').toFixed(0)}°, ошибки ${e.r.toFixed(1)} и ${e.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.5, 2.6, 0.3, 2.1), pose: (u) => { start(u); const f = pose(u); ends.push(R.knot.clone().addScaledVector(W.clone().sub(R.knot).normalize(), HOOK)); return f; }, grips: 'rl',
      levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, 'external_oblique@r': 0.7, 'internal_oblique@l': 0.7, rectus_abdominis: 0.9, front_deltoids: 0.5, latissimus_dorsi: 0.35, gluteal: 0.25, quadriceps: 0.2 },
      gear: () => [sideRope(post, ends, { bent: true })],
    });
  },

  // Лицом к стойке: петля зажата в кулаках, как бита. От левого бедра руки по дуге уходят над правое плечо, таз поворачивается, левая пятка отрывается
  'n1289': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, 0.011, slant, log), slant }), post = { kind: 'post', x: 0.2, z: 1.45, r: 0.026, height: 0.9 }, A = V(post.x, 0.4, post.z), foot = pivot(fig, [0.235, 0.09]);
    // место рук в осях груди: у левого бедра, перед грудью, над правым плечом
    const ride = withChest(b), M = mid(b), way = through([[0, V(0.05, -0.3, 0.33)], [0.5, V(-0.02, -0.1, 0.45)], [1, V(-0.19, 0.13, 0.36)]]);
    const pole = { r: through([[0, V(-0.7, -0.8, -0.3)], [0.5, V(-0.7, -1, 0)], [1, V(-0.8, -0.8, 0)]]), l: through([[0, V(0.7, -0.6, -0.6)], [0.5, V(0.6, -1, 0)], [1, V(0.35, -1, 0.1)]]) };
    let legs, e;
    const pose = (u, iters = 40, times = 3) => {
      const k = u * (1 + 0.35 * (1 - u)); // удар начинают ноги и таз, руки догоняют
      b.yaw = lerp(30, -42, k); b.pitch = lerp(17, 3, k); b.spine = { flexion: lerp(1, -0.6, k), rotation: lerp(4.4, -4.2, u) }; b.neck = { flexion: lerp(-5, -2, u), rotation: lerp(-5, 5, u) };
      Object.assign(b.arm.r, { protraction: lerp(14, 2, u), elevation: lerp(-3, 6, u) }); Object.assign(b.arm.l, { protraction: lerp(4, 14, u), elevation: lerp(-3, 6, u) });
      legs = weigh(b, { hip: lerp(0.7, 0.855, k), over: [lerp(0.06, -0.07, k), 0.03], feet: { r: foot(lerp(8, 24, k)), l: foot(lerp(20, -34, k), lerp(0, 40, k ** 1.3)) } }, times);
      // бита отвечает предплечьям: внизу она наклонена вперёд, наверху стоит почти отвесно
      const c = ride(), o = mid(b), m = c.p(M.clone().add(way(u))), h = m.clone().sub(o).setY(0).normalize(), tilt = rad(lerp(32, -26, u)), n = V(0, -Math.cos(tilt), 0).addScaledVector(h, -Math.sin(tilt));
      e = stacked(b, { mid: m, axis: n, top: 'l' }, { pole: Object.fromEntries(SIDES.map((s) => [s, c.d(pole[s](u))])) }, iters);
      return { at: e.at };
    };
    b.hipsAt(V(0, 0.8, 0)); b.setArms({ flexion: 60, abduction: 10, rotation: 0, elbow: 60, supination: -90 });
    for (let i = 0; i < 4; i++) pose(0.5, 150, 6);
    const start = route(b, pose);
    for (let i = 0; i <= 5; i++) { start(i / 5); pose(i / 5); const c = b.com(), h = { r: b.hand('r'), l: b.hand('l') }; log(`u ${i / 5}: кулаки ${h.r.hold.toArray().map(cm).join(' ')} | ${h.l.hold.toArray().map(cm).join(' ')}, плечи ${h.r.shoulder.toArray().map(cm).join(' ')} | ${h.l.shoulder.toArray().map(cm).join(' ')}; ${legsText(legs)}, центр тяжести ${cm(c.x)} ${cm(c.z)}; ошибки ${e.error.r.toFixed(1)} и ${e.error.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.5, 2.1, 0.35, 1.5), pose: (u) => { start(u); return pose(u); }, grips: 'rl',
      levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, 'external_oblique@r': 0.7, 'internal_oblique@l': 0.7, rectus_abdominis: 0.6, front_deltoids: 0.6, gluteal: 0.55, quadriceps: 0.5, deltoid_lateral: 0.35 },
      gear: (frames, t) => [post, ringBand(frames, t, { over: [{ fist: 'l' }, { fist: 'r' }, { at: [A.x, A.y, A.z], r: post.r }], width: 0.042, thick: 0.006 }, log)],
    });
  },

  // На коленях лицом к блоку, кулаки у ушей: до половины пути корпус скручивается прямо, дальше локоть поворачивается к колену другой стороны; стороны чередуются
  'n398': (fig, log) => {
    const F = 0.012, slant = 14, r = 0.0145, C = { kind: 'column', z: 0.92, pulley: 1.98, hold: 'rope', r }, W = wheelOf(C), b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), kneel = onKnees(b, { floor: F });
    const bow = [[-3, 17], [-3, 18], [-2, 17], [0, 15], [0, 11]], turn = [3, 6, 8, 9, 8], lean = [0, 1, 2, 2, 1], ride = riding(b), spot = [V(-0.158, 1.56, 0.24), V(-0.172, 1.67, 0.145)], out = [V(-0.25, -0.9, 0.4), V(-0.3, -0.75, 0.65)];
    let e, R;
    const pose = (u, side, iters = 40) => {
      const w = side * smooth((u - 0.35) / 0.65); // вторая половина пути — с поворотом
      b.spine = { flexion: bowed(bow, u), rotation: turn.map((k) => k * w), side_bend: lean.map((k) => k * w) }; b.neck = { flexion: lerp(1, 5.5, u), side_bend: 3 * w }; // голова уходит из-под ближней пряди
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, 10, u), elevation: lerp(6, 4, u) });
      b.pitch = lerp(30, 36, u); b.hipsAt(kneel.hip); kneel.legs();
      const c = ride(), P = Object.fromEntries(SIDES.map((s) => [s, c.p(s, spot[0].clone().lerp(spot[1], u))])), S = R ? R.outs : P, from = Object.fromEntries(SIDES.map((s) => [s, S[s].clone().sub(R ? R.knot : W).normalize()]));
      e = hold(b, { p: P, axis: from }, { pole: Object.fromEntries(SIDES.map((s) => [s, c.d(s, out[0].clone().lerp(out[1], u))])), bend: 0.3, roll: 0.3 }, iters);
      R = roped(W, { r: b.hand('r'), l: b.hand('l') });
      return { at: P };
    };
    b.pitch = 32; kneel.set(-16); b.setArms({ flexion: 100, abduction: 20, rotation: 0, elbow: 110, supination: -90 });
    for (let i = 0; i < 4; i++) pose(1, 0, 150);
    const start = { 1: route(b, (u, n) => pose(u, 1, n), { n: 20 }), [-1]: route(b, (u, n) => pose(u, -1, n), { n: 20 }) }, head = b.patch('голова', ...HEAD);
    for (const side of [1, -1]) for (const u of [0, 0.5, 1]) { start[side](u); pose(u, side); const a = side > 0 ? 'r' : 'l', o = side > 0 ? 'l' : 'r', h = b.hand(a), knee = b.joint('shin_' + o); log(`поворот ${side}, ${u}: кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')} до колена ${cm(h.elbow.distanceTo(knee))} см (вбок ${cm(h.elbow.x - knee.x)}), излом ${R.kink.r.toFixed(0)} и ${R.kink.l.toFixed(0)}°, канат до головы ${cm(clearance(b, head, R.outs.r, R.knot))} и ${cm(clearance(b, head, R.outs.l, R.knot))}, ошибки ${e.r.toFixed(1)} и ${e.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}`); }
    const rhythm = taking([{ id: 'up', dur: 1.5 }, { id: 'top', dur: 0.5 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.25 }], { sides: ['l', 'r'], first: 1 }), ends = [];
    return cycle(b, log, {
      rhythm, grips: 'rl', levels: { rectus_abdominis: 1, external_oblique: 0.9, internal_oblique: 0.9, transversus_abdominis: 0.5 },
      pose: (_, t) => { const k = rhythm.u(t, 'r') - rhythm.u(t, 'l'), side = k < 0 ? -1 : 1; start[side](Math.abs(k)); const f = pose(Math.abs(k), side); ends.push(R.end.clone()); return f; },
      gear: () => [{ ...C, rope: round(shortest(C, ends)) }, { kind: 'mat', width: 0.6, length: 0.84, thick: F, z: -0.2 }],
    });
  },

  // Сидя спиной к блоку: кулаки лежат на плечах, канат проходит по бокам шеи назад; таз стоит на месте, рёбра идут к тазу, локти — к бёдрам
  'n129': (fig, log) => {
    const slant = 14, r = 0.0145, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), post = { at: [0, -1.2], turn: 0, pulley: 1.75, r, picked: 4 }, top = 0.44;
    const bow = [[-4, 14], [-4, 16], [-3, 16], [-1, 13], [0, 9]];
    sit(b, { top, lean: 2, spine: bowed(bow, 0), neck: [1, 1, 1], feet: { x: 0.19, z: 0.42, yaw: 14 }, seat: [-0.3, 0.12] }, log);
    return behind(b, log, { post, bow, hips: b.hips(), gear: [{ kind: 'bench', top, width: 0.28, length: 0.79, thick: 0.08, from: -0.64, alone: true }] });
  },

  // Стоя спиной к блоку: кулаки у верха груди, канат лежит на плечах; корпус скручивается как можно ниже, колени чуть согнуты, таз отходит назад
  'n788': (fig, log) => {
    const slant = 14, r = 0.0145, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant }), post = { at: [0, -0.95], turn: 0, pulley: 2, r, picked: 4 }, feet = { x: 0.13, z: 0, yaw: 10 };
    const bow = [[-2, 16], [-2, 18], [-1, 18], [0, 15], [0, 10]], mid = b.arch(feet);
    b.hipsAt(V(0, 0.86, 0));
    const set = (u) => { b.pitch = lerp(3, 24, u); return weigh(b, { hip: lerp(0.862, 0.83, u), over: [0, mid], feet }); };
    return behind(b, log, { post, bow, set });
  },

  // Лёжа ногами к нижнему блоку, обе щиколотки на одном тросе: из прямого угла в коленях таз подкручивается и отрывается от пола, грудь и голова лежат
  'n125': (fig, log) => {
    const b = new Body(fig), post = { at: [0, 1.06], turn: 180, pulley: 0.44, r: 0.0125, picked: 3 }, W = wheelAt(post), lead = 0.25, legs = (u) => pair(b, { thigh: lerp(90, 146, u), shin: lerp(0, 24, u), x: 0.08, point: 12 });
    const C = hipCurl(b, { legs, top: [15, 16, 15, 10, -2] }, log), H = behindEars(b, {}, log);
    C.put(0, 0); H.put(['r'], { pole: V(-1, 0.05, 0.2), iters: 150 }); b.mirror('r', ['arm']);
    const put = (u) => C.put(smooth(u * 0.85 + 0.15 * u * u), u), poses = [0, 0.5, 1].map((u) => { put(u); return b.world(); }), cuffs = SIDES.map((s) => cuffOn(fig, poses, { side: s, ring: -90 })), ends = [];
    const pose = (u) => {
      put(u);
      const w = b.world(), [r, l] = cuffs.map((c) => c.track(w)), mid = V((r[0] + l[0]) / 2, (r[1] + l[1]) / 2, (r[2] + l[2]) / 2);
      ends.push(mid.addScaledVector(W.clone().sub(mid).normalize(), lead + 0.015));
      return { tracks: { cuffR: r, cuffL: l } };
    };
    for (const u of [0, 0.5, 1]) { pose(u); const f = b.joint('foot_r'), k = b.joint('shin_r'), h = b.hips(); log(`${u}: таз ${h.toArray().map(cm).join(' ')}, колено ${k.toArray().map(cm).join(' ')}, голеностоп ${f.toArray().map(cm).join(' ')}, кольцо ${ends.at(-1).toArray().map(cm).join(' ')}, до ролика ${cm(ends.at(-1).distanceTo(W))}`); }
    ends.length = 0;
    return cycle(b, log, {
      rhythm: fromTop(0.7, 2.2, 0.3, 1.5), pose, levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.6, iliacus: 0.5, psoas_major: 0.5, rectus_femoris: 0.4 },
      gear: () => [{ ...sideRope(post, ends), kind: 'anklepair', cuffs: cuffs.map((c) => c.gear), wire: 0.0036, lead }, matGear(-0.3, { length: 1.35 })],
    });
  },

  // Верх спины на фитболе, таз высоко, прямые руки над грудью на уровне ролика: корпус поворачивается от блока, плечи перекатываются по мячу, мяч чуть откатывается навстречу
  'n128': (fig, log) => {
    const H = bothHands(fig, {}, log), b = H.dress(new Body(fig)), skinOf = b.patch('верх спины и плечи', /^(spine_0[345]|clavicle|scapula|upper_arm|neck)/, (p) => p[1] > 1.1), RHO = 0.125, SINK = 0.02;
    const ride = withChest(b), M = mid(b), share = [0.14, 0.2, 0.23, 0.23, 0.2], hip = V(0, 0.595, 0.46), feet = { r: { x: 0.17, z: 0, yaw: 10 }, l: { x: 0.17, z: 0, yaw: 10 } };
    let e, R, legs, C;
    const pose = (u, iters = 40) => {
      hip.y = lerp(0.595, 0.632, u); // плечо толще спины: таз поднимается вслед за ним, и тело остаётся прямым
      const pelvis = -26 * u, spine = -41 * u, roll = ((pelvis + spine) * Math.PI) / 180;
      b.pelvis = { rotation: pelvis }; b.spine = { flexion: lerp(-1, 0, u), rotation: share.map((k) => k * spine) }; b.neck = { flexion: 1, rotation: -1.5 * u };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: s === 'l' ? lerp(8, 15, u) : lerp(8, 4, u), elevation: -2 });
      // мяч катится под спиной без скольжения: вдвое медленнее, чем кожа спины по нему
      C = V((-roll * RHO) / 2, BALL.r - BALL.flat, 0);
      const gap = (a) => { b.pitch = a; b.hipsAt(hip); const P = b.surface(skinOf); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - C.x, P[i + 1] - C.y, P[i + 2] - C.z)); return (m - BALL.r + SINK) * 1000; };
      let a0 = b.pitch < -40 ? b.pitch : -76, f0 = gap(a0), a1 = a0 + 1, f1 = gap(a1);
      for (let i = 0; i < 6 && Math.abs(f1) > 0.05; i++) { const a = a1 - (f1 * (a1 - a0)) / (f1 - f0); [a0, f0, a1, f1] = [a1, f1, a, gap(a)]; }
      legs = b.steps(feet);
      const c = ride(), p = c.p(M.clone().add(V(lerp(0, -0.055, u), -0.02, lerp(0.545, 0.512, u))));
      const h = b.hand('l'), low = c.d(V(0, -1, 0));
      e = H.put(b, { p, axis: across(h.hold.clone().sub(h.elbow), R.clone().sub(p), low, 0.35 * smooth((u - 0.2) / 0.8)), poles: { l: c.d(V(lerp(1, -0.85, u), lerp(-0.5, -0.8, u), -0.3)), r: c.d(V(-1, -0.5, -0.2)) }, roll: c.d(V(lerp(-0.77, -0.93, u), 0, lerp(-0.64, -0.36, u))), firm: 12 }, iters); // локоть и запястье уходят из-под троса, скоба обходит предплечье с двух сторон
      return { at: { l: p }, tracks: { ball: [round(C.x), round(C.y), 0, round(-C.x / BALL.r, 1e5)] } };
    };
    b.pitch = -76; b.hipsAt(hip);
    { const k = b.joint('shin_r'); feet.r.z = feet.l.z = round(hip.z + 0.4223 * Math.cos(Math.asin((hip.y - 0.485) / 0.4223)) - 0.03); log(`стопы z ${feet.r.z}, колено ${k.toArray().map(cm)}`); }
    R = V(1.12, 1.4, 0);
    const hold0 = pose(0, 150).at.l, post = { at: [1.12, round(hold0.z - 0.3)], turn: -90, pulley: round(hold0.y + 0.21, 100), r: HANDLE, side: 'l', picked: 3 };
    R = wheelAt(post);
    for (let i = 0; i < 4; i++) pose(0, 150);
    const start = route(b, pose, { n: 20 });
    const fore = b.patch('левое предплечье', ...FORE), up = b.patch('левое плечо', /^(upper_arm|clavicle)(_ease\d)?_l/);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { start(u); pose(u); const h = b.hand('l').hold; log(`${u}: рукоять ${h.toArray().map(cm).join(' ')}, наклон корпуса ${(b.pitch + 90).toFixed(1)}°, мяч ${cm(C.x)}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')} | ${b.joint('upper_arm_l').toArray().map(cm).join(' ')}, ${legsText(legs)}; ${say(e)} | ${b.text('l')} | ${b.text('r')}; трос до предплечья ${cm(clearance(b, fore, h, R, 0.2))}, до плеча ${cm(clearance(b, up, h, R))}, скоба до предплечья ${cm(bracket(b, 'l', fore, R))}`); }
    return cycle(b, log, {
      rhythm: fromTop(0.6, 2.2, 0.3, 1.6), pose: (u) => { start(u); return pose(u); }, grips: 'rl',
      levels: { 'external_oblique@l': 1, 'internal_oblique@r': 1, 'external_oblique@r': 0.7, 'internal_oblique@l': 0.7, rectus_abdominis: 0.8, gluteal: 0.4, front_deltoids: 0.3 },
      gear: (_, t) => [{ kind: 'onecable', ...post, rope: ropeOf(post, t.gripL) }, { kind: 'rollball', ...BALL }],
    });
  },

  // Поясницей на босу, тросы идут от пола из-за головы, прямые руки тянутся между широко расставленными коленями: скручивание, потом корпус выше, руки расходятся за колени — и наклоны к одной и к другой пятке
  'n96': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, HANDLE, slant, log), slant }), B = backOf(b), pulley = V(1.12, 0.31, -0.74), top = [3, 8, 11, 12, 9], high = [7, 12, 14, 13, 9], TOP = 1.25;
    const L = overDome(b, B, {}, log), z = round(L.hip.z + 0.55), feet = Object.fromEntries(SIDES.map((s) => [s, { x: 0.31, z, yaw: 18, pole: V(sign(s) * 0.3, 1, 0) }])), reachOf = { r: 0.57, l: 0.57 }, from = (s) => V(sign(s) * pulley.x, pulley.y, pulley.z);
    let legs, err;
    const body = ({ up, bend }) => {
      const k = Math.min(1, up), more = Math.max(0, up - 1) / (TOP - 1);
      b.pitch = L.pitch; b.spine = { flexion: L.spine.map((v, i) => lerp(lerp(v, top[i], k), high[i], more)), side_bend: [3, 6, 7, 7, 4].map((v) => v * bend), rotation: [0, 1, 1, 1, 1].map((v) => v * bend) }; b.neck = { flexion: lerp(-1, 4, k), side_bend: 2 * bend };
      b.hipsAt(L.hip); legs = b.steps(feet);
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(6, 14, k), elevation: -4 - 3 * sign(s) * bend });
    };
    // куда тянется рука: между коленями; за колено; к пятке своей стороны (w = 1) или над своим коленом, когда корпус ушёл в другую сторону (w = −1)
    const outside = [V(0.5, 0.17, 0.62), V(0.47, 0.53, 0.62), V(0.44, 0.55, 0.56)], aimOf = (s, { bend, open }) => {
      const m = mid(b), knee = b.joint('shin_r'), g = sign(s), w = bend * g, mine = V(0, knee.y + 0.07, knee.z + 0.12).sub(m).normalize().multiplyScalar(0.62).add(m).add(V(g * 0.095, 0, 0));
      const [to, mid0, off] = outside, wide = mid0.clone().addScaledVector(to.clone().sub(off), w / 2).addScaledVector(to.clone().add(off).multiplyScalar(0.5).sub(mid0), w * w);
      return mine.lerp(V(g * wide.x, wide.y, wide.z), open).add(V(0, 0.08 * Math.sin(Math.PI * open), 0));
    };
    const pose = (x, iters = 40) => {
      const ends = {};
      body(x); err = {};
      for (const s of SIDES) {
        const sh = b.joint('upper_arm_' + s), way = aimOf(s, x).sub(sh).normalize();
        const r = b.reach(s, (h, [d]) => { const p = sh.clone().addScaledVector(way, d), c = from(s).sub(p).normalize(), f = p.clone().sub(h.elbow).normalize(); return [at(h.hold, p, 3000), (h.a.elbow - 9) * 2, elbowTo(h, V(sign(s) * 0.2, -1, 0), 120), h.dir.dot(c) * 57, h.dir.dot(f) * 30, along(h.dir, V(0, -1, 0.1).normalize(), 8)]; }, { extra: [[reachOf[s], 0.45, 0.66]], iters, wrist: -2, stiff: 2, lim: { hand: [-35, 35] } });
        reachOf[s] = r.extra[0]; ends[s] = sh.clone().addScaledVector(way, r.extra[0]); err[s] = r.error;
      }
      return { at: ends };
    };
    body({ up: 0.5, bend: 0 });
    for (const s of SIDES) b.aimAt(s, b.joint('upper_arm_' + s).add(V(0, 0.05, 0.5)), V(sign(s), -1, 0), 0);
    for (let i = 0; i < 4; i++) pose({ up: 0.5, bend: 0, open: 0 }, 150);
    // наклон в другую сторону — отражение: руки меняются местами
    const road = (from, to) => route(b, (u, i) => pose(Object.fromEntries(Object.keys(from).map((k) => [k, lerp(from[k], to[k], u)])), i), { n: 20, sweeps: 1 }), swap = (a) => ({ ...a, quat: flipQ(a.quat) });
    const curl = road({ up: 0, bend: 0, open: 0 }, { up: 1, bend: 0, open: 0 }), spread = road({ up: 1, bend: 0, open: 0 }, { up: TOP, bend: 0, open: 1 }), lean = road({ up: TOP, bend: 0, open: 1 }, { up: TOP, bend: 1, open: 1 });
    const go = (x) => { if (x.bend) { lean(Math.abs(x.bend)); if (x.bend < 0) b.arm = { r: swap(b.arm.l), l: swap(b.arm.r) }; } else if (x.open) spread(x.open); else curl(x.up); return pose(x); };
    const fore = Object.fromEntries(SIDES.map((s) => [s, b.patch('предплечье ' + s, new RegExp(`^(forearm|radius)(_ease\\d)?_${s}`))]));
    for (const [up, bend, open] of [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [1.12, 0, 0.5], [TOP, 0, 1], [TOP, 0.5, 1], [TOP, 1, 1], [TOP, -1, 1]]) { go({ up, bend, open }); const h = { r: b.hand('r'), l: b.hand('l') }, w = b.world(); log(`${up}/${bend}/${open}: до купола ${Object.entries(B).map(([n, p]) => `${n} ${(toDome(b, p, 0, w) * 1000).toFixed(0)}`).join(' ')}, кулаки ${h.r.hold.toArray().map(cm).join(' ')} | ${h.l.hold.toArray().map(cm).join(' ')}, плечи ${h.r.shoulder.toArray().map(cm).join(' ')} | ${h.l.shoulder.toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, ${legsText(legs)}, голеностоп ${b.joint('foot_r').toArray().map(cm).join(' ')}; ошибки ${err.r.toFixed(1)} ${err.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}; скоба до предплечья ${SIDES.map((s) => cm(bracket(b, s, fore[s], from(s)))).join(' и ')}`); }
    const rhythm = stages([{ id: 'top', dur: 0.5 }, { id: 'down', dur: 1.8, up: 0 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.4, up: 1 }, { id: 'open', dur: 0.8, up: TOP, open: 1 }, { id: 'bend', dur: 0.9, bend: 1 }, { id: 'hold', dur: 0.2 }, { id: 'bend', dur: 1.5, bend: -1 }, { id: 'hold', dur: 0.2 }, { id: 'back', dur: 0.8, bend: 0 }, { id: 'back', dur: 0.8, open: 0, up: 1 }], { up: 1, bend: 0, open: 0 });
    return cycle(b, log, {
      rhythm, pose: (_, t) => go(rhythm.at(t)), grips: 'rl', levels: { rectus_abdominis: 1, external_oblique: 0.9, internal_oblique: 0.9, transversus_abdominis: 0.5, front_deltoids: 0.35 },
      gear: (frames) => [{ kind: 'pulleys', pulley: pulley.toArray(), r: HANDLE, rope: round(Math.min(...frames.flatMap((f) => SIDES.map((s) => b.hand(s, f.world).hold.distanceTo(from(s)))))), picked: 2 }, { kind: 'bosuback', at: [0, 0], ...BOSU }],
    });
  },

  // Сидя в тренажёре: таз держат упор сзади и подушка между коленями, рама с валиками и рукоятями поворачивается вместе с грудью вокруг оси над головой — в одну сторону, потом в другую
  'n1259': (fig, log) => {
    const slant = 8, b = new Body(fig, { ...gripFor(fig, HANDLE, slant, log), slant }), share = [0.12, 0.19, 0.24, 0.25, 0.2], FULL = 42, feet = { x: 0.17, z: 0.43, yaw: 8 }, SEAT = 0.41;
    b.neck = { flexion: -1 };
    sit(b, { top: SEAT, z: 0, lean: 1, spine: 0, neck: -1, feet, seat: [-0.15, 0.17] }, log);
    const ride = withChest(b), sh = b.joint('upper_arm_r'), hip = b.hips(), skinOf = b.patch('туловище', /^(pelvis|spine|clavicle|scapula|neck|upper_arm|breast)/), legs = b.patch('ноги', /^thigh/), P = b.surface(skinOf), T = b.surface(legs);
    const far = (Q, y, dy, x, dx, dir) => { let m = -Infinity; for (let i = 0; i < Q.length; i += 3) if (Math.abs(Q[i + 1] - y) < dy && Math.abs(Q[i] - x) < dx) m = Math.max(m, dir * Q[i + 2]); return dir * m; };
    // где в покое проходит ось, вокруг которой поворачивается грудь
    const turnTo = (w) => { b.spine = { flexion: 0, rotation: share.map((k) => FULL * k * w) }; b.neck = { flexion: -1, rotation: -1.5 * w }; b.hipsAt(hip); };
    turnTo(1);
    const o1 = ride().p(V(0, sh.y, 0)), a = rad(FULL), c = Math.cos(a), n = Math.sin(a), AX = round((n * o1.x + (1 - c) * o1.z) / (2 - 2 * c));
    turnTo(0);
    const SOFT = 0.012, hx = 0.2, chest = [0.155, sh.y - 0.045, 0], back = [sh.y - 0.075, 0], hips = [hip.y + 0.075, 0], hand = [hx, sh.y - 0.1, sh.z + 0.4];
    chest[2] = far(P, chest[1], 0.08, -chest[0], 0.045, 1) - SOFT; back[1] = far(P, back[0], 0.11, 0, 0.14, -1) + SOFT; hips[1] = far(P, hips[0], 0.07, 0, 0.14, -1) + SOFT;
    let inner = Infinity;
    const zk = b.joint('shin_r').z - 0.1, yk = b.joint('shin_r').y + 0.0;
    for (let i = 0; i < T.length; i += 3) if (T[i] < 0 && Math.abs(T[i + 2] - zk) < 0.09 && Math.abs(T[i + 1] - yk) < 0.07) inner = Math.min(inner, -T[i]);
    const G = { kind: 'rotary', axis: AX, seat: SEAT, hips: hips.map((v) => round(v)), knees: [round(2 * (inner + 0.008)), round(yk), round(zk)], back: back.map((v) => round(v)), chest: chest.map((v) => round(v)), hand: hand.map((v) => round(v)), r: HANDLE, picked: 3 };
    log(`ось z ${cm(AX)} (центр груди при повороте ${o1.toArray().map(cm).join(' ')}), плечи ${sh.toArray().map(cm).join(' ')}, подушка груди z ${cm(chest[2])}, спины ${cm(back[1])}, таза ${cm(hips[1])}, между коленями ${cm(2 * inner)} см; макушка ${cm(b.joint('head').y + 0.28)}`);
    const err = {}, pose = (w, iters = 40) => {
      turnTo(w);
      const q = new THREE.Quaternion().setFromAxisAngle(Y, a * w), at0 = {};
      for (const s of SIDES) {
        Object.assign(b.arm[s], { protraction: 4, elevation: -3 });
        const p = V(sign(s) * hand[0], hand[1], hand[2] - AX).applyQuaternion(q).add(V(0, 0, AX)), out = V(sign(s) * 0.45, -1, 0).applyQuaternion(q), down = V(0, -1, 0);
        err[s] = b.reach(s, (h) => [at(h.hold, p, 4000), along(h.dir, down, 57 * 5), elbowTo(h, out, 120)], { iters, wrist: -4, stiff: 3, lim: { hand: [-35, 35] } }).error;
        at0[s] = p;
      }
      return { at: at0, tracks: { lever: round(a * w, 1e5) } };
    };
    for (const s of SIDES) b.aimAt(s, V(sign(s) * hand[0], hand[1], hand[2] - 0.07), V(sign(s) * 0.45, -1, 0), 0);
    for (let i = 0; i < 4; i++) pose(0, 150);
    for (const w of [0, 0.5, 1, 0, -0.5, -1, 0]) {
      for (let i = 0; i < 3; i++) pose(w, 80);
      const Q = b.surface(skinOf), q = new THREE.Quaternion().setFromAxisAngle(Y, -a * w), v = V(0, 0, 0), deep = { грудь: Infinity, спина: Infinity };
      for (let i = 0; i < Q.length; i += 3) { v.set(Q[i], Q[i + 1], Q[i + 2] - AX).applyQuaternion(q); v.z += AX; if (Math.abs(v.y - back[0]) < 0.11 && Math.abs(v.x) < 0.14) deep.спина = Math.min(deep.спина, v.z - back[1]); if (Math.abs(v.y - chest[1]) < 0.085) deep.грудь = Math.min(deep.грудь, Math.hypot(Math.abs(v.x) - chest[0], v.z - chest[2] - 0.045) - 0.045); }
      log(`${w}: до подушек — спина ${cm(deep.спина)}, грудь ${cm(deep.грудь)} см; ошибки ${err.r.toFixed(1)} ${err.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}`);
    }
    const rhythm = stages([{ id: 'top', side: 'r', dur: 0.5 }, { id: 'down', side: 'r', dur: 1.7, w: 0 }, { id: 'up', side: 'l', dur: 1.5, w: 1 }, { id: 'top', side: 'l', dur: 0.5 }, { id: 'down', side: 'l', dur: 1.7, w: 0 }, { id: 'up', side: 'r', dur: 1.5, w: -1 }], { w: -1 });
    return cycle(b, log, { rhythm, pose: (w) => pose(w), levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.45, lower_back: 0.35 }, gear: () => [G] });
  },

  // Медбол между ладонями: с прямых рук над головой он по дуге идёт вперёд и вниз, между коленями; таз уходит назад, спина прямая
  'n1011': (fig, log) => {
    const R = 0.12, LOAD = 0.07, feet = { x: 0.27, z: 0, yaw: 24 }, f = rad(12), hand = openHand(fig, { spread: 5, curl: [[14, 13, 13, 16], 20, 16] }, log), b = dress(new Body(fig), hand), arch = b.arch(feet);
    const ball = (u) => { const a = rad(lerp(177, -4, u)); return mid(b).add(V(0, -Math.cos(a), Math.sin(a)).multiplyScalar(lerp(0.603, 0.598, u))); };
    let legs, e, near;
    // кисти держат мяч с боков, пальцы продолжают предплечье
    const arms = (c, u, iters) => {
      const a = rad(lerp(177, -4, u)), pole = V(-0.5, -0.7 * Math.sin(a), -0.7 * Math.cos(a));
      let r, p;
      for (let i = 0; i < 4; i++) {
        const v = b.joint('hand_r').sub(b.joint('forearm_r')), dir = V(0, v.y, v.z).normalize(), n = V(-Math.cos(f), 0, 0).addScaledVector(dir, -Math.sin(f)), long = dir.clone().multiplyScalar(Math.cos(f)).addScaledVector(V(1, 0, 0), -Math.sin(f));
        p = c.clone().addScaledVector(n, R + hand.lift - 0.004).addScaledVector(long, -0.068);
        r = planted(b, 'r', { p, q: hand.turn(n, dir), pole, wrist: -10, k: 100, turnTo: 24, lim: { hand: [-60, 35] } }, { iters });
        e = { d: deg(Math.atan2(dir.z, -dir.y)), off: b.joint('hand_r').distanceTo(p) * 1000, tilt: r.tilt };
      }
      b.mirror('r', ['arm']);
    };
    const pose = (u, iters = 40) => {
      const k = smooth(u);
      b.pitch = lerp(-3, 49, u); b.spine = { flexion: lerp(-1.4, 1, u) }; b.neck = { flexion: lerp(1, -5, k) };
      for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(2, 10, u), elevation: lerp(18, 0, smooth(u * 1.6)) });
      legs = weigh(b, { hip: lerp(0.848, 0.73, u), over: [0, arch - 0.01], feet, load: () => [[LOAD, ball(u)]] }, 5);
      const c = ball(u);
      arms(c, u, iters);
      return { tracks: { ball: [...c.toArray().map((v) => round(v)), ...new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), rad(90 - e.d)).toArray().map((v) => round(v, 1e5))] } };
    };
    b.setArm('r', { flexion: 60, abduction: 10, rotation: 0, elbow: 20, supination: -90 }); b.mirror('r', ['arm']); b.hipsAt(V(0, 0.8, 0));
    const body = b.patch('ноги и голова', /^(thigh|shin|foot|toes|spine|pelvis|head|neck)/);
    near = (c) => { const P = b.surface(body); let m = Infinity; for (let i = 0; i < P.length; i += 3) m = Math.min(m, Math.hypot(P[i] - c.x, P[i + 1] - c.y, P[i + 2] - c.z)); return m - R; };
    for (const u of [0.5, 0.25, 0]) for (let i = 0; i < 3; i++) pose(u, 120);
    for (let i = 0; i <= 8; i++) { pose(i / 8); const c = ball(i / 8), k = b.joint('shin_r'), m = b.com([[LOAD, c]]); log(`u ${i / 8}: мяч ${cm(c.y)} ${cm(c.z)}, до тела ${cm(near(c))}, колено ${k.toArray().map(cm).join(' ')}, таз ${cm(b.hips().y)} ${cm(b.hips().z)}, ${legsText(legs)}, центр тяжести ${cm(m.z)} (свод ${cm(arch)}); кисть мимо ${e.off.toFixed(1)} мм, доворот ${e.tilt.toFixed(0)}° | ${b.text()}`); }
    const rhythm = fromTop(0.4, 2, 0.35, 0.95);
    return loop(b, log, { rhythm, pose: (t) => pose(rhythm.u(t, 'r')), levels: { rectus_abdominis: 1, external_oblique: 0.8, internal_oblique: 0.8, front_deltoids: 0.5, latissimus_dorsi: 0.3, lower_back: 0.25 }, gear: () => [{ kind: 'slamball', r: R, kg: 6 }] });
  },

  // Другой конец грифа — в шарнире на полу: прямые руки ведут его по большой дуге от бедра к бедру через верх, таз и пятка дальней ноги поворачиваются следом
  'n406': (fig, log) => {
    const slant = 18, b = new Body(fig, { ...gripFor(fig, 0.025, slant, log), slant }), HOLD = 2.09, P0 = V(0, 0.06, 1.8), LOAD = 0.14, WIDE = 0.3, SWEEP = 126, REACH = (w) => lerp(0.53, 0.502, smooth(Math.abs(w) / 0.85));
    const on = (x, y) => V(x, y, P0.z - Math.sqrt(HOLD ** 2 - (y - P0.y) ** 2 - x * x)), foot = pivot(fig, [WIDE + 0.03, 0.12]), ride = withChest(b);
    // куда смотрят руки: 0 — вверх и вперёд, ±SWEEP — вбок и вниз, к бедру; расстояние от плеч везде одно, поэтому руки остаются прямыми
    const tip = (w) => {
      const a = rad(SWEEP * w), m = mid(b), p = (r) => on(m.x * (1 - Math.abs(Math.sin(a)) * 0.5) - r * Math.sin(a), m.y + r * Math.cos(a) * (Math.cos(a) > 0 ? 0.9 : 1));
      let lo = 0.02, hi = 0.75;
      for (let i = 0; i < 40; i++) { const r = (lo + hi) / 2; if (p(r).distanceTo(m) > REACH(w)) hi = r; else lo = r; }
      return p(lo);
    };
    let legs, e, p = on(0, 1.6);
    // w: 1 — у правого бедра, −1 — у левого
    const pose = (u, iters = 40) => {
      const w = 2 * u - 1, k = lerp(w, Math.sin((w * Math.PI) / 2), 0.3), side = Math.abs(k); // грудь смотрит туда же, куда вытянуты руки
      b.yaw = -46 * k; b.pitch = lerp(8, 9, k * k); b.spine = { flexion: lerp(0, 1.6, k * k), rotation: [3, 6, 9, 10, 9].map((v) => -v * k) }; b.neck = { flexion: lerp(-1, 1, k * k), rotation: 2 * k };
      for (const s of SIDES) { const far = Math.max(0, sign(s) * k), near = Math.max(0, -sign(s) * k); Object.assign(b.arm[s], { protraction: 10 + 12 * far - 10 * near, elevation: 6 * (1 - side) }); }
      const turned = (s) => { const far = Math.max(0, sign(s) * k); return foot(lerp(18, -24, far ** 1.2), 26 * far ** 1.5); };
      p = on(-0.35 * k, 1.5 - 0.4 * k * k);
      for (let i = 0; i < 4; i++) { legs = weigh(b, { hip: lerp(0.83, 0.78, smooth(side * 1.2)), over: [-0.06 * k, 0.05], feet: { r: turned('r'), l: turned('l') }, load: () => [[LOAD, p]] }, 2); p = tip(w); }
      const n = P0.clone().sub(p).normalize(), c = ride(), by = (s) => { const near = smooth(Math.max(0, -sign(s) * w)); return c.d(V(sign(s) * lerp(0.7, 0.8, near), lerp(-1, -0.85, near), lerp(-0.25, -0.15, near))); }; // у бедра локоть ближней руки отходит от живота
      e = stacked(b, { mid: p, axis: n, top: 'l', gap: 0.046 }, { pole: { r: by('r'), l: by('l') }, turn: { r: lerp(-72, w > 0 ? -40 : -130, Math.abs(w)), l: lerp(-72, w < 0 ? -40 : -130, Math.abs(w)) }, roll: 0.4, firm: 3.5, hard: 15000, side: [-28, 32] }, iters);
      return { at: e.at, tracks: { mine: p.toArray().map((v) => round(v)) } };
    };
    b.hipsAt(V(0, 0.83, 0)); b.setArms({ flexion: 80, abduction: 0, rotation: 0, elbow: 25, supination: -90 });
    for (let i = 0; i < 4; i++) pose(0.5, 150);
    const start = route(b, pose, { n: 40 });
    for (let i = 0; i <= 8; i++) { start(i / 8); pose(i / 8); const c = b.com([[LOAD, p]]), h = { r: b.hand('r'), l: b.hand('l') }; log(`w ${i / 4 - 1}: конец грифа ${p.toArray().map(cm).join(' ')}, плечи ${h.r.shoulder.toArray().map(cm).join(' ')} | ${h.l.shoulder.toArray().map(cm).join(' ')}, локти ${h.r.elbow.toArray().map(cm).join(' ')} | ${h.l.elbow.toArray().map(cm).join(' ')}; ${legsText(legs)}, центр тяжести ${cm(c.x)} ${cm(c.z)}; ошибки ${e.error.r.toFixed(1)} и ${e.error.l.toFixed(1)} | ${b.text('r')} | ${b.text('l')}`); }
    const first = (x) => 2 * s5(x / 2), second = (x) => 2 * s5(0.5 + x / 2) - 1;
    const rhythm = stages([{ id: 'touch', side: 'r', dur: 0.3 }, { id: 'up', side: 'r', dur: 1.2, u: 0.5, ease: first }, { id: 'down', side: 'l', dur: 1.2, u: 0, ease: second }, { id: 'touch', side: 'l', dur: 0.3 }, { id: 'up', side: 'l', dur: 1.2, u: 0.5, ease: first }, { id: 'down', side: 'r', dur: 1.2, u: 1, ease: second }], { u: 1 });
    return cycle(b, log, {
      rhythm, pose: (u) => { start(u); return pose(u); },
      levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8, front_deltoids: 0.55, gluteal: 0.25, lower_back: 0.3 },
      gear: () => [{ kind: 'landmine', x: P0.x, y: P0.y, z: P0.z, hold: HOLD, plates: [10] }],
    });
  },

  // Сидя на краю скамьи, штанга на верху спины: поворачивается только корпус, медленно и невысоко по размаху; таз, ноги и голова стоят
  'n626': (fig, log) => {
    const top = 0.44, Q = yoke(fig, log, { plates: [5], half: 0.37 }), { b } = Q, share = [0.1, 0.18, 0.24, 0.26, 0.22], FULL = 34;
    sit(b, { top, lean: 3, spine: -0.5, neck: 1, feet: { x: 0.2, z: 0.42, yaw: 14 }, seat: [-0.3, 0.12] }, log);
    const hips = b.hips(), pose = (w) => { b.spine = { flexion: -0.5, rotation: share.map((k) => FULL * k * w) }; b.neck = { flexion: 1, rotation: (-FULL * w * 0.92) / 3 }; b.hipsAt(hips); return Q.out(); };
    const rhythm = stages([{ id: 'top', side: 'r', dur: 0.4 }, { id: 'down', side: 'r', dur: 1.7, w: 0 }, { id: 'up', side: 'l', dur: 1.6, w: 1 }, { id: 'top', side: 'l', dur: 0.4 }, { id: 'down', side: 'l', dur: 1.7, w: 0 }, { id: 'up', side: 'r', dur: 1.6, w: -1 }], { w: -1 });
    return cycle(b, log, { rhythm, pose: (w) => pose(w), levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.45, lower_back: 0.35 }, gear: () => [Q.gear, { kind: 'bench', top, width: 0.28, length: 1.15, thick: 0.08, from: -1, alone: true }] });
  },

  // Левая нога впереди, мяч в правой: замах над головой с подъёмом на носки, бросок в пол перед собой, отскок, ловля двумя руками — и снова к плечу и вверх
  'n505': (fig, log) => {
    const T = 3.4, r = 0.1, GO = 0.27, SPEED = 8, TAKE = 0.4, SPOT = V(-0.04, r, 0.57), CATCH = V(-0.03, 0.43, 0.56), hand = onSphere(fig, r, {}, log), k3 = (list) => calm(list, T);
    const hy = k3([[0, 0.885], [0.12, 0.865], [GO, 0.79], [0.45, 0.68], [0.78, 0.605], [0.95, 0.605], [1.75, 0.825], [2.4, 0.825], [3.1, 0.88]]), hz = k3([[0, 0.05], [GO, 0], [0.5, -0.1], [0.85, -0.17], [1.75, -0.03], [2.5, -0.03], [3.1, 0.045]]);
    const pitch = k3([[0, -7], [0.1, 0], [GO, 24], [0.45, 44], [0.8, 56], [0.95, 56], [1.75, 5], [2.4, 0], [3.1, -6]]), curl = k3([[0, -3], [0.1, -1], [GO, 3], [0.45, 4], [0.95, 3], [1.75, 0], [3.1, -3]]), twist = k3([[0, -16], [GO, 6], [0.5, 10], [0.9, 0], [1.75, 0], [2.4, -10], [3.1, -16]]);
    const rise = k3([[0, 14], [0.12, 13], [GO, 6], [0.5, 2], [1.75, 0], [2.4, 4], [3, 13]]), fwd = k3([[0, 0], [GO, 12], [0.5, 14], [0.95, 12], [1.75, 4], [2.4, -6], [3, -4]]);
    const eye = k3([[0, [0, 0.9, 2.4]], [0.2, [0, 0.3, 0.9]], [0.9, [0, 0.35, 0.7]], [1.8, [0, 1.2, 2.6]], [2.8, [0, 1.3, 3]]]);
    // мяч относительно правого плеча, пока он в руке; у пола — просто места
    const own = [[1.55, [0.13, -0.24, 0.34]], [2, [0.05, -0.06, 0.29]], [2.4, [-0.1, 0.22, 0.12]], [2.8, [-0.08, 0.46, -0.08]], [3.15, [0, 0.55, -0.16]], [T, [0.02, 0.56, -0.14]], [T + 0.08, [0.03, 0.572, 0.04]], [T + 0.15, [0.04, 0.475, 0.32]], [T + 0.21, [0.06, 0.215, 0.535]]], last = [0.08, -0.17, 0.545];
    // куда смотрят ладонь и пальцы: в броске ладонь за мячом и над ним, ловят его с боков, к плечу правая кисть уходит под мяч
    const keys = [[0, [0.05, 0.55, 0.83], [0, 0.83, -0.55]], [0.08, [0.03, 0.25, 0.97], [0, 0.97, -0.25]], [0.15, [0, -0.2, 0.98], [0, 0.98, 0.2]], [0.21, [0, -0.65, 0.76], [0, 0.76, 0.65]], [GO, [0, -0.95, 0.3], [0, 0.3, 0.95]], [0.45, [0.5, -0.85, 0], [0.1, -0.35, 0.92]], [0.76, [0.95, 0.2, 0.12], [0, -0.5, 0.86]], [1.1, [0.92, 0.35, 0.1], [0, -0.1, 0.99]], [1.55, [0.9, 0.4, 0.1], [0, 0.3, 0.95]], [1.95, [0.93, 0.35, 0.1], [-0.05, 0.45, 0.89]], [2.2, [0.81, 0.24, 0.54], [-0.5, 0.73, 0.45]], [2.4, [0.55, 0.77, 0.3], [-0.48, 0.6, -0.65]], [2.8, [0, 0.94, 0.33], [-0.08, 0.33, -0.94]], [3.15, [0.03, 0.72, 0.69], [-0.1, 0.69, -0.72]]];
    const palmR = k3(keys.map(([t, n]) => [t, n])), fingR = k3(keys.map(([t, , f]) => [t, f])), sideL = [[0.9, 0.3, 0.1], [0, 0.1, 0.99]];
    const m = (t) => ((t % T) + T) % T, onL = (t) => Math.min(ease(t, 0.42, 0.73), 1 - ease(t, 1.95, 2.4));
    const step = (x, z, h) => [{ on: 0.3, off: 2.3, x, z, h, land: 0, lift: 0 }, { on: 2.3, off: T + 0.3, x, z, h, land: 0, lift: 0, keep: 22, flat: 0.75, rise: 0.27 }];
    let hands, take;
    return player(fig, log, {
      total: T, r, fit: [0.4], body: { grip: hand.grip, offset: hand.offset },
      hips: (t) => V(0.01, hy(m(t)), hz(m(t))),
      posture(t, b) {
        const u = m(t);
        b.yaw = twist(u) * 0.5; b.pitch = pitch(u); b.spine = { flexion: curl(u), rotation: twist(u) * 0.12 };
        b.arm.r.protraction = fwd(u); b.arm.r.elevation = rise(u); b.arm.l.protraction = 6; b.arm.l.elevation = 0;
        look(b, V(...eye(u)), { down: 36 });
      },
      feet: { r: step(-0.13, -0.19, -16), l: step(0.12, 0.25, 6) },
      arms(t, b) {
        const u = m(t), now = u < GO ? u + T : u, c = hands.find((p) => now >= p.from - 1e-9 && now <= p.to + 1e-9).at(now), up = bump(u, 1.8, 2.5, 3.4, 3.6) + 1 - ease(u, 0, 0.2);
        const [al, n] = facingHand('r', V(...palmR(u)), V(...fingR(u)));
        b.arm.r.protraction = fwd(u); b.arm.r.elevation = rise(u);
        reachHold(b, 'r', c, al, n, V(-0.55, -0.6, 0.1).lerp(V(-0.7, -0.35, 0.45), Math.min(1, up)), { wrist: -8, soft: 0.7 });
        // левая: в замахе вытянута вперёд для равновесия, в броске уходит вниз, потом вместе с правой ловит мяч
        const go = bump(u, 2.05, 2.8, 3.4, 3.6) + 1 - ease(u, 0, 0.3), k = onL(u), F = free(b, 'l', { flexion: lerp(12, 74, Math.min(1, go)), abduction: lerp(16, 14, Math.min(1, go)), rotation: -10, elbow: lerp(52, 34, Math.min(1, go)), supination: -96, hand: 0, deviation: 0, protraction: 6, elevation: 0 });
        if (k <= 0) { b.arm.l = F; if (b.memory) delete b.memory.l; return; }
        b.arm.l = { ...F };
        const [a2, n2] = facingHand('l', V(...sideL[0]), V(...sideL[1]).lerp(V(0, -0.5, 0.86), bump(u, 0.4, 0.76, 0.9, 1.3)));
        reachHold(b, 'l', u < 0.76 ? CATCH : u > 1.95 ? take(1.95).lerp(c, 0.5) : c, a2, n2, V(0.55, -0.6, 0.1), { wrist: -8, soft: 0.7 });
        mixArm(b, 'l', F, armOf(b, 'l'), k);
      },
      ball(api) {
        const at = (t, o) => { api.place(m(t)); return api.b.joint('upper_arm_r').add(V(...o)); }, p0 = at(GO, last), hit = GO + p0.distanceTo(SPOT) / SPEED, tc = hit + TAKE;
        const a = flight(GO, p0, hit, SPOT), c = flight(hit, SPOT, tc, CATCH);
        const hold = carry(tc, CATCH, c.v1.clone().multiplyScalar(0.8), T + GO, p0, a.v0, [[tc + 0.16, V(-0.04, 0.4, 0.54)], ...own.map(([t, o]) => [t, at(t, o)])]);
        // после броска кисть провожает мяч и обходит его справа
        const go = carry(GO, p0, a.v0.clone().multiplyScalar(0.75), tc, CATCH, c.v1.clone().multiplyScalar(0.5), [[0.42, at(0.42, [0.04, -0.52, 0.25])], [0.58, V(-0.14, 0.47, 0.5)]]);
        hands = [go, { ...hold }]; take = hold.at;
        log(`бросок с высоты ${cm(p0.y)}, ${a.v0.length().toFixed(1)} м/с, удар ${hit.toFixed(2)} с, отскок ${c.v0.y.toFixed(1)} м/с до ${cm(c.top)}, ловля ${tc.toFixed(2)} с`);
        return ballWay([a, c, hold], T, { turn: (t) => (t > GO && t < tc ? V(5, 0, 0) : V(0, 0, 0)) });
      },
      phases: [{ id: 'throw', dur: 0.4 }, { id: 'catch', dur: 0.6 }, { id: 'lift', dur: 1.2 }, { id: 'wind', dur: 1.2 }],
      levels: { 'latissimus_dorsi@r': 1, rectus_abdominis: 1, external_oblique: 0.8, internal_oblique: 0.8, 'front_deltoids@r': 0.5, 'triceps@r': 0.55, lower_back: 0.25 },
      gear: () => [{ kind: 'slamball', r, kg: 4 }],
    });
  },
};

/** Канат на плечах, стойка сзади: руки едут вместе с грудью, корпус скручивается вперёд. set(u) ставит таз и ноги. */
function behind(b, log, { post, bow, hips, set, gear = [], neck = [2, 5], levels = {}, rhythm = fromTop(0.5, 2.1, 0.35, 1.5) }) {
  const W = wheelAt(post), { r } = post, skin = b.patch('плечи и спина', /^(spine|clavicle|scapula|neck|upper_arm)/, (p) => p[1] > 1.2), ends = [];
  let R;
  const pose = (u) => {
    b.spine = { flexion: bowed(bow, u) }; b.neck = { flexion: lerp(...neck, u) };
    if (set) set(u); else b.hipsAt(hips);
    const h = { r: b.hand('r'), l: b.hand('l') }, outs = Object.fromEntries(SIDES.map((s) => [s, h[s].hold.clone().addScaledVector(h[s].dir, -0.05)]));
    R = yoked(b.fig.surface(b.world(), skin), outs, W, r);
    ends.push(R.knot.clone().addScaledVector(W.clone().sub(R.knot).normalize(), HOOK));
    return { at: { r: h.r.hold, l: h.l.hold }, tracks: { ...threads('strandR', R.strand.r), ...threads('strandL', R.strand.l) } };
  };
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 8, elevation: 4 });
  pose(0);
  const e = holdAtChest(b, { spot: V(-0.118, 1.36, 0.212), dir: V(0, -0.42, 0.9), palm: V(1, 0, 0), pole: V(-0.35, -1, 0) }, 200, log);
  log(`кулак на плече: ошибка ${e.error.toFixed(1)}, ${b.text()}`);
  const head = b.patch('голова', ...HEAD);
  for (const u of [0, 0.5, 1]) { pose(u); const c = b.com(), h = b.hand('r'); log(`${u}: кулак ${h.hold.toArray().map(cm).join(' ')}, локоть ${h.elbow.toArray().map(cm).join(' ')}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, карабин ${R.knot.toArray().map(cm).join(' ')}, точек на пряди ${R.strand.r.length}, длина ${cm(lengthOf(R.strand.r))}, до головы ${cm(clearance(b, head, R.strand.r.at(-2), R.knot))}, трос до головы ${cm(clearance(b, head, R.knot, W))}, центр тяжести z ${cm(c.z)}`); }
  ends.length = 0;
  return cycle(b, log, {
    rhythm, pose, grips: 'rl', levels: { rectus_abdominis: 1, external_oblique: 0.6, internal_oblique: 0.6, transversus_abdominis: 0.5, ...levels },
    gear: () => [sideRope(post, ends, { bent: true }), ...gear],
  });
}
