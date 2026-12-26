// Кардиотренажёры: велотренажёр и гребной тренажёр.
import { V, deg, lerp, rad, round, s5, tempo } from './lib/kit.mjs';
import { Body, along, at, cm, elbowTo } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { press, trunk as torso } from './lib/row.mjs';
import { BALL, FPS, ankle, halves, onPedal, pushing, strap, strokes } from './lib/cardio-cycle.mjs';

const range = (list) => `${Math.min(...list).toFixed(0)}…${Math.max(...list).toFixed(0)}°`;

export const moves = {
  // Педаль в самом низу — колено согнуто на 30°, педаль впереди — колено над её осью
  'exercise-bike': (fig, log) => {
    const slant = 5, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
    const G = { kind: 'bike', axle: [0.3, 0], crank: 0.17, pedal: [0.135, 0.013], saddle: [0, 0], grip: [-0.25, 1.09, 0.375], turn: [16, 5], r }, yaw = 6, [q, top] = G.pedal;
    const axle = (a) => V(-q, G.axle[0] + G.crank * Math.cos(a), G.axle[1] + G.crank * Math.sin(a)), tip = (a) => 20 + 14 * Math.cos(a - rad(285)); // носок вытянут внизу и на подъёме, впереди стопа почти ровная
    const hips = V(0, 1.02, -0.2);
    const trunk = (a) => {
      const k = Math.sin(a); // правая педаль идёт вниз: таз чуть опускается справа, плечи остаются ровными
      b.pitch = 15; b.roll = -1.2 * k; b.yaw = 1.2 * k;
      b.spine = { flexion: [2, 2.5, 3, 3, 2], side_bend: 0.26 * k, rotation: -0.24 * k };
      b.neck = { flexion: -6 };
      b.hipsAt(hips);
    };
    const leg = (a, s = 'r') => onPedal(b, s, { axle: axle(a), x: q, tip: tip(a), yaw, top });
    const round12 = Array.from({ length: 24 }, (_, i) => (i / 12) * Math.PI), low = () => Math.min(...round12.map((a) => { trunk(a); return leg(a).knee; }));
    for (let i = 0; i < 12; i++) {
      trunk(Math.PI / 2); leg(Math.PI / 2);
      hips.z += (axle(Math.PI / 2).z - 0.02 - b.joint('shin_r').z) * 0.9;
      hips.y -= (30 - low()) * 0.0028;
    }
    const knees = [], ankles = [];
    for (const a of round12) { trunk(a); knees.push(leg(a).knee); ankles.push(ankle(b, 'r')); }
    // седло: ягодицы лежат на его широкой части
    const part = b.patch('seat', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0);
    let rest = Infinity;
    for (const a of round12) { trunk(a); leg(a); leg(a + Math.PI, 'l'); const P = b.surface(part); for (let i = 0; i < P.length; i += 3) if (P[i + 2] < hips.z - 0.055 && Math.abs(P[i]) < 0.09) rest = Math.min(rest, P[i + 1]); }
    G.saddle = [round(rest + 0.017), round(hips.z)];
    log(`посадка: таз ${cm(hips.y)} см от пола и ${cm(-hips.z)} см позади каретки, верх седла ${cm(G.saddle[0])} см, колени ${range(knees)}, голеностоп ${range(ankles)}, плечо ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}`);
    // рукоять: концы руля отведены назад на turn[0]° и опущены на turn[1]°
    const P = V(...G.grip), [back, down] = G.turn.map(rad), axis = V(-Math.cos(back) * Math.cos(down), -Math.sin(down), -Math.sin(back) * Math.cos(down)), pole = V(-0.7, -1, -0.2);
    for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: 8, elevation: -2 });
    trunk(0);
    b.aimAt('r', P.clone().add(V(0, 0.03, -0.07)), pole, -60);
    let e;
    const arm = (iters) => (e = b.reach('r', (h) => [at(h.hold, P), along(h.dir, axis), elbowTo(h, pole, 160)], { iters }));
    arm(200);
    const rhythm = pushing(1, 2), res = halves(b, log, {
      rhythm, first: rad(-15) + rhythm.start * Math.PI * 2, trunk, side: (a) => { leg(a); arm(40); return P; },
      tracks: (a) => ({ crank: [round(Math.cos(a), 1e5), round(Math.sin(a), 1e5)], tip: [round(rad(tip(a)), 1e5), round(rad(tip(a + Math.PI)), 1e5)] }),
      levels: { quadriceps: 1, gluteal: 0.6, hamstring: 0.5, calves: 0.5 }, gear: () => [{ ...G, strap: strap(fig, { z: -0.014, yaw }) }],
    });
    log(`руки: ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    return res;
  },

  // Гребок: ноги, за ними корпус, потом руки; назад — в обратном порядке. Рукоять идёт ровно, на высоте нижних рёбер
  'rowing-machine': (fig, log) => {
    const slant = 8, r = 0.0165, b = new Body(fig, { ...gripFor(fig, r, slant, log), slant });
    const G = { kind: 'rower', seat: 0.365, plate: [0.2, 0.29, 42], foot: 0.125, fan: [0.37, 0.98, 0.25], port: [0.565, 0.8], hold: 0.185, bend: 8, r }, yaw = 7, STRAP = [[-0.004, 0.005], [0.027, 0.0025]]; // ремешок — чуть впереди подушечки: пятка поднимается, а он на месте
    const [yf, zf, tip] = G.plate, level = 0.665, sink = 0.016, feet = (up) => ({ x: G.foot, y: yf, z: zf, yaw, tip, heel: up });
    // за гребок: 0 — начало (ноги согнуты, корпус впереди, руки прямые), 1 — конец
    const LEAN = [19, -13], SPINE = [[2, 3, 3.5, 3.5, 3], [1, 0, -0.5, -0.5, 0]], NECK = [-8, 4], KNEE = [122, 9], POLE = [V(-0.55, -1, 0), V(-0.35, -0.55, -1)];
    const shin = b.rig.joints[b.id('shin_r')], foot = b.rig.joints[b.id('foot_r')], leg = (bend) => foot.offset.clone().applyAxisAngle(shin.dof[0][1], rad(bend)).add(shin.offset).length();
    const part = b.patch('sit', /^(pelvis|thigh)/, (p) => p[1] > 0.5 && p[1] < 1.0), hips = V(0, G.seat + 0.09, -0.1);
    let knees, seat;
    const body = (legs, back) => {
      b.pitch = lerp(...LEAN, back); b.spine = { flexion: SPINE[0].map((v, i) => lerp(v, SPINE[1][i], back)) }; b.neck = { flexion: lerp(...NECK, back) };
      const far = lerp(leg(lerp(...KNEE, legs)), lerp(leg(KNEE[0]), leg(KNEE[1]), legs), 0.5), f = { ...feet(16 * (1 - s5(Math.min(1, legs * 2.2)))), pole: V(lerp(-0.16, -0.05, legs), 1, 0.2) };
      for (let i = 0; i < 4; i++) {
        b.hipsAt(hips); b.step('r', f);
        const a = b.joint('foot_r'), h = b.joint('thigh_r');
        hips.z += a.z - Math.sqrt(far ** 2 - (h.y - a.y) ** 2 - (h.x - a.x) ** 2) - h.z;
        b.hipsAt(hips); b.step('r', f); b.mirror('r', ['leg']);
        seat = hips.z - 0.09 * Math.sin(rad(b.pitch)); // седалищные кости: сиденье едет за ними
        const P = b.surface(part);
        let low = Infinity;
        for (let k = 0; k < P.length; k += 3) if (P[k + 2] > seat - 0.12 && P[k + 2] < seat + 0.03 && Math.abs(P[k]) < 0.13) low = Math.min(low, P[k + 1]);
        hips.y += G.seat - sink - low;
      }
      b.hipsAt(hips); knees = b.step('r', f); b.mirror('r', ['leg']);
    };
    // рукоять: прямая труба, концы отведены к человеку; ладонь держит её в hold от середины
    const slope = rad(G.bend), axis = V(-Math.cos(slope), 0, -Math.sin(slope)), back = (G.hold - 0.05) * Math.tan(slope), hold = V(-G.hold, level, 0);
    let e;
    const arms = (pull, bend, iters) => { // локоть согнут на bend, рукоять стоит там, куда до неё достаёт рука
      const pole = POLE[0].clone().lerp(POLE[1], pull);
      e = b.reach('r', (h, [z]) => [at(h.hold, hold.setZ(z)), along(h.dir, axis), elbowTo(h, pole, 160), (h.a.elbow - bend) * 3], { extra: [[hold.z, -1.2, 1]], iters, lim: { hand: [-40, 40] } });
      hold.setZ(e.extra[0]); b.mirror('r', ['arm']);
    };
    const girdle = (pull) => { for (const s of ['r', 'l']) Object.assign(b.arm[s], { protraction: lerp(14, -15, pull), elevation: lerp(1, -6, pull) }); };
    // конец гребка: рукоять у нижних рёбер
    body(1, 1); girdle(1);
    const end = press(b, torso(b), V(0, level, hips.z + 0.3), V(0, 0, -1), r + 0.004), sh = b.joint('upper_arm_r');
    log(`рукоять у рёбер: z ${cm(end.z)}, плечо ${sh.toArray().map(cm).join(' ')}, таз ${cm(hips.y)} ${cm(hips.z)}`);
    hold.setZ(end.z - back);
    b.aimAt('r', hold.clone().add(V(0, 0.01, -0.08)), POLE[1], -20);
    const last = b.reach('r', (h) => [at(h.hold, hold), along(h.dir, axis), elbowTo(h, POLE[1], 160)], { iters: 200, lim: { hand: [-40, 40] } }), ELBOW = [7, b.arm.r.elbow];
    log(`конец: ошибка ${last.error.toFixed(1)}, ${b.text()}, локоть ${b.joint('forearm_r').toArray().map(cm).join(' ')}, кисть ${b.joint('hand_r').toArray().map(cm).join(' ')}`);
    // время: в усилии ноги, корпус и руки идут внахлёст друг за другом, при возвращении — наоборот
    const { total, phases: [, down, , up] } = tempo([{ id: 'top', dur: 0.1 }, { id: 'down', dur: 1.8 }, { id: 'touch', dur: 0.1 }, { id: 'up', dur: 1.0 }]);
    const ramp = (x, from, to) => s5(Math.min(1, Math.max(0, (x - from) / (to - from))));
    const share = (t) => {
      if (t >= up.from) { const x = (t - up.from) / (up.to - up.from); return [ramp(x, 0, 0.68), ramp(x, 0.24, 0.86), ramp(x, 0.45, 1)]; }
      const x = Math.max(0, (t - down.from) / (down.to - down.from));
      return [1 - ramp(x, 0.28, 1), 1 - ramp(x, 0.1, 0.52), 1 - ramp(x, 0, 0.36)];
    };
    // цикл показывается с середины возвращения: руки прямые, ноги согнуты наполовину — самый узнаваемый вид; остаток возвращения идёт фазой touch, поэтому свечение мышц на стыке не прыгает
    const start = 38 / FPS, rhythm = tempo([{ id: 'touch', dur: up.from - start }, { id: 'up', dur: up.to - up.from }, { id: 'top', dur: down.from }, { id: 'down', dur: start - down.from }]);
    // вентилятор раскручивается в усилии и замедляется при возвращении; за гребок — целое число оборотов
    const speed = (t) => (t >= up.from ? lerp(0.75, 1.35, s5((t - up.from) / (up.to - up.from))) : lerp(1.35, 0.75, (t % up.from) / up.from)), N = 3000, turns = [0];
    for (let i = 0; i < N; i++) turns.push(turns[i] + speed((i / N) * total));
    const fan = (t) => (turns[Math.round((t / total) * N)] / turns[N]) * 4 * Math.PI * 2;
    const pose = (t, iters = 40) => { // t — от конца гребка
      const [legs, spine, pull] = share(t);
      body(legs, spine); girdle(pull); arms(pull, lerp(...ELBOW, pull), iters);
      return { at: { r: hold.clone(), l: V(-hold.x, hold.y, hold.z) }, tracks: { bar: [level, round(hold.z + back)], seat: [round(seat)], fan: [round(Math.cos(fan(t)), 1e4), round(Math.sin(fan(t)), 1e4)] } };
    };
    for (const [name, t] of [['конец', 0], ['руки прямые', down.from + 0.36 * 1.8], ['начало', up.from], ['середина усилия', up.from + 0.45]]) {
      for (let k = 0; k <= 1; k += 0.05) if (t) pose(t * k);
      pose(t, 100);
      const s = b.joint('upper_arm_r'), h = b.hips();
      log(`${name}: колено ${knees.knee.toFixed(0)}°, таз ${cm(h.y)} ${cm(h.z)}, сиденье ${cm(seat)}, колено ${b.joint('shin_r').toArray().map(cm).join(' ')}, голеностоп ${ankle(b, 'r').toFixed(0)}°, корпус ${deg(Math.atan2(s.z - h.z, s.y - h.y)).toFixed(0)}°, рукоять ${cm(hold.z)}, ошибка ${e.error.toFixed(1)}, ${b.text()}`);
    }
    return strokes(b, log, {
      rhythm, pose: (t) => pose((t + start) % total), levels: { quadriceps: 0.9, latissimus_dorsi: 1, gluteal: 0.7, trapezius_middle: 0.6, trapezius_lower: 0.5, rhomboids: 0.6, biceps: 0.5, lower_back: 0.5 }, gear: () => [{ ...G, foot: [G.foot, yaw], strap: { z: STRAP.map(([z]) => round(BALL + z)), line: STRAP.map(([z, gap]) => strap(fig, { z, yaw: 0, width: 0, gap }).line) } }],
    });
  },
};
