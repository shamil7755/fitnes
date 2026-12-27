// Растяжки и скрутки лёжа.
import { V, lerp, rad, s5, tempo } from './lib/kit.mjs';
import { Body, SIDES, Y, cm } from './lib/body.mjs';
import { bisect } from './lib/bridges-floor.mjs';
import { BREATHING, tide } from './lib/breath-air.mjs';
import { cycle } from './lib/cycle.mjs';
import { armTo, wristOf } from './lib/flow-limbs.mjs';
import { openHand } from './lib/hands.mjs';
import { hovering, wing } from './lib/mobback-prone.mjs';
import { pace } from './lib/pilates2-mat.mjs';
import { glide as even } from './lib/pilates-roll.mjs';
import { LOOSE } from './lib/posterior-arms.mjs';
import { F, chestLift } from './lib/posterior2-prone.mjs';
import { peelUp } from './lib/strfloor-peel.mjs';
import { touches } from './lib/yoga-floor.mjs';

const T = 0.012, mix = (a, c, k) => a.map((v, i) => lerp(v, c[i], k));
const mat = (z, length = 1.8, width = 0.74, thick = T) => ({ kind: 'mat', width, length, thick, z });

/** Лёжа на спине, прямые руки в стороны ладонями на полу: out — на сколько ° они отведены от туловища. Кисти стоят на месте, пока двигается корпус. Возвращает put(). */
function armsOut(b, { out = 82, long = 0.485, pole = V(0, -0.45, -1) }, log) {
  const H = openHand(b.fig, { spread: 4, curl: [3, 4, 3] }), S = b.joint('upper_arm_r'), a = rad(out), d = V(-Math.sin(a), 0, Math.cos(a)), y = H.lift - 0.001, p = V(S.x, y, S.z).addScaledVector(d, Math.sqrt(long ** 2 - (S.y - y) ** 2)), f = a - rad(14), q = H.turn(Y, V(-Math.sin(f), 0, Math.cos(f)));
  for (const s of SIDES) b.fingers[s] = H.fingers;
  const put = () => { const r = armTo(b, 'r', { p, q, pole }); b.mirror('r', ['arm']); return r; }, r = put();
  log?.(`руки в стороны: локоть ${r.bend.toFixed(0)}°, предплечье ${r.supination.toFixed(0)}°, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}°, локоть на высоте ${cm(b.joint('forearm_r').y)}, не достаёт ${r.miss.toFixed(1)} мм`);
  return put;
}

export const moves = {
  // ---------- на животе ----------
  // Прямые руки в стороны, грудь отрывается от коврика силой поясницы; руки висят вместе с плечами и ни на что не опираются
  'n437': (fig, log) => {
    const b = new Body(fig), lay = chestLift(b, { low: { spine: [0, 1, 3, 5, 6], protraction: 3, elevation: 2 }, up: { pitch: 84.5, spine: [-5, -7, -7, -5, -3], neck: [-3, -3, -3], protraction: -12, elevation: -3 } }, log);
    const arms = wing(b, openHand(fig, LOOSE)), low = { up: [90, -8], fore: [88, -14], roll: 88, tip: 13, blade: [3, 2] }, high = { up: [92, 3], fore: [88, -1], roll: 72, tip: -2, blade: [-12, -3] }, neck = [[-7, -8, -8], [-3, -3, -3]];
    const pose = (u) => { lay(u); b.neck = { flexion: mix(neck[0], neck[1], u) }; return arms({ up: mix(low.up, high.up, u), fore: mix(low.fore, high.fore, u), roll: lerp(low.roll, high.roll, u), tip: lerp(low.tip, high.tip, u), blade: mix(low.blade, high.blade, u) }); };
    // внизу ладони только касаются пола
    const palm = b.patch('ладонь', /^(hand|thumb|index|middle|ring|little).*_r$/);
    bisect((a) => { low.up[1] = a; low.fore[1] = a - 5; low.tip = 4 - a; pose(0); return b.gap(palm, Y, 0) + 0.001; }, -16, 0);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { hovering(b, log, `u ${u}`, pose(u)); touches(b, log, `u ${u}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 1.0 }, { id: 'down', dur: 1.9 }, { id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.5 }]), pose: (u) => void pose(u),
      levels: { lower_back: 1, gluteal: 0.35, trapezius_middle: 0.3, back_deltoids: 0.3 }, gear: () => [mat(-0.1, 1.95, 0.78, F)],
    });
  },

  // ---------- на спине ----------
  // Сначала поднимается только копчик, поясница прижата; потом спина отрывается позвонок за позвонком до лопаток и так же ложится обратно
  'n538': (fig, log) => {
    const b = new Body(fig), foot = { x: 0.105, z: 0.86, yaw: 5, y: T }, legs = () => SIDES.map((s) => b.step(s, foot)), CURL = 0.2;
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: -2, elevation: -4 });
    b.pitch = -92; b.hipsAt(V(0, T + 0.1, 0.5));
    const keys = (chest) => [
      { at: 0, spine: [4.3, 5.1, 4.9, 0.7, -7.1], chest: -90 }, { at: CURL, spine: [15, 11, 4, -1, -7.1], chest: -89 }, { at: 0.42, spine: [14, 14, 11, 1, -7], chest: -89 },
      { at: 0.6, spine: [11, 13, 13, 9, -5], chest: -90 }, { at: 0.78, spine: [7, 9, 11, 11, 3], chest: -91 }, { at: 1, spine: [3, 3, 3, 4, 4], chest },
    ];
    const put = peelUp(b, { top: T, keys: keys(-103.5), legs }, log);
    put(0);
    const arms = armsOut(b, {}, log);
    const rhythm = pace([{ id: 'top', dur: 1.2 }, { id: 'down', dur: 3.6 }, { id: 'touch', dur: 2 }, { id: 'up', dur: 3.2 }]); // touch — полежать и подкрутить таз
    const at = (t) => { const { id, k } = rhythm.now(t); return id === 'top' ? 1 : id === 'down' ? 1 - even(k, 0.35) : id === 'touch' ? CURL * s5(Math.min(1, Math.max(0, (k - 0.25) / 0.65))) : lerp(CURL, 1, even(k, 0.35)); };
    const air = tide([[0, -0.35, 0.05], [0.6, -0.3, 0.45], [1.2, -0.35, 0.1], [4.2, -0.4, -0.1], [5.2, 0.4, 0.5], [6.5, -0.4, 0], [10, -0.35, 0.05]]);
    return cycle(b, log, {
      rhythm, pose: (_, t) => { put(at(t)); arms(); return { tracks: { air: air(t) } }; },
      levels: { gluteus_maximus: 1, hamstring: 0.6, transversus_abdominis: 0.35, rectus_abdominis: 0.3 }, gear: () => [mat(0.36, 1.8, 0.74), BREATHING],
    });
  },
};
