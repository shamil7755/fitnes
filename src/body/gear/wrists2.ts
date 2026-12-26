import * as THREE from 'three';
import { SIDES, type Kit, type Sample } from './kit';
import { column, hands, type Column } from './cable';

// Снаряды: предплечья, часть вторая.

/** Изогнутая рукоять на тросе: волна [от середины, насколько отклонена], м. Кисти стоят на внешних скосах, большие пальцы чуть дальше мизинцев. */
const WAVE: [number, number][] = [[0.045, 0], [0.16, -0.0275], [0.27, 0], [0.315, 0]];
/** Блочная стойка (как column), на тросе — изогнутая рукоять. wave — насколько она отклонена от середины там, где её держат, м. */
export interface EzColumn extends Omit<Column, 'kind' | 'hold' | 'width' | 'half' | 'cuff'> { kind: 'ezcolumn'; wave: number }

export function ezcolumn(k: Kit, g: EzColumn) {
  const { rod, mat } = k, own: Kit = { ...k, poses: [], reach: [] }, had = new Set(k.group.children);
  column(own, { ...g, kind: 'column', hold: 'bar', width: 0.5 });
  // от прямой рукояти остаются вертлюг посередине, скоба и карабин: первые пять деталей — сам гриф, насечка и наконечники
  const swivel = k.group.children.find((o) => !had.has(o) && o.userData.moving)!;
  for (const o of swivel.children.slice(0, 5)) { (o as THREE.Mesh).geometry.dispose(); swivel.remove(o); }
  const o = new THREE.Group(), [last] = WAVE.at(-1)!;
  o.userData.moving = true;
  k.group.add(o);
  k.tube(o, mat('steel'), [...WAVE].reverse().map(([x, y]) => [-x, y, 0] as const).concat(WAVE.map(([x, y]) => [x, y, 0] as const)), g.r, 0.03, 28);
  for (const s of SIDES) {
    const [[x0, y0], [x1, y1]] = [WAVE[1], WAVE[2]], at = (f: number) => [s * (x0 + (x1 - x0) * f), y0 + (y1 - y0) * f, 0] as const;
    k.bar(o, mat('knurl'), at(0.1), at(0.9), g.r + 0.0004, 28);
    rod(o, mat('rubber'), g.r * 1.45, 0.016, s * (last + 0.004));
  }
  const X = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4();
  /** Поставить волну по кистям; возвращает середину рукояти. */
  const put = (s: Sample) => {
    const [a, b] = hands(s);
    y.copy(a.d).setX(0).normalize().negate(); // мизинец — на той стороне, куда уходит волна
    o.position.copy(a.p).add(b.p).multiplyScalar(0.5).addScaledVector(y, -g.wave);
    o.quaternion.setFromRotationMatrix(m.makeBasis(X, y, z.crossVectors(X, y)));
    return o.position;
  };
  k.poses.push((s) => {
    const p = put(s).clone(), { q } = s.grip!;
    for (const f of own.poses) f({ ...s, grip: { p, q }, gripL: undefined }); // трос тянет за середину
  });
  k.reach.push((s) => { const p = put(s); return SIDES.map((e) => new THREE.Vector3(e * (last + 0.02), p.y, p.z)); });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type Wrists2Gear = EzColumn;
export const WRISTS2 = { ezcolumn };
