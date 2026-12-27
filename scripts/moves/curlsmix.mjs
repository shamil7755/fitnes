// Сгибания со штангой и на блоке, армрестлинг на блоке.
import { V, lerp, round, tempo } from './lib/kit.mjs';
import { Body, SIDES, X, Z, cm } from './lib/body.mjs';
import { square, stand } from './lib/base.mjs';
import { deskGear, onDesk } from './lib/chainbench.mjs';
import { BI, curling, hang } from './lib/dbcurls1.mjs';
import { toThighs } from './lib/elbow.mjs';
import { INNER, backwards, barClear, ezHold, faceDown, straight, underOneFoot } from './lib/curlsmix.mjs';
import { STANCE } from './biceps.mjs';

const PALMS_UP = { supination: [-175, 20], deviation: [-28, 32] };
/** Наверху — секунда: этого просит почти каждое описание. */
const HOLD = [{ id: 'top', dur: 1 }, { id: 'down', dur: 2.2 }, { id: 'touch', dur: 0.25 }, { id: 'up', dur: 1.35 }];
/** Бицепс и предплечья работают наравне. */
const BOTH = { biceps_brachii_long: 0.9, biceps_brachii_short: 0.9, brachialis: 1, brachioradialis: 1, extensor_carpi_radialis_longus: 0.8, extensor_carpi_radialis_brevis: 0.8, extensor_carpi_ulnaris: 0.8, extensor_digitorum: 0.8 };
const DESK = { top: 0.37, width: 0.27, thick: 0.07, back: 0.88, seat: 0.36, rise: 4, tilt: 45 };

const curls = (fig, log, set) => curling(fig, log, { rhythm: tempo(HOLD), levels: BI, grips: '', ...set });
/** Тело, у которого руки свободно висят перед грудью: лопатки поданы вперёд. */
function drooping(fig, slant = 14) {
  const b = new Body(fig, { slant, lim: PALMS_UP });
  for (const s of SIDES) Object.assign(b.arm[s], { protraction: 10, elevation: 0 });
  return b.setArms({ flexion: 45, abduction: 6, elbow: 10, supination: -10 });
}
/** Гриф за весь повтор: сколько до тела. */
const clear = (b, bend, more) => (_, frames) => barClear(b, frames, frames.map((f) => { const { hold } = b.hand('r', f.world); return [hold.y, hold.z]; }), bend, more);

export const moves = {
  // ---------- штанга и EZ-гриф ----------
  // Стоя, хват за внутренние изгибы: кисти почти рядом, ладони чуть внутрь
  'n175': (fig, log) => {
    const b = stand(new Body(fig, { slant: 14 }), STANCE, log), u = hang(0.1, 0.05), way = ezHold(INNER.under, { u, m: square(u, Z), bend: (k) => lerp(15, 130, k) });
    return curls(fig, log, { b, ...way, gear: () => [{ kind: 'ezbar', plates: [10], flip: true }], near: (at, f) => { toThighs(b, log)(at); clear(b, log)(at, f); } });
  },

  // То же с резиной: лента от концов грифа проходит под стопой, которая стоит впереди
  'n173': (fig, log) => {
    const feet = { r: { x: 0.05, z: 0.1, yaw: 4 }, l: { x: 0.14, z: -0.13, yaw: 15 } }, b = stand(new Body(fig, { slant: 14 }), { ...STANCE, feet, hip: 0.862 }, log);
    const u = hang(0.1, 0.05), way = ezHold(INNER.under, { u, m: square(u, Z), bend: (k) => lerp(17, 130, k) });
    const res = curls(fig, log, { b, ...way, gear: () => [{ kind: 'ezbar', plates: [5], flip: true }], near: (at, f) => { toThighs(b, log)(at); clear(b, log)(at, f); } });
    return underOneFoot(res, { x: 0.318, foot: [-0.055, round(b.arch(feet.r))], gap: 0.021 }, log);
  },

  // Грудью на наклонной скамье, руки со штангой висят отвесно
  'n45': (fig, log) => {
    const b = onDesk(drooping(fig), DESK, { over: 0.06, feet: { x: 0.33, yaw: 14, heel: 52, knee: 5 } }, log), u = hang(0.05, 0.02), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 126, k), twist: 90, axis: X, half: 0.185, wrist: 2 }), track: straight, near: clear(b, log),
      gear: () => [{ kind: 'barbell', plates: [10] }, deskGear(DESK)],
    });
  },

  // Лицом вниз на высокой прямой скамье: верх груди за её краем, штанга висит перед ним
  'n452': (fig, log) => {
    const bench = { top: 0.8, width: 0.29, length: 1.22, thick: 0.075 }, edge = -0.06, b = drooping(fig);
    b.neck = { flexion: [-12, -12, -12] };
    faceDown(b, { ...bench, edge }, log);
    const u = hang(0.04, 0), m = square(u, Z);
    return curls(fig, log, {
      b, arm: (k) => ({ u, m, bend: lerp(8, 114, k), twist: 90, axis: X, half: 0.185, wrist: 2 }), track: straight, near: clear(b, log),
      gear: () => [{ kind: 'barbell', plates: [10] }, { kind: 'bench', ...bench, from: round(edge - bench.length), alone: true }],
    });
  },

  // Обратная посадка на скамье Скотта: грудь на скате, локти на крутой стороне, узкий хват сверху
  'n1081': (fig, log) => {
    const pad = { slope: 52, length: 0.25, steep: 80, drop: 0.2, width: 0.56, thick: 0.045 }, lean = 13, b = drooping(fig);
    for (const s of SIDES) Object.assign(b.arm[s], { protraction: 14, elevation: 2 });
    const u = V(-0.02, -Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)).normalize(), way = ezHold(INNER.over, { u, m: square(u, Z), bend: (k) => lerp(14, 118, k), lean, wrist: -8 });
    const { gear, deep } = backwards(b, { pad, top: 0.84, arm: way.arm, press: 0.01, spine: [2, 3, 3, 3, 2], neck: [-7, -7, -7], feet: { x: 0.3, z: 0.22, yaw: 22 }, seat: { tilt: 20, sink: 0.02, width: 0.29, from: -0.17, length: 0.26 } }, log);
    return curls(fig, log, {
      b, ...way, levels: BOTH, gear: () => [{ kind: 'ezbar', plates: [5] }, gear],
      near: (at, frames) => { clear(b, log)(at, frames); log(`локти в крутой стороне: ${frames.filter((_, i) => i % 6 === 0).map((f) => (deep(f.world) * 1000).toFixed(0)).join(' ')} мм`); },
    });
  },
};
