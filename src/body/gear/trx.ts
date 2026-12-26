import * as THREE from 'three';
import { place, SIDES, type Kit, type Sample, type Side } from './kit';

// Снаряды: петли и низкая перекладина для горизонтальных подтягиваний.

/**
 * Подвесные петли: две стропы от одного крепления, на концах — рукояти. Висят на своей раме: мачта, вынос над креплением и опора на полу,
 * всё стоит с одной стороны от крепления и не закрывает человека.
 *
 * anchor — крепление под выносом: [высота, z]; x всегда 0.
 * mast — z мачты: ставьте её туда, куда человек не смотрит боком, — перед ним, за креплением.
 * base — опора на полу: два полоза от base[0] до base[1] вдоль z; half — каждый от середины. Человек стоит или лежит между ними.
 * main — общая стропа от крепления до кольца, где петли расходятся, м. Дальше каждая идёт прямо к своей рукояти.
 * yoke — высота треугольника из лямок над рукоятью, м (по умолчанию 0.2); r — радиус рукояти (0.016).
 * track — рукояти берутся не из рук (grip, gripL), а из tracks.strapR и tracks.strapL: семь чисел, левая записана как отражённая правая (как gripL).
 *         Нужно, когда в петлях стопы или свободные рукояти.
 *
 * Длину строп снаряд не проверяет: он тянет их от кольца к рукоятям в каждом кадре. Чтобы они не «растягивались», рукояти надо вести
 * через strapLine() из scripts/moves/lib/trx.mjs с теми же anchor и main.
 */
export interface Straps { kind: 'straps'; anchor: [number, number]; mast: number; base: [number, number]; half: number; main: number; yoke?: number; r?: number; track?: boolean }
/**
 * Низкая перекладина: height — ось, z — её место, half — стойка от середины, r — радиус.
 * hooks — вместо трубы на стойках крюки, на которых лежит гриф: сам он — отдельный снаряд barbell. Стойки тогда на 7 см ближе к голове (−z).
 */
export interface LowBar { kind: 'lowbar'; height: number; z: number; half: number; r: number; hooks?: boolean }

const POST = 0.07, WEB = 0.03, HALF = 0.066;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0);

/** Плоская лента между точками; flat — куда смотрит её ширина. */
function ribbon(k: Kit, w: number, t: number, side?: Side) {
  const o = k.add(k.group, new THREE.BoxGeometry(w, 1, t), k.mat('cord', side)), x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
  o.userData.live = true;
  o.scale.setScalar(0); // как у троса: пока не натянута, в кадр не вписывается
  return (a: THREE.Vector3, b: THREE.Vector3, flat: THREE.Vector3) => {
    y.copy(b).sub(a);
    o.scale.set(1, y.length(), 1);
    y.normalize();
    x.copy(flat).addScaledVector(y, -flat.dot(y)).normalize();
    z.copy(x).cross(y);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    o.position.copy(a).add(b).multiplyScalar(0.5);
  };
}

function frame(k: Kit, g: Straps) {
  const { group, box, beam, bar, feet, mat } = k, F = mat('frame'), R = mat('rubber'), S = mat('steel');
  const [ay, az] = g.anchor, d = Math.sign(az - g.mast) || -1, y = ay + 0.085, tip = az + d * 0.09, tail = g.mast - d * 0.05, w = g.half;
  // мачта, вынос с заглушками и косынка под ним
  box(group, F, POST, y, POST, 0, y / 2 + 0.03, g.mast);
  box(group, F, 0.06, POST, Math.abs(tip - tail), 0, y, (tip + tail) / 2);
  for (const z of [tip, tail]) box(group, R, 0.066, POST + 0.006, 0.014, 0, y, z, 0.006);
  const out = Math.min(0.34, Math.abs(az - g.mast) * 0.7);
  beam(group, F, [0, y - out - 0.05, g.mast + d * 0.02], [0, y - 0.03, g.mast + d * out], 0.045, 0.05);
  // опора: поперечина под мачтой, два полоза и подкосы к мачте
  box(group, F, w * 2, 0.055, POST, 0, 0.034, g.mast);
  for (const s of SIDES) {
    box(group, F, POST, 0.055, g.base[1] - g.base[0], s * w, 0.034, (g.base[0] + g.base[1]) / 2);
    feet(group, [[s * w, 0, g.base[0]], [s * w, 0, g.base[1]]], 0.084, 0.05);
    beam(group, F, [s * (w - 0.05), 0.06, g.mast], [s * 0.02, Math.min(0.62, w * 1.1), g.mast], 0.04, 0.045);
  }
  // проушина и карабин, на котором висят петли
  box(group, S, 0.034, 0.008, 0.07, 0, y - POST / 2 - 0.003, az, 0.003);
  const loop = (r: number, t: number, cy: number, turn: number) => { const o = k.add(group, new THREE.TorusGeometry(r, t, 12, 32), S, 0, cy, az); o.rotation.y = turn; };
  loop(0.016, 0.005, ay + 0.036, Math.PI / 2);
  loop(0.02, 0.0045, ay + 0.012, 0);
  bar(group, S, [0, ay + 0.052, az], [0, ay + 0.03 + 0.024, az], 0.012, 16);
}

export function straps(k: Kit, g: Straps) {
  frame(k, g);
  const { mat, rod } = k, r = g.r ?? 0.016, yoke = g.yoke ?? 0.2, A = V(0, g.anchor[0], g.anchor[1]);
  const main = ribbon(k, 0.036, 0.007), ring = new THREE.Group();
  k.group.add(ring);
  ring.userData.moving = true;
  // узел, где стропа делится на две: пластина и кольцо
  k.box(ring, mat('rubber'), 0.046, 0.05, 0.02, 0, 0.012, 0, 0.008);
  k.add(ring, new THREE.TorusGeometry(0.018, 0.0045, 12, 28), mat('steel'), 0, -0.016, 0);

  const hands = SIDES.map((s) => {
    const o = new THREE.Group(), M = mat('rubber'), buckle = new THREE.Group(), knot = new THREE.Group();
    for (const e of [o, buckle, knot]) { e.userData.moving = true; k.group.add(e); }
    // рукоять: мягкая трубка, по краям буртики, из них выходят лямки
    rod(o, M, r, HALF * 2 - 0.01, 0);
    for (const e of SIDES) { rod(o, M, r * 1.32, 0.007, e * (HALF - 0.006)); rod(o, mat('steel'), r * 0.8, 0.012, e * (HALF + 0.003)); }
    // пряжка, которой меняют длину, и прошивка над треугольником
    k.box(buckle, mat('steel'), 0.04, 0.034, 0.016, 0, 0, 0, 0.005);
    k.box(buckle, M, 0.026, 0.05, 0.011, 0, -0.036, 0.006, 0.004);
    k.box(knot, M, 0.036, 0.034, 0.014, 0, 0, 0, 0.005);
    return { s, o, buckle, knot, line: ribbon(k, WEB, 0.006), webs: SIDES.map((e) => ({ e, set: ribbon(k, WEB * 0.86, 0.004) })) };
  });

  const put = (o: THREE.Object3D, s: Side, at: Sample) => {
    const v = at.at[s < 0 ? 'strapR' : 'strapL'];
    if (!g.track) return place(o, s, at);
    if (!v) return;
    const q = new THREE.Quaternion(v[3], v[4], v[5], v[6]);
    place(o, s, { at: {}, grip: { p: V(v[0], v[1], v[2]), q }, gripL: { p: V(v[0], v[1], v[2]), q } });
  };
  /** Поставить деталь в точку p: её ось y — вдоль d, ширина — вдоль flat. */
  const m = new THREE.Matrix4(), stand = (o: THREE.Object3D, p: THREE.Vector3, d: THREE.Vector3, flat: THREE.Vector3) => {
    const x = flat.clone().addScaledVector(d, -flat.dot(d)).normalize();
    o.position.copy(p);
    o.quaternion.setFromRotationMatrix(m.makeBasis(x, d, x.clone().cross(d)));
  };
  k.poses.push((sample) => {
    for (const h of hands) put(h.o, h.s, sample);
    const mid = hands[0].o.position.clone().add(hands[1].o.position).multiplyScalar(0.5), up = A.clone().sub(mid).normalize(), R = A.clone().addScaledVector(up, -g.main);
    main(R, A, X);
    stand(ring, R, up, X);
    for (const h of hands) {
      const p = h.o.position, d = R.clone().sub(p).normalize(), top = p.clone().addScaledVector(d, yoke), axis = X.clone().applyQuaternion(h.o.quaternion);
      // лента чуть развёрнута: её видно и спереди, и сбоку
      const flat = X.clone().add(d.clone().cross(X).multiplyScalar(-h.s * 0.8)), across = axis.clone().cross(d).normalize();
      h.line(top, R.clone().addScaledVector(d, -0.02), flat);
      stand(h.buckle, top.clone().lerp(R, 0.42), d, flat);
      stand(h.knot, top, d, flat);
      for (const w of h.webs) {
        // пара лямок сходится к прошивке; та, что ближе к одному краю ленты, туда и приходит
        const end = p.clone().addScaledVector(axis, w.e * (HALF + 0.005));
        w.set(end, top.clone().addScaledVector(axis, w.e * 0.006), across);
      }
    }
  });
  k.reach.push((sample) => hands.flatMap((h) => { put(h.o, h.s, sample); return [h.o.position.clone()]; }));
}

export function lowbar(k: Kit, g: LowBar) {
  const { group, box, bar, beam, feet, mat } = k, h = g.height, top = h + (g.hooks ? 0.12 : 0.075), z = g.z - (g.hooks ? 0.07 : 0);
  for (const s of SIDES) {
    const F = mat('frame', s), R = mat('rubber', s), x = s * g.half;
    box(group, F, POST, top, POST, x, top / 2 + 0.01, z);
    box(group, R, POST + 0.006, 0.02, POST + 0.006, x, top + 0.014, z, 0.008);
    // полоз вдоль тела, подкосы к стойке
    box(group, F, POST, 0.055, 0.86, x, 0.034, z);
    feet(group, [[x, 0, z - 0.42], [x, 0, z + 0.42]], 0.084, 0.05, s);
    for (const e of SIDES) beam(group, F, [x, 0.05, z + e * 0.3], [x, 0.36, z + e * 0.02], 0.04, 0.04);
    if (g.hooks) { // полка и бортик, чтобы гриф не скатился
      box(group, R, 0.05, 0.022, 0.085, x, h - g.r - 0.011, g.z, 0.006);
      box(group, F, 0.05, 0.07, 0.014, x, h - 0.002, g.z + 0.042, 0.006);
    } else {
      bar(group, F, [x - 0.045, h, z], [x + 0.045, h, z], g.r * 1.9, 28);
      bar(group, R, [x - 0.047, h, z], [x - 0.05, h, z], g.r * 1.5, 24);
    }
  }
  if (g.hooks) k.reach.push(() => SIDES.map((s) => V(s * 0.92, h, g.z))); // концы грифа тоже помещаются в кадр
  else bar(group, mat('steel'), [-g.half, h, z], [g.half, h, z], g.r, 28);
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type TrxGear = Straps | LowBar;
export const TRX = { straps, lowbar };
