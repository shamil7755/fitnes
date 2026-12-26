// Подъёмы на носки: стоя, сидя, в «ослике», со штангой и с гантелями.
import { V, deg, rad, round } from './lib/kit.mjs';
import { Body, Z, along, at, cm, elbowTo, toLine } from './lib/body.mjs';
import { gripFor } from './lib/grip.mjs';
import { elbowOnly, sit, square } from './lib/base.mjs';
import { cycle } from './lib/cycle.mjs';
import { KNURL, dumbbells } from './lib/elbow.mjs';
import { OVER } from './lib/hang.mjs';
import { barOnBack } from './lib/calves-bar.mjs';
import { RAISE, SITTING, STANDING, ankleAt, onBall, padOn, plantBoth, poise, range } from './lib/calves-raise.mjs';

/** Низкая подставка под носки: верх, где кончается ровная часть (дальше край закруглён вниз). */
const BLOCK = { kind: 'calfblock', y: 0.1, z: 0, width: 0.62, deep: 0.3 };

/** Крайние положения для проверки: колено, голеностоп, таз, пятка. */
const report = (b, log, stand, tilt) => { for (const k of [1, 0]) { const r = stand(tilt(k)); log(`${k ? 'наверху' : 'внизу'}: колено ${r.knee.toFixed(1)}°, голеностоп ${ankleAt(b, tilt(k)).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, пятка ${cm(b.fig.anchor(b.world(), 'heel_r').y)} см от пола`); } };

export const moves = {
  // Гриф лежит на верху спины, кисти его только придерживают
  'barbell-calf-raise': (fig, log) => {
    const half = 0.32, b = new Body(fig, { slant: 20 }), place = { x: 0.14, z: 0.004, y: BLOCK.y, yaw: 10 };
    b.pitch = 7; b.spine = { flexion: [0, 0, -1, -1, 0] }; b.neck = { flexion: [-2, -2, -1] }; // корпус чуть наклонён, чтобы гриф был над носками
    b.setArms({ flexion: -30, abduction: 40, rotation: -60, elbow: 125, supination: -150 });
    const bar = barOnBack(b, { half }, log).sub(b.shift), at = () => bar.clone().add(b.shift); // гриф едет вместе с корпусом
    const stand = (tilt) => poise(b, place, tilt, { knee: 6, load: () => [[0.75, at()]], over: 0.006 }), tilt = range(b, [25, -43], stand, log);
    report(b, log, stand, tilt);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, pose: (k) => { stand(tilt(k)); const p = at(); return { at: { r: p.clone().setX(-half) }, tracks: { bar: [round(p.y), round(p.z)] } }; }, gear: () => [{ kind: 'barbell', plates: [20] }, BLOCK] });
  },

  // Руки висят вдоль тела, гантели не касаются бёдер
  'dumbbell-calf-raise': (fig, log) => {
    const b = new Body(fig, { ...gripFor(fig, KNURL, 6, log), slant: 6 }), place = { x: 0.112, z: 0.004, y: BLOCK.y, yaw: 7 };
    b.pitch = 1;
    const u = V(-0.2, -1, -0.07).normalize(), m = square(u, Z), arm = { u, m, bend: 10, twist: 4 }; // кисть — прямо под плечом
    b.aim('r', arm);
    elbowOnly(b, 'r', arm);
    b.mirror('r', ['arm']);
    const load = () => ['r', 'l'].map((s) => [0.25, b.hand(s).hold]), stand = (tilt) => poise(b, place, tilt, { knee: 6, load, over: 0.006 });
    const tilt = range(b, [25, -43], stand, log);
    report(b, log, stand, tilt);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, grips: 'r', pose: (k) => { stand(tilt(k)); }, gear: (frames) => [...dumbbells(20)(b, frames), BLOCK] });
  },

  // Подушки каретки лежат на плечах, корпус едет строго вверх и вниз
  'standing-calf-machine': (fig, log) => {
    const G = { kind: 'calfstand', step: [0.16, 0], pad: [0.16, 0, 0, 5], hand: [0.2, -0.07, 0, 25], r: 0.0155, low: 0 }, slant = 8;
    const b = new Body(fig, { ...gripFor(fig, G.r, slant, log), slant }), place = { x: 0.115, z: 0.004, y: G.step[0], yaw: 6 };
    b.pitch = 1; b.neck = { flexion: [0, -1, -1] };
    const stand = (tilt) => poise(b, place, tilt, { knee: 6, hips: -0.004 }), tilt = range(b, [25, -43], stand, log);
    report(b, log, stand, tilt);
    // кисти на рукоятях каретки: она едет вместе с плечами, поэтому руки стоят на месте
    const sh = b.joint('upper_arm_r'), pole = V(-0.2, -1, -0.3), axis = V(0, -Math.cos(rad(G.hand[3])), Math.sin(rad(G.hand[3]))), H = V(-G.hand[0], sh.y + G.hand[1], sh.z + 0.275);
    b.aimAt('r', H.clone().add(V(0, -0.03, -0.07)), pole, 0);
    const r = b.reach('r', (h) => [at(h.hold, H), along(h.dir, axis), elbowTo(h, pole, 160)], { iters: 150 });
    b.mirror('r', ['arm']);
    const s = b.joint('upper_arm_r'), zp = s.z - 0.015, under = padOn(b, { x: [0.1, 0.22], z: [zp - 0.09, zp + 0.09], roll: G.pad[3], sink: 0.016 });
    G.pad[1] = round(under - s.y); G.pad[2] = round(zp); G.hand[1] = round(H.y - s.y); G.hand[2] = round(H.z);
    log(`руки: ошибка ${r.error.toFixed(1)}, ${b.text()}; подушки на ${cm(G.pad[1])} см выше плечевых суставов`);
    const from = b.joint('upper_arm_r').y;
    G.low = round(from);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, pose: (k) => { stand(tilt(k)); const y = b.joint('upper_arm_r').y; return { at: { r: H.clone().setY(H.y - s.y + y) }, tracks: { ride: [round(y)] } }; }, gear: () => [G] });
  },

  // Таз стоит на месте, поднимаются только колени: валики рычага лежат на бёдрах у самых коленей
  'seated-calf-machine': (fig, log) => {
    const G = { kind: 'calfseat', seat: [0.51, -0.035], step: [0.13, 0.482], pivot: [0.8, 1.04], pad: [0, 0], hand: [0.115, -0.6], r: 0.0155, load: -0.3, plates: [15] }, slant = 10;
    const b = new Body(fig, { ...gripFor(fig, G.r, slant, log), slant }), place = { x: 0.125, z: G.step[1] + 0.004, y: G.step[0], yaw: 6 };
    sit(b, { top: G.seat[0], z: 0, lean: 5, spine: [1, 1, 1, 0, 0], neck: [-1, -2, -2], feet: { x: 0.113, z: place.z - 0.114, y: place.y, yaw: 6 }, seat: [-0.17, 0.1], sink: 0.015 }, log);
    const legs = (tilt) => { const f = onBall(fig, place, tilt); return plantBoth(b, { ...f, pole: f.dir.clone().add(V(0, 1, 0)) }); }, tilt = range(b, [25, -43], legs, log);
    // валики: место у коленей, высота — чтобы лечь на бёдра; рычаг поворачивается вслед за ними
    const [ya, za] = G.pivot, R = 0.05, sink = 0.014, thighs = b.patch('thighs', /^(thigh|shin)/), axle = (a) => { const [y, z] = G.pad, c = Math.cos(a), n = Math.sin(a); return [ya + y * c - z * n, za + y * n + z * c]; };
    const gap = (y, z) => toLine(b.surface(thighs), V(-0.22, y, z), V(0.22, y, z)).gap - R + sink;
    legs(tilt(0.5));
    const zr = b.joint('shin_r').z - 0.075;
    let yr = 0.9;
    for (let i = 0; i < 40; i++) yr -= gap(yr, zr);
    G.pad = [round(yr - ya), round(zr - za)];
    const lever = (from) => { let a = from; for (let i = 0; i < 12; i++) { const d = gap(...axle(a)); a -= d / -G.pad[1]; if (Math.abs(d) < 1e-5) break; } return a; };
    // руки держат рукоять рычага и чуть поднимаются вместе с ней
    const pole = V(-0.3, -1, -0.2), hold = (a) => { const [y, z] = G.hand, c = Math.cos(a), n = Math.sin(a); return V(-0.19, ya + y * c - z * n, za + y * n + z * c); };
    let a = 0;
    b.aimAt('r', hold(0).add(V(0, 0.02, -0.08)), pole, -90);
    const pose = (k, iters = 60) => {
      const l = legs(tilt(k));
      a = lever(a);
      const H = hold(a), r = b.reach('r', (h) => [at(h.hold, H), along(h.dir, OVER), elbowTo(h, pole, 160)], { iters, wrist: -8 });
      b.mirror('r', ['arm']);
      return { at: { r: H }, tracks: { lever: round(a, 1e5) }, l, r };
    };
    pose(1, 200);
    for (const k of [1, 0]) { const { l, r } = pose(k, 150); log(`${k ? 'наверху' : 'внизу'}: колено ${l.knee.toFixed(0)}° на ${cm(b.joint('shin_r').y)} см, голеностоп ${ankleAt(b, tilt(k)).toFixed(0)}°, рычаг ${deg(a).toFixed(1)}°, пятка ${cm(b.fig.anchor(b.world(), 'heel_r').y)} см от пола, руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`); }
    return cycle(b, log, { rhythm: RAISE, levels: SITTING, pose, gear: () => [G] });
  },

  // Таз под подушкой рычага, предплечья на опоре: стопы поднимают таз, корпус поворачивается вокруг неподвижных плеч
  'donkey-calf-machine': (fig, log) => {
    const G = { kind: 'calfdonkey', step: [0.16, 0], rest: [0, 0.46, 0.74], hand: [0, 0, 0, 8], r: 0.0155, pivot: [1.28, 0.95], pad: [0, 0.04 - 0.95, 1.5], low: 0 }, slant = 8;
    const b = new Body(fig, { ...gripFor(fig, G.r, slant, log), slant }), place = { x: 0.12, z: 0.004, y: G.step[0], yaw: 6 };
    b.spine = { flexion: [0, 1, 1, 0, 0] };
    for (const s of ['r', 'l']) b.arm[s].protraction = 6; // лопатки чуть разведены: человек опирается на локти
    let lean = 80, hips = -0.012;
    const stand = (tilt) => { b.pitch = lean; b.neck = { flexion: -7 - (lean - 80) * 0.17 }; return poise(b, place, tilt, { knee: 6, hips }); }, tilt = range(b, [25, -43], stand, log);
    // рука: плечо почти отвесно, предплечье лежит вперёд, кулак большим пальцем вверх
    const u = V(-0.05, -1, 0.1).normalize(), f = V(0.04, 0.06, 1).normalize(), axis = V(0, -Math.cos(rad(G.hand[3])), -Math.sin(rad(G.hand[3]))), dir = (p, q) => q.clone().sub(p).normalize();
    stand(tilt(0.5));
    b.aim('r', { u, m: f, bend: 90, twist: 0 });
    b.reach('r', (h) => [along(dir(h.shoulder, h.elbow), u, 40), along(dir(h.elbow, h.wrist), f, 40), along(h.dir, axis)], { iters: 200, wrist: -4 });
    b.mirror('r', ['arm']);
    const { shoulder: S, elbow: E, hold: H } = b.hand('r'), far = Math.hypot(S.y - b.hips().y, S.z - b.hips().z), low = (P, from, to) => { let m = Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 2] > from && P[i + 2] < to) m = Math.min(m, P[i + 1]); return m; };
    G.hand = [round(-H.x), round(H.y), round(H.z), G.hand[3]];
    G.rest[0] = round(low(b.surface(b.patch('fore', /^(forearm|radius|upper_arm)(_ease\d)?_r/)), E.z - 0.02, G.rest[2] - 0.02) + 0.012);
    // насколько таз заходит за нижнюю грань подушки, когда рычаг повёрнут на a
    const rump = b.patch('rump', /^(pelvis|thigh|spine_0[12])/), [yo, zo] = G.pivot, slope = Math.tan(rad(G.pad[2])), sink = 0.015;
    const deep = (P, a, from = -0.07, to = 0.07) => { const c = Math.cos(a), n = Math.sin(a); let m = -Infinity; for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i]) > 0.17) continue; const y = P[i + 1] - yo, z = P[i + 2] - zo, l = z * c - y * n - G.pad[1]; if (l > from && l < to) m = Math.max(m, y * c + z * n + l * slope - G.pad[0]); } return m; };
    G.pad[0] = round(deep(b.surface(rump), 0) - sink);
    let a = 0;
    const pose = (k) => {
      let leg, r;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) { leg = stand(tilt(k)); const s = b.joint('upper_arm_r'), dy = s.y - S.y, dz = s.z - S.z; if (Math.hypot(dy, dz) < 1e-5) break; lean += deg(dy / far); hips -= dz; }
        r = b.reach('r', (h) => [at(h.hold, H), at(h.elbow, E), along(h.dir, axis)], { iters: 40, wrist: -4 });
        b.mirror('r', ['arm']);
      }
      const P = b.surface(rump);
      for (let i = 0; i < 8; i++) { const d = deep(P, a) - sink; a -= d / G.pad[1]; if (Math.abs(d) < 1e-6) break; }
      return { at: { r: H }, tracks: { lever: round(a, 1e5) }, leg, r };
    };
    for (const k of [1, 0]) {
      const { leg, r } = pose(k), P = b.surface(rump), c = V(0, yo + G.pad[0] * Math.cos(a) - G.pad[1] * Math.sin(a), zo + G.pad[0] * Math.sin(a) + G.pad[1] * Math.cos(a)), own = c.clone().applyMatrix4(b.world()[b.id('pelvis')].clone().invert());
      log(`${k ? 'наверху' : 'внизу'}: корпус ${lean.toFixed(1)}°, колено ${leg.knee.toFixed(1)}°, голеностоп ${ankleAt(b, tilt(k)).toFixed(0)}°, таз ${b.hips().toArray().map(cm).join(' ')}, плечи ${b.joint('upper_arm_r').toArray().map(cm).join(' ')}, рычаг ${deg(a).toFixed(1)}°, подушка у ${c.toArray().map(cm).join(' ')} (на теле ${own.toArray().map(cm).join(' ')}), давит сзади-посередине-спереди ${[[-0.08, -0.03], [-0.03, 0.03], [0.03, 0.08]].map(([p, q]) => cm(deep(P, a, p, q))).join(' ')}, руки: ошибка ${r.error.toFixed(1)}, ${b.text()}`);
    }
    G.low = round(a, 1e5);
    return cycle(b, log, { rhythm: RAISE, levels: STANDING, pose, gear: () => [G] });
  },
};
