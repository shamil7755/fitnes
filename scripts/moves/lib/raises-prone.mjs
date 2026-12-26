// Подъём прямых рук лёжа на животе: тело лежит неподвижно, работают плечи и лопатки.
import { V, lerp, rad } from './kit.mjs';
import { SIDES, Y, cm } from './body.mjs';
import { cycle } from './cycle.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { span } from './hang.mjs';
import { LOOSE } from './posterior-arms.mjs';
import { minimize } from './solve.mjs';

const bisect = (f, lo, hi, n = 18) => { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; };

/** Лечь на живот на коврик высотой T: грудь, бёдра, колени и подъёмы стоп лежат на нём, лоб касается его. */
export function prone(b, T, { spine = [-3, -3, 1, 3, 3], apart = 3 } = {}, log) {
  const front = (y0, y1) => (p, n) => n[2] > 0.3 && p[1] > y0 && p[1] < y1;
  const part = { грудь: b.patch('chest', /^(spine|clavicle|scapula)/, front(1.05, 1.3)), таз: b.patch('lap', /^(pelvis|thigh)/, front(0.7, 0.88)), бёдра: b.patch('thigh', /^thigh/, front(0.45, 0.7)), колени: b.patch('knee', /^(thigh|shin)/, front(0.3, 0.45)), стопы: b.patch('foot', /^(foot|toes)/), лоб: b.patch('face', /^head/, (p, n) => n[2] > 0.2) };
  const gap = (k, w) => b.gap(part[k], Y, T, w) * 1000;
  b.spine = { flexion: spine };
  minimize([88, 3, 5, -52, 0.18], ([pitch, thigh, shin, foot, y]) => {
    b.pitch = pitch; b.shift.set(0, y, 0);
    for (const s of SIDES) b.leg[s] = { thigh: { flexion: thigh, abduction: apart }, shin: { flexion: shin }, foot: { dorsiflexion: foot }, toes: { extension: -5.5 } };
    const w = b.world();
    return [gap('грудь', w) + 5, (gap('таз', w) + 3) * 0.3, gap('бёдра', w) + 6, (gap('колени', w) + 1) * 0.5, gap('стопы', w) + 1, thigh * 0.3, (shin - 3) * 0.5, (foot + 45) * 0.1];
  }, [[75, 95], [-10, 10], [0, 15], [-60, -20], [-1, 1]], { h: 0.01 });
  b.neck = { flexion: bisect((k) => { b.neck = { flexion: k }; return -1.5 - gap('лоб'); }, -6, 14) };
  b.shift.z -= b.joint('upper_arm_r').z;
  log?.(`лежит на животе: корпус ${b.pitch.toFixed(1)}°, шея ${b.neck.flexion.toFixed(1)}° на сустав; над ковриком, мм: ${Object.keys(part).map((k) => `${k} ${gap(k).toFixed(0)}`).join(', ')}`);
}

/**
 * Руки в стороны, большие пальцы вверх. up — насколько они подняты над плечами наверху, °; внизу ребро ладони лежит на полу.
 * ahead — насколько руки смотрят к голове, °; protraction — лопатки [внизу, наверху].
 */
export function raiseT(b, log, { up, ahead = 0, bend = 5, protraction, elevation = [0, 0], rhythm, levels, gear }) {
  const H = openHand(b.fig, LOOSE), palm = b.patch('palm', /^(hand|thumb|index|middle|ring|little).*_r$/), pole = V(0, -0.25, -1), n = V(0, 0, -1);
  dress(b, H);
  let low = -8, last;
  const lay = (u) => {
    const a = rad(lerp(low, up, u)), d = V(-Math.cos(a) * Math.cos(rad(ahead)), Math.sin(a), Math.cos(a) * Math.sin(rad(ahead)));
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: lerp(protraction[0], protraction[1], u), elevation: lerp(elevation[0], elevation[1], u) });
    last = planted(b, 'r', { p: b.joint('upper_arm_r').addScaledVector(d, span(bend)), q: H.turn(n, d), pole, wrist: 0 });
    b.mirror('r', ['arm']);
  };
  b.aim('r', { u: V(-1, 0, 0), m: V(0, 0.25, 1), bend, twist: 90 });
  for (let i = 0; i < 6; i++) lay(0);
  low = bisect((a) => { low = a; lay(0); return b.gap(palm, Y, 0) * 1000 + 1; }, -25, 5, 14);
  const say = (name) => log(`${name}: рука ${b.hand('r').wrist.toArray().map(cm).join(' ')}, кисть над полом ${cm(b.gap(palm, Y, 0))} см, ошибка ${last.error.toFixed(1)}, кисть довёрнута на ${last.tilt.toFixed(0)}°, ${b.text()}`);
  lay(0); say('внизу');
  for (let i = 1; i <= 10; i++) lay(i / 10);
  say('наверху');
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { lay(u); } });
}
