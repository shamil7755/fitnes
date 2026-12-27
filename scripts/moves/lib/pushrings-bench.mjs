// Обратные отжимания: ладони на краю сиденья или скамьи за спиной, таз опускается перед самой опорой.
import { Body, SIDES, Y, cm, xyz } from './body.mjs';
import { cycle } from './cycle.mjs';
import { FINGERS, inHand, skin } from './grips-fingers.mjs';
import { dress, openHand, planted } from './hands.mjs';
import { V, lerp, rad } from './kit.mjs';
import { minimize, root } from './solve.mjs';

const UP = 0.2708, FORE = 0.2476; // длины плеча и предплечья
/** Расстояние от плечевого сустава до запястья при таком сгибе локтя, °. */
const span = (bend) => Math.sqrt(UP ** 2 + FORE ** 2 + 2 * UP * FORE * Math.cos(rad(bend)));

/**
 * Пальцы, которые держат край опоры: каждый сгибается, пока его две последние фаланги не лягут на край. p и q — сустав правой кисти и её поворот в мире, fingers — раскрытая ладонь;
 * seat, edge, curl — как у edgeDip, thick — толщина опоры; deep — дальше этого под опору пальцы не заходят, м. Возвращает углы пальцев.
 */
export function edgeFingers(fig, fingers, { p, q }, { seat, edge, thick, curl, deep = 0.03 }, log) {
  const parts = skin(fig, 2), out = structuredClone(fingers), half = thick / 2, said = [];
  const far = (y, z) => { const dy = Math.abs(y - seat + half) - half + edge, dz = z + edge; return Math.hypot(Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dy, dz), 0) - edge; };
  for (const f of FINGERS) {
    const angles = ([a, b]) => ({ ...out, [`${f}_01`]: { ...out[`${f}_01`], flexion: a }, [`${f}_02`]: { flexion: b }, [`${f}_03`]: { flexion: b * 0.5 } });
    const gaps = (x) => { let back = Infinity; const list = [1, 2, 3].map((k) => { let m = Infinity; for (const v of inHand(fig, parts[`${f}_0${k}`], angles(x))) { v.applyQuaternion(q).add(p); m = Math.min(m, far(v.y, v.z)); back = Math.min(back, v.z); } return m * 1000; }); return [...list, (back + deep) * 1000]; };
    const { x } = minimize(curl, (v) => { const [d1, d2, d3, back] = gaps(v); return [Math.min(0, d1 + 1), d2 > 0 ? d2 * 0.3 : d2 + 1, d3 + 1, Math.min(0, back), (v[0] - curl[0]) * 0.06, (v[1] - curl[1]) * 0.06]; }, curl.map((c) => [c - 24, c + 24]), { h: 0.2, iters: 40 });
    Object.assign(out, Object.fromEntries([1, 2, 3].map((k) => [`${f}_0${k}`, angles(x)[`${f}_0${k}`]])));
    said.push(`${f} ${x.map((v) => v.toFixed(0)).join('/')}° (${gaps(x).slice(0, 3).map((v) => v.toFixed(0)).join(' ')} мм)`);
  }
  log?.(`пальцы на краю: ${said.join(', ')}`);
  return out;
}

/**
 * seat — высота опоры, edge — радиус скругления её переднего края; край стоит в z = 0, сама опора — позади. x — ладонь от середины, tip — на сколько ° кисть наклонена вперёд через край,
 * thick — толщина опоры: пальцы держат её край спереди, curl — [основание, середина]: с какого сгиба пальцев начинать подбор. legs(тело) → { z(y), put() }: где таз вдоль z на высоте y и как поставить правую ногу.
 * [внизу, вверху]: lean — наклон корпуса, up — подъём лопаток, neck — шея. top — сгиб локтей вверху, °; low — { bend } сгиб внизу или { drop } — на сколько плечевой сустав ниже локтя, м (минус — выше).
 */
export function edgeDip(fig, log, { seat, edge = 0.024, x = 0.2, tip = 24, thick = 0.075, curl = [42, 28], legs, lean = [0, -12], up = [5, -8], neck = [-1, 4], spine = [1, 1, 1, 0, 0], top = 9, low = { bend: 92 }, pole = V(-0.12, 0.1, -1), rhythm, levels, gear }) {
  const b = new Body(fig), H = openHand(fig, { spread: 1 }, log), a = rad(tip), n = V(0, Math.cos(a), Math.sin(a)), ahead = V(0, -Math.sin(a), Math.cos(a)), q = H.turn(n, ahead.clone().add(V(-0.1, 0, 0)));
  // основание ладони лежит на скруглённом крае, кисть наклонена вперёд, пальцы держат край спереди
  const p = V(-x, seat - edge, -edge).addScaledVector(n, edge - 0.004 + H.lift).addScaledVector(ahead, -0.045), L = legs(b);
  dress(b, { fingers: edgeFingers(fig, H.fingers, { p, q }, { seat, edge, thick, curl }, log) });
  b.spine = { flexion: spine };
  let r, leg;
  const trunk = (y, u) => {
    b.pitch = lerp(...lean, u); b.neck = { flexion: lerp(...neck, u) };
    for (const s of SIDES) b.arm[s].elevation = lerp(...up, u);
    b.hipsAt(V(0, y, L.z(y)));
    leg = L.put();
  };
  const body = (y, u) => { trunk(y, u); r = planted(b, 'r', { p, q, pole, lim: { deviation: [-20, 20] } }); b.mirror('r'); };
  const reach = (want, u, y0) => { // высота таза, при которой рука согнута на заданный угол
    let y = y0;
    trunk(y, u); b.aimAt('r', p, pole, -76);
    for (let i = 0; i < 4; i++) y = root((v) => { body(v, u); return b.joint('upper_arm_r').distanceTo(p) - want; }, y, y + 0.01, 1e-4, 8);
    return y;
  };
  const high = reach(span(top), 1, seat);
  let deep = reach(span(low.bend ?? 95), 0, seat - 0.19);
  if (low.drop !== undefined) for (let i = 0; i < 12; i++) { body(deep, 0); const h = b.hand('r'); deep += (h.elbow.y - low.drop - h.shoulder.y) * 0.7; }
  const tell = (name, y, u) => { body(y, u); const h = b.hand('r'), c = h.shoulder.clone().sub(h.elbow), f = h.wrist.clone().sub(h.elbow); log(`${name}: таз ${xyz(b.hips())}, плечо ${xyz(h.shoulder)}, локоть ${xyz(h.elbow)} (сгиб ${(180 - c.angleTo(f) * 57.3).toFixed(0)}°, плечо выше локтя на ${cm(c.y)}), запястье ${xyz(h.wrist)}, колено ${leg.knee.toFixed(0)}°, не достаёт ${leg.miss.toFixed(1)}, ошибка ${r.error.toFixed(1)}, кисть довёрнута на ${r.tilt.toFixed(0)}°\n     ${b.text()}`); };
  tell('наверху', high, 1); tell('внизу', deep, 0);
  return cycle(b, log, { rhythm, levels, gear, pose: (u) => { body(lerp(deep, high, u), u); return {}; } });
}

/** Прямые ноги: пятки стоят в z на опоре высотой y, таз ходит вокруг них дугой. up — наклон стоп к опоре, °; bend — сгиб коленей, °. */
export const onHeels = ({ x = 0.1, z, y = 0, yaw = 6, up = 76, long = 0.8192 }) => (b) => {
  const heel = b.heelOn('r', { x, z, y, yaw, up });
  return { z: (h) => heel.p.z - Math.sqrt(long ** 2 - (heel.p.y - h) ** 2 - (x - 0.087) ** 2), put: () => b.legTo('r', { ...heel, pole: Y }) };
};
/** Колени согнуты, стопы целиком на полу; hips(y) — где таз вдоль z. */
export const onSoles = (feet, hips) => (b) => ({ z: hips, put: () => b.step('r', feet) });
