// Йога на коврике: позы из упора на ладонях и коленях, лёжа и сидя на пятках.
import { V, deg, lerp, rad, tempo } from './lib/kit.mjs';
import { Body, along, at, elbowTo } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { minimize } from './lib/solve.mjs';
import { curve } from './lib/row.mjs';
import { armTwist, F, HOLD, MAT, THIGH, Y, Z, allFours, arc, armSpan, between, breath, cm, dress, elbowBack, flatLeg, footTurn, gapOf, heelGap, kneel, legSpan, onLap, openHand, palmDown, props, root, shape, shinDown, spot3, touches } from './lib/yoga-floor.mjs';

export const moves = {
  // Ладони под плечами, колени под тазом; двигается только позвоночник и таз
  'cat-cow': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), base = 0.485;
    dress(b, H);
    const palm = palmDown(H, { x: 0.195, z: base / 2, yaw: 6 }), spot = shinDown(fig, { x: 0.1, z: -base / 2 });
    const CAT = { spine: [12, 14, 15, 15, 14], neck: [12, 14, 14], protraction: 18, elevation: 0 }, COW = { spine: [-6, -8, -10, -10, -8], neck: [-8, -10, -12], protraction: -10, elevation: -6 };
    const pose = (u, times) => { shape(b, between(COW, CAT, u)); return allFours(b, { palm, spot, bend: 3, times }); };
    b.pitch = 90; b.hipsAt(V(0, 0.47, -base / 2));
    b.aimAt('r', palm.p, elbowBack(90), -80);
    for (const u of [0.5, 0.25, 0, 0.5, 1]) { const r = pose(u); log(`u ${u}: наклон таза ${b.pitch.toFixed(0)}°, плечи ${spot3(b.joint('upper_arm_r'))}, таз ${spot3(b.hips())}, ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, колено мимо на ${r.legs.off.toFixed(1)} мм, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.6 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 2.2 }]),
      pose: (u) => { pose(u, 2); }, levels: { abs: 1, lower_back: 1, obliques: 0.45 }, gear: () => [{ kind: 'mat', ...MAT, z: -0.12 }],
    });
  },

  // Из упора на ладонях и коленях таз идёт вверх и назад; ладони и подушечки стоп стоят на месте
  'downward-dog': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 7 }, log), palm = palmDown(H, { x: 0.19, z: 0.5 }), foot = { x: 0.1, y: F, yaw: 2 };
    dress(b, H);
    // arm и trunk — наклон руки и корпуса к полу, heel — на сколько поднята пятка, bend — сгиб локтя
    const DOG = { arm: 46, trunk: 47.5, heel: 9, bend: -3, spine: [0, -1, -2, -3, -3], neck: [2, 3, 3], protraction: 4, elevation: 8 }, KNEE = 6;
    const FOURS = { arm: 85, trunk: -8, heel: 66, bend: 3, spine: [0, 0, 0, 0, 0], neck: [-3, -4, -4], protraction: 4, elevation: -2 };
    const twist = armTwist(b);
    const slope = () => { const w = b.world(), d = b.hips(w).sub(b.joint('upper_arm_r', w)); return deg(Math.atan2(d.y, -d.z)); };
    /** Корпус и руки: ладони на месте, рука и корпус — под заданными углами. */
    const body = (c, times = 3, iters) => {
      let r;
      shape(b, c);
      for (let i = 0; i < times; i++) {
        b.pitch += c.trunk - slope();
        const S = b.joint('upper_arm_r'), far = armSpan(fig, c.bend), yz = Math.sqrt(far ** 2 - (S.x - palm.p.x) ** 2);
        b.shift.y += palm.p.y + yz * Math.sin(rad(c.arm)) - S.y; b.shift.z += palm.p.z - yz * Math.cos(rad(c.arm)) - S.z;
        r = props(b, palm, elbowBack(c.arm, 0), { iters, rest: c.k === undefined ? undefined : twist.keep(c.k) });
      }
      return r;
    };
    /** Ноги: подушечки стоп на месте. straight — колено держит свой угол, а пятка подстраивается (пока поза стоит и человек дышит). */
    const legs = (heel, straight = false) => {
      const at = (h) => b.step('r', { ...foot, y: F + 0.005 * Math.max(0, h - DOG.heel) / 57, heel: h }); // подвёрнутые пальцы толще, чем стопа на подушечке
      const leg = at(straight ? root((h) => at(h).knee - KNEE, heel, heel + 0.2, 1e-4, 12) : heel);
      b.mirror('r', ['leg']);
      return leg;
    };
    const walk = (from, to) => { for (let i = 0; i <= 5; i++) body(between(FOURS, DOG, lerp(from, to, i / 5))); body(between(FOURS, DOG, to), 4); };
    b.pitch = 90; b.hipsAt(V(0, 0.5, 0)); foot.z = -0.5;
    b.aimAt('r', palm.p, elbowBack(80), -80);
    walk(0, 1);
    // собака: где встают стопы, чтобы колени были почти прямыми
    { const h = b.hips(), at = (z) => { foot.z = z; return legs(DOG.heel).knee - KNEE; }, z = h.z - Math.sqrt(0.812 ** 2 - (h.y - 0.09) ** 2); foot.z = root(at, z, z + 0.002, 1e-4); at(foot.z); }
    walk(1, 0);
    // упор на коленях: колено легло на коврик, пальцы ног подвёрнуты, таз над коленями, плечи чуть сзади ладоней
    {
      const s = minimize([FOURS.arm, FOURS.trunk], ([arm, trunk]) => { body({ ...FOURS, arm, trunk }, 3); legs(FOURS.heel); const w = b.world(), k = b.joint('shin_r', w); return [(k.y - F - 0.038) * 1000, (b.hips(w).z - k.z - 0.02) * 1000]; }, [[60, 95], [-25, 20]], { iters: 12, h: 0.05 });
      Object.assign(FOURS, { arm: s.x[0], trunk: s.x[1] });
      log(`упор на коленях: рука ${s.x[0].toFixed(1)}°, корпус ${s.x[1].toFixed(1)}°, ошибка ${Math.sqrt(s.cost).toFixed(2)}`);
    }
    for (const k of [0, 0.2, 0.4, 0.6, 0.8, 0.9, 1]) { const c = between(FOURS, DOG, k), r = body(c), l = legs(c.heel, k === 1); twist.note(k); log(`k ${k}: колено ${l.knee.toFixed(0)}° ${spot3(b.joint('shin_r'))}, голеностоп ${spot3(b.joint('foot_r'))}, таз ${spot3(b.hips())}, плечи ${spot3(b.joint('upper_arm_r'))}, ошибка ${r.error.toFixed(1)}, кисть довёрнута ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `k ${k}`); }
    return cycle(b, log, {
      rhythm: tempo(HOLD), levels: { hamstring: 1, calves: 0.8, front_deltoids: 0.5, upper_back: 0.5 }, gear: () => [{ kind: 'mat', ...MAT, z: 0.05 }],
      pose: (u, t) => { const c = { ...between(FOURS, DOG, u), k: u }, k = breath(t); c.spine = c.spine.map((v, i) => v + [0, 0.2, 0.4, 0.4, 0.3][i] * k); body(c, 2, 30); legs(c.heel, u === 1); },
    });
  },

  // Таз всё время на пятках; корпус наклоняется, пока лоб не ляжет на коврик, руки тянутся вперёд
  'child-pose': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), spot = shinDown(fig, { x: 0.16, z: 0, inward: 0.085 });
    dress(b, H);
    const FOLD = { pitch: 60, spine: [10, 13, 14, 12, 9], neck: [-3, -3, -3], protraction: 6, elevation: 8 }, SIT = { pitch: 4, spine: [1, 1, 1, 0, 0], neck: [0, 0, 0], protraction: 0, elevation: 0 };
    let hip;
    const body = (c) => { shape(b, c); b.pitch = c.pitch; b.hipsAt(hip); const l = kneel(b, 'r', spot); b.mirror('r', ['leg']); return l; };
    /** Таз на такой высоте, чтобы колено было согнуто на knee °. */
    const seat = (knee) => { const far = legSpan(fig, knee), [y, z] = minimize([0.2, -0.36], ([y, z]) => { const p = V(-0.087, y, z); return [(p.distanceTo(spot.K) - THIGH) * 1000, (p.distanceTo(spot.A) - far) * 1000]; }, [], { h: 1e-4 }).x; hip = V(0, y, z); };
    // сесть на пятки: ягодицы чуть вдавлены
    { const k = root((v) => { seat(v); body(SIT); return heelGap(b) + 0.012; }, 150, 152, 1e-4, 12); log(`на пятках: колено согнуто на ${k.toFixed(1)}°, таз ${spot3(b.hips())}`); }
    const lap = onLap(b, H, 0.52, { out: -0.12 });
    log(`сидя: плечи ${spot3(b.joint('upper_arm_r'))}, кисть ${spot3(lap.p)}`); touches(b, log, 'сидя');
    // наклон: лоб ложится на коврик, шея продолжает спину
    FOLD.pitch = root((p) => { FOLD.pitch = p; body(FOLD); return gapOf(b, 'голова') + 0.004; }, 60, 62, 1e-5);
    const floor = palmDown(H, { x: 0.19, z: 0, yaw: 0 }), poles = [V(-0.45, 0, -1), V(-0.87, -0.45, -0.13)];
    b.aimAt('r', V(-0.19, floor.p.y, b.joint('upper_arm_r').z + 0.48), poles[1], -80);
    for (let i = 0; i < 5; i++) { const S = b.joint('upper_arm_r'); floor.p.z = S.z + Math.sqrt(armSpan(fig, 14) ** 2 - (S.y - floor.p.y) ** 2 - (S.x - floor.p.x) ** 2); props(b, floor, poles[1]); }
    log(`наклон: корпус ${FOLD.pitch.toFixed(1)}°, плечи ${spot3(b.joint('upper_arm_r'))}, ${b.text()}`); touches(b, log, 'наклон');
    const path = (u) => curve(lap.p, V(-0.24, 0.3, lerp(lap.p.z, floor.p.z, 0.55)), floor.p, u);
    const swell = (c, k) => ({ ...c, spine: c.spine.map((v, i) => v + [0, 0.2, 0.4, 0.4, 0.3][i] * k) });
    // на вдохе спина чуть округляется, а голова остаётся лежать: настолько же приподнимается корпус
    const ease = root((p) => { body({ ...swell(FOLD, 1), pitch: FOLD.pitch - p }); return gapOf(b, 'голова') + 0.004; }, 0, 1, 1e-5);
    const pose = (u, k = 0, iters) => {
      const c = swell(between(SIT, FOLD, u), k);
      c.pitch -= ease * k;
      body(c);
      return props(b, { p: path(u), q: lap.q.clone().slerp(floor.q, u) }, arc(poles[0], poles[1], u), { iters });
    };
    for (const u of [1, 0.8, 0.6, 0.4, 0.2, 0]) { const r = pose(u); log(`u ${u}: ошибка ${r.error.toFixed(1)}, кисть ${spot3(b.joint('hand_r'))}, довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    for (const u of [0.25, 0.5, 0.75, 1]) pose(u);
    return cycle(b, log, {
      rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { lower_back: 0.7, gluteal: 0.6, upper_back: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, z: 0.11 }],
    });
  },

  // Таз и ноги лежат, ладони стоят у груди; грудь поднимается дугой, как продолжение поясницы
  'cobra': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 5 }, log);
    dress(b, H);
    const UP = { hip: 0.113, pitch: 77, spine: [-9, -11, -11, -10, -8], neck: [-2, -4, -4], protraction: -10, elevation: -8 }, LOW = { hip: 0.116, pitch: 80, spine: [0, 1, 3, 5, 6], neck: [2, 2, 2], protraction: 4, elevation: 2 };
    const chest = b.patch('грудь спереди', /^(spine_0[2345]|clavicle|scapula)/, (p, n) => n[2] > 0.2);
    let last;
    /** Таз лежит на коврике, тазобедренные суставы — в z = 0; колени и подъёмы стоп — на коврике. */
    const lie = (c) => {
      shape(b, c); b.pitch = c.pitch; b.hipsAt(V(0, c.hip, 0));
      last = flatLeg(b, 'r', { last });
      b.mirror('r', ['leg']);
    };
    // лёжа: рёбра касаются коврика, лоб тоже
    LOW.pitch = root((p) => { LOW.pitch = p; lie(LOW); return b.gap(chest, Y, F) + 0.01; }, 80, 81, 1e-5);
    { const k = root((n) => { LOW.neck = [n, n, n]; shape(b, LOW); return gapOf(b, 'голова') + 0.003; }, 2, 4, 1e-5); lie(LOW); log(`лёжа: наклон ${LOW.pitch.toFixed(1)}°, шея ${k.toFixed(1)}° на сустав, колено ${last.knee.toFixed(1)}° ${spot3(b.joint('shin_r'))}`); }
    const s0 = b.joint('upper_arm_r'), palm = palmDown(H, { x: 0.205, z: s0.z - 0.12, yaw: 0 }), poles = [V(-0.1, 0.75, -1), V(-0.05, 0.05, -1)];
    log(`лёжа: плечи ${spot3(s0)}, таз ${spot3(b.hips())}`); touches(b, log, 'лёжа');
    const pose = (u, k = 0, iters) => {
      const c = between(LOW, UP, u);
      c.spine = c.spine.map((v, i) => v + [0, -0.2, -0.4, -0.4, -0.3][i] * k);
      lie(c);
      return props(b, palm, arc(poles[0], poles[1], u), { iters });
    };
    b.aimAt('r', palm.p, poles[0], -60);
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const r = pose(u); log(`u ${u}: колено ${last.knee.toFixed(1)}°, голеностоп ${spot3(b.joint('foot_r'))}, плечи ${spot3(b.joint('upper_arm_r'))}, локоть ${spot3(b.joint('forearm_r'))}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, {
      rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { lower_back: 1, abs: 0.4, chest: 0.4 }, gear: () => [{ kind: 'mat', ...MAT, length: 1.9, z: -0.09 }],
    });
  },

  // Правая голень лежит поперёк коврика, левая нога вытянута назад; таз стоит на месте, корпус опускается вперёд, ладони скользят по коврику
  'pigeon': (fig, log) => {
    const b = new Body(fig), H = openHand(fig, { spread: 4 }, log), HIP = 0.128;
    dress(b, H);
    // z, x, yaw — где стоит ладонь; pole — куда смотрит локоть
    const FOLD = { pitch: 66, spine: [2, 3, 3, 2, 1], neck: [0, -1, -1], protraction: 8, elevation: 0, z: 0.77, x: 0.215, yaw: 0 }, UP = { pitch: 57.5, spine: [-7, -7, -6, -4, -2], neck: [0, -1, -1], protraction: -4, elevation: -5, z: 0.47, x: 0.2, yaw: 0 };
    const poles = [elbowBack(70, 0), V(-0.5, -0.68, -0.52)];
    const side = (n, re, how) => b.patch(n, new RegExp(`^(${re})(_ease\\d)?_r`), how), knee = side('колено сбоку', 'shin|thigh', (p) => p[1] < 0.47 && p[1] > 0.32), heel = side('пятка сбоку', 'foot', (p) => p[2] < 0.12), toe = side('носок сбоку', 'foot|toes', (p) => p[2] > 0.17), shin = side('голень сбоку', 'shin', (p) => p[1] < 0.3), hip = side('бедро сбоку', 'pelvis|thigh', (p) => p[1] > 0.5 && p[0] < 0);
    // передняя нога: голеностоп перед левым бедром, колено снаружи от правого. toe — куда смотрит носок (0 — влево, 90 — вперёд), up — на сколько он приподнят
    const fore = { x: 0.085, z: 0.19, y: 0.055, tilt: 0, toe: 25, up: 0 };
    const front = () => {
      const c = Math.cos(rad(fore.up)), toe = V(Math.cos(rad(fore.toe)) * c, Math.sin(rad(fore.up)), Math.sin(rad(fore.toe)) * c), q = footTurn(fig, toe, toe.clone().cross(Y)); // наружный край стопы — вниз, подъём — вперёд
      return b.legTo('r', { p: V(fore.x, fore.y, fore.z), q, pole: V(-1, fore.tilt, 0.35) });
    };
    let last;
    const lie = (c) => { shape(b, c); b.pitch = c.pitch; b.hipsAt(V(0, HIP, 0)); front(); last = flatLeg(b, 'l', { last }); };
    lie(FOLD);
    { const s = minimize([fore.y * 100, fore.tilt * 10, fore.up], ([y, t, up]) => { Object.assign(fore, { y: y / 100, tilt: t / 10, up }); front(); const w = b.world(); return [knee, heel, toe].map((p) => (b.gap(p, Y, F, w) + 0.004) * 1000); }, [[2, 12], [-10, 10], [-30, 40]], { iters: 20, h: 0.02 });
      Object.assign(fore, { y: s.x[0] / 100, tilt: s.x[1] / 10, up: s.x[2] }); const r = front(), w = b.world(), mm = (p) => (b.gap(p, Y, F, w) * 1000).toFixed(0);
      log(`передняя нога: колено согнуто на ${r.knee.toFixed(0)}° ${spot3(b.joint('shin_r', w))}, голеностоп ${spot3(b.joint('foot_r', w))}, носок ${fore.up.toFixed(1)}°, ошибка ${Math.sqrt(s.cost).toFixed(2)}; над ковриком, мм: голень ${mm(shin)}, бедро и ягодица ${mm(hip)}; задняя нога: колено ${last.knee.toFixed(1)}°`); }
    const palm = (c) => palmDown(H, { x: c.x, z: c.z, yaw: c.yaw });
    let ease = 0;
    const pose = (u, k = 0, iters) => {
      const c = between(UP, FOLD, u);
      c.spine = c.spine.map((v, i) => v + [0.2, 0.4, 0.5, 0.4, 0.2][i] * k); c.pitch -= ease * k;
      c.z = lerp(FOLD.z, UP.z, Math.max(0, 1 - u / 0.8) ** 1.7); // сначала выпрямляются руки, потом ладони скользят назад: иначе локоть задел бы колено
      lie(c);
      return props(b, palm(c), arc(poles[0], poles[1], u), { iters });
    };
    lie(FOLD); b.aimAt('r', palm(FOLD).p, poles[1], -80);
    // внизу предплечья лежат на коврике (и на вдохе, когда спина чуть округляется), наверху руки почти прямые
    const down = (k) => { pose(1, k); return gapOf(b, 'локоть') + 0.004; };
    FOLD.pitch = root((p) => { FOLD.pitch = p; return down(0); }, 66, 67, 1e-4, 12);
    ease = root((p) => { ease = p; return down(1); }, 0, 1, 1e-4, 12);
    for (const u of [0.8, 0.6, 0.4, 0.2, 0]) pose(u);
    UP.z = root((z) => { UP.z = z; pose(0); return b.joint('upper_arm_r').distanceTo(palm(UP).p) - armSpan(fig, 8); }, UP.z, UP.z + 0.01, 1e-5, 12);
    log(`внизу корпус ${FOLD.pitch.toFixed(1)}°, наверху ладони в ${cm(UP.z)}`);
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const r = pose(u); log(`u ${u}: корпус ${b.pitch.toFixed(1)}°, плечи ${spot3(b.joint('upper_arm_r'))}, локоть ${spot3(b.joint('forearm_r'))}, кисть ${spot3(b.joint('hand_r'))}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°, ${b.text()}`); touches(b, log, `u ${u}`); }
    return cycle(b, log, {
      rhythm: tempo(HOLD), pose: (u, t) => { pose(u, breath(t), 30); }, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 0.8, 'piriformis@r': 1, 'deep_hip_rotators@r': 1, 'iliacus@l': 0.6, 'psoas_major@l': 0.6, 'rectus_femoris@l': 0.5 }, gear: () => [{ kind: 'mat', ...MAT, length: 2, z: -0.02 }],
    });
  },

  // Лёжа на спине: руки и ноги свободно разведены, двигается только дыхание
  'savasana': (fig, log) => {
    const b = new Body(fig);
    // пальцы расслаблены и чуть согнуты
    const curl = { index: [11, 19, 8, -1], middle: [15, 22, 9, -2], ring: [18, 24, 10, -3], little: [20, 24, 10, -4] };
    dress(b, { fingers: { ...Object.fromEntries(Object.entries(curl).flatMap(([n, [a, c, d, s]]) => [[n + '_01', { flexion: a, spread: s }], [n + '_02', { flexion: c }], [n + '_03', { flexion: d }]])), thumb_01: { flexion: 6, abduction: 10, rotation: 6 }, thumb_02: { flexion: 8 }, thumb_03: { flexion: 12 } } });
    const part = (n, re, how) => b.patch(n, new RegExp(`^(${re})`), how), heel = part('пятка', 'foot_r', (p) => p[2] < 0.13), calf = part('икра', 'shin(_ease\\d)?_r', (p) => p[1] < 0.34), hand = part('кисть', '(hand|index|middle|ring|little|thumb).*_r'), elbow = part('предплечье и плечо', '(forearm|upper_arm|radius).*_r'), front = part('грудь и живот', 'spine_0[1234]|pelvis', (p, n) => n[2] > 0.6 && p[1] > 0.85);
    const mm = (p, w) => (b.gap(p, Y, F, w) * 1000).toFixed(0);
    // спина распрямлена, как на полу: затылок лежит, а подбородок не задран
    const BACK = [1, 1, -1, -3, -4], SINK = { hips: 0.012, back: 0.008, head: 0.004 }, BREATH = 5;
    b.spine = { flexion: BACK };
    b.lie({ top: F, width: 0.5, sink: SINK });
    const { hips, ['back0.5']: back } = b.part, flat = b.pitch;
    // вдох: поясница и низ рёбер приподнимаются, а таз, лопатки и голова остаются лежать
    let arch = BREATH;
    const inhale = (k) => {
      b.pitch = flat + BREATH * k; b.spine = { flexion: [-arch, -arch, 2 * arch - BREATH, 0, 0].map((v, i) => BACK[i] + v * k) };
      b.rest(hips, Y, F, SINK.hips); b.shift.z -= b.joint('upper_arm_r').z;
    };
    root((x) => { arch = x; inhale(1); return (b.gap(back, Y, F) + SINK.back) * 100; }, 4, 5, 1e-4);
    // стопы свободно упали наружу
    const u = V(-Math.sin(rad(35)), Math.cos(rad(35)), 0), c = Math.cos(rad(38)), s = Math.sin(rad(38)), turn = footTurn(fig, u.clone().multiplyScalar(c).addScaledVector(Z, s), Z.clone().multiplyScalar(-c).addScaledVector(u, s));
    const foot = { x: 0.19, y: F + 0.045, z: 1.3 }, palm = { y: F + 0.03, bend: 0, out: 18 };
    let W;
    const lie = (k, iters = 60) => {
      inhale(k);
      const leg = b.legTo('r', { p: V(-foot.x, foot.y, foot.z), q: turn, pole: V(-Math.sin(rad(24)), Math.cos(rad(24)), 0) });
      const r = b.reach('r', (h) => [at(h.wrist, W), along(h.palm, V(0.1, 1, 0.2).normalize(), 20), elbowTo(h, V(0.4, -1, 0), 40)], { iters, lim: { elbow: [-9, 30], supination: [-90, 8] } });
      b.mirror('r', ['arm', 'leg']);
      return { ...r, knee: leg.knee };
    };
    b.setArm('r', { flexion: -4, abduction: palm.out, rotation: 25, elbow: 2, supination: -25 });
    // пятка, локоть и кисть ложатся на коврик
    for (let i = 0; i < 9; i++) {
      inhale(0);
      const S = b.joint('upper_arm_r'), far = Math.sqrt(armSpan(fig, palm.bend) ** 2 - (S.y - palm.y) ** 2);
      W = V(S.x - far * Math.sin(rad(palm.out)), palm.y, S.z + far * Math.cos(rad(palm.out)));
      lie(0);
      const h = b.joint('thigh_r'); foot.y -= b.gap(heel, Y, F) + 0.004; foot.z = h.z + Math.sqrt(legSpan(fig, 9) ** 2 - (h.y - foot.y) ** 2 - (h.x + foot.x) ** 2); palm.y -= b.gap(hand, Y, F) + 0.003; palm.bend = Math.max(-8, palm.bend + (b.gap(elbow, Y, F) + 0.012) * 400);
    }
    lie(0);
    const calm = b.surface(front).slice(), rise = (w) => { const P = b.surface(front, w); let m = 0; for (let i = 1; i < P.length; i += 3) m = Math.max(m, P[i] - calm[i]); return m * 1000; };
    log(`лёжа: наклон ${flat.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}°, прогиб на вдохе ${arch.toFixed(1)}°`);
    for (const k of [0, 0.5, 1]) { const r = lie(k), w = b.world(); log(`вдох ${k}: колено ${r.knee.toFixed(1)}°, таз ${spot3(b.hips(w))}, плечо ${spot3(b.joint('upper_arm_r', w))}, локоть ${spot3(b.joint('forearm_r', w))}, кисть ${spot3(b.joint('hand_r', w))}, ошибка ${r.error.toFixed(2)}, ${b.text()}; живот поднялся на ${rise(w).toFixed(1)} мм; над ковриком, мм: пятка ${mm(heel, w)}, икра ${mm(calf, w)}, кисть ${mm(hand, w)}, локоть ${mm(elbow, w)}`); touches(b, log, '   '); }
    return cycle(b, log, { rhythm: tempo([{ id: 'up', dur: 2.3 }, { id: 'down', dur: 2.7 }]), pose: (u) => { lie(u, 30); }, levels: {}, gear: () => [{ kind: 'mat', ...MAT, width: 0.92, length: 2, z: 0.55 }] });
  },
};
