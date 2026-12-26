import * as THREE from 'three';
import { PLATES, SHAFT, plateGeometry } from './free';
import { bodybar } from './lunges3';
import { SIDES, corners, creased, place, type Kit, type Sample, type Side } from './kit';

// Снаряды: сила хвата.

/** Штанга, которая стоит вдоль тела, сбоку от человека: середина и поворот — в tracks.rod (ось грифа — x). Блины спереди и сзади, поэтому при взгляде сбоку не тают. */
export interface SideBar { kind: 'sidebar'; plates: number[] }
/** По блину с прорезями в каждой руке: держат за край у верхней прорези. Середина этого края у правой руки — tracks.plate [x, y, z], слева — отражение. Блин висит отвесно, вдоль тела. */
export interface GripPlates { kind: 'gripplates'; kg: 10 }
/** Два гладких блина вплотную, их держат щипком за верхний край: середина этого края — tracks.pinch [x, y, z]. r — радиус, wide — толщина обоих вместе, kg — вес каждого. */
export interface PinchPlates { kind: 'pinchplates'; kg: number; r: number; wide: number }
/**
 * Кистевой эспандер в правой руке (grip — рукоять в ладони). r — радиус рукоятей, top — от точки хвата до оси пружины, gap — между осями сжатых рукоятей,
 * side — куда отходит вторая рукоять: угол от «прочь из ладони» к кончикам пальцев, °. Угол между рукоятями — tracks.squeeze, радианы.
 */
export interface Gripper { kind: 'gripper'; r: number; top: number; gap: number; side: number }
/** Ролл для предплечий: рукояти по концам стержня (half — половина его длины, r — радиус), посередине катушка радиуса spool, на шнуре длиной cord — блин. Путь и поворот — bar: шнур наматывается, когда верх катушки идёт к человеку. */
export interface WristRoll { kind: 'wristroll'; r: number; spool: number; half: number; cord: number; kg: number }

export const sidebar = (k: Kit, g: SideBar) => bodybar({ ...k, mat: (n) => k.mat(n), badge: (to, geo, draw) => k.badge(to, geo, draw) }, { kind: 'bodybar', plates: g.plates });

/** Блин с прорезями: радиус, толщина, расстояние от середины до края-рукояти и до низа прорези, половина её длины, м. */
const TRI = { r: 0.1625, w: 0.028, flat: 0.153, slot: 0.078, half: 0.058 };
/** Середина края-рукояти над серединой блина. */
const RIM = TRI.flat - TRI.w / 2;

function triPlate(k: Kit, o: THREE.Object3D, kg: number, side?: Side) {
  const b = 0.011, { r, w, flat, slot, half } = TRI, s = new THREE.Shape(), third = (2 * Math.PI) / 3, R = r - b, F = flat - b, a = Math.acos(F / R);
  // круг, срезанный в трёх местах: там рукояти
  for (let i = 0; i < 3; i++) { const top = Math.PI / 2 + i * third; for (let j = 0; j <= 28; j++) { const t = top + a + ((third - 2 * a) * j) / 28, x = R * Math.cos(t), y = R * Math.sin(t); if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); } }
  s.closePath();
  const hole = (pts: [number, number][], turn: number) => { const p = new THREE.Path(); pts.forEach(([x, y], i) => { const X = x * Math.cos(turn) - y * Math.sin(turn), Y = x * Math.sin(turn) + y * Math.cos(turn); if (i) p.lineTo(X, Y); else p.moveTo(X, Y); }); p.closePath(); s.holes.push(p); };
  const hi = flat - w + b, lo = slot - b, q = (hi - lo) / 2, mid = (hi + lo) / 2, e = half + b - q; // прорезь с круглыми концами
  const ring = [...Array.from({ length: 17 }, (_, i) => [e + q * Math.sin((i * Math.PI) / 16), mid + q * Math.cos((i * Math.PI) / 16)] as [number, number]), ...Array.from({ length: 17 }, (_, i) => [-e - q * Math.sin((i * Math.PI) / 16), mid - q * Math.cos((i * Math.PI) / 16)] as [number, number])];
  for (let i = 0; i < 3; i++) hole(ring, i * third);
  hole(Array.from({ length: 40 }, (_, i) => [(SHAFT.sleeveR + 0.006) * Math.cos((i * Math.PI) / 20), (SHAFT.sleeveR + 0.006) * Math.sin((i * Math.PI) / 20)] as [number, number]), 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 4 });
  geo.translate(0, 0, -(w - 2 * b) / 2).rotateY(Math.PI / 2);
  k.add(o, creased(geo), k.mat('plate', side), 0, -RIM, 0);
  // втулка и надпись внизу с обеих сторон
  const steel = new THREE.LatheGeometry([[SHAFT.sleeveR + 0.001, -w / 2 - 0.001], [SHAFT.sleeveR + 0.009, -w / 2 - 0.001], [SHAFT.sleeveR + 0.009, w / 2 + 0.001], [SHAFT.sleeveR + 0.001, w / 2 + 0.001], [SHAFT.sleeveR + 0.001, -w / 2 - 0.001]].map(([x, y]) => new THREE.Vector2(x, y)), 40).rotateZ(Math.PI / 2);
  k.add(o, creased(steel), k.mat('steel', side), 0, -RIM, 0);
  for (const f of SIDES) {
    const face = k.badge(o, new THREE.PlaneGeometry(0.09, 0.045), () => kilos(kg), side);
    face.position.set(f * (w / 2 + 0.0008), -RIM - 0.105, 0);
    face.rotation.y = (f * Math.PI) / 2;
  }
}

export function gripplates(k: Kit, g: GripPlates) {
  Object.assign(k.veil, { from: 0.88, to: 0.99, min: 0.42 });
  for (const side of SIDES) {
    const o = new THREE.Group(), put = ({ at }: Sample) => o.position.set(-side * at.plate[0], at.plate[1], at.plate[2]);
    o.userData.moving = true;
    k.group.add(o);
    triPlate(k, o, g.kg, side);
    k.poses.push(put);
    k.reach.push((s) => { put(s); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(o.position.x + side * 0.014, o.position.y - RIM + TRI.r * Math.cos((i * Math.PI) / 6), o.position.z + TRI.r * Math.sin((i * Math.PI) / 6))); });
  }
}

export function pinchplates(k: Kit, g: PinchPlates) {
  const o = new THREE.Group(), w = g.wide / 2, P = k.mat('plate'), hub = SHAFT.sleeveR, e = 0.005, put = ({ at }: Sample) => o.position.set(at.pinch[0], at.pinch[1], at.pinch[2]);
  o.userData.moving = true;
  k.group.add(o);
  // наружная сторона гладкая, с тонкой канавкой у края; между блинами видна щель
  const half: [number, number][] = [[hub, 0], [g.r - 0.003, 0], [g.r, 0.003], [g.r, w - e], [g.r - e * 0.3, w - e * 0.3], [g.r - e, w], [g.r * 0.62, w], [g.r * 0.615, w - 0.0015], [g.r * 0.6, w - 0.0015], [g.r * 0.595, w], [hub + 0.004, w], [hub, w - 0.004], [hub, 0]];
  for (const s of SIDES) {
    const geo = new THREE.LatheGeometry((s > 0 ? half : [...half].reverse()).map(([y, x]) => new THREE.Vector2(y, s * x)), 72).rotateZ(-Math.PI / 2);
    k.add(o, creased(geo), P, 0, -g.r, 0);
    const face = k.badge(o, new THREE.PlaneGeometry(0.1, 0.05), () => kilos(g.kg));
    face.position.set(s * (w + 0.0008), -g.r * 1.42, 0);
    face.rotation.y = (s * Math.PI) / 2;
  }
  k.poses.push(put);
  k.reach.push((s) => { put(s); return Array.from({ length: 12 }, (_, i) => new THREE.Vector3(o.position.x - w, o.position.y - g.r + g.r * Math.cos((i * Math.PI) / 6), o.position.z + g.r * Math.sin((i * Math.PI) / 6))); });
}

/** Эспандер: две рукояти с насечкой, над ними пружина в три витка. Витки закручиваются вместе с рукоятью. */
export function gripper(k: Kit, g: Gripper) {
  const hand = new THREE.Group(), still = new THREE.Group(), lever = new THREE.Group(), S = k.mat('steel'), R = k.mat('rubber'), wire = 0.0032, coil = 0.0125, a = (g.side * Math.PI) / 180, long = 0.128, from = 0.022;
  hand.userData.moving = lever.userData.moving = true;
  k.group.add(hand);
  // дальше x — вдоль рукоятей от пружины, y — туда, куда отходит вторая рукоять
  still.position.set(-g.top, 0, 0);
  still.rotation.x = a;
  hand.add(still);
  still.add(lever);
  const leg = (o: THREE.Object3D, y: number, s: number) => {
    k.bar(o, k.mat('knurl'), [from, y, 0], [long, y, 0], g.r, 26, g.r * 1.04);
    for (const x of [from, long]) k.bar(o, R, [x - 0.003, y, 0], [x + 0.003, y, 0], g.r * 1.08, 26);
    k.tube(o, S, [[from + 0.004, y, 0], [from - 0.008, y, 0], [0, s * coil, s * wire * 2.1]], wire, 0.008, 12);
  };
  // пружина: ось — поперёк плоскости рукоятей
  const turns = 3, pts = Array.from({ length: 73 }, (_, i) => { const t = i / 72, f = t * turns * 2 * Math.PI + Math.PI / 2; return new THREE.Vector3(coil * Math.cos(f), g.gap / 2 + coil * Math.sin(f), (t - 0.5) * wire * 2.1 * turns); });
  k.add(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, wire, 10), S);
  leg(still, 0, 1);
  leg(lever, g.gap, 1);
  const put = (s: Sample) => { place(hand, -1, s); lever.rotation.z = s.at.squeeze[0]; };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(hand); });
}

export function wristroll(k: Kit, g: WristRoll) {
  const rod = new THREE.Group(), low = new THREE.Group(), S = k.mat('steel'), P = k.mat('plate'), wire = 0.0028, [pr, pw] = PLATES[g.kg];
  rod.userData.moving = low.userData.moving = true;
  k.group.add(rod, low);
  k.rod(rod, S, g.r * 0.8, g.half * 2 - 0.02, 0);
  for (const s of SIDES) {
    k.handle(rod, [s * 0.088, 0, 0], [s * g.half, 0, 0], g.r);
    k.rod(rod, P, g.spool + 0.012, 0.006, s * 0.047, 0, 0, 40); // щёки катушки
    k.rod(rod, S, g.r * 1.15, 0.026, s * 0.066, 0, 0);
  }
  k.rod(rod, P, g.spool - wire, 0.09, 0, 0, 0, 40);
  // метка на щеке: видно, что катушка крутится
  for (const s of SIDES) for (let i = 0; i < 3; i++) k.rod(rod, S, 0.0045, 0.0072, s * 0.047, (g.spool - 0.002) * Math.cos((i * 2 * Math.PI) / 3), (g.spool - 0.002) * Math.sin((i * 2 * Math.PI) / 3), 14);
  // намотанный шнур: виток за витком к середине катушки
  const pitch = wire * 2.1, coils = Array.from({ length: 6 }, (_, i) => { const c = k.add(rod, new THREE.TorusGeometry(g.spool, wire, 8, 48).rotateY(Math.PI / 2), k.mat('cord'), (i - 2) * pitch, 0, 0); c.userData.live = true; return c; });
  const line = k.cable(k.group, undefined, wire), a = new THREE.Vector3(), b = new THREE.Vector3();
  // груз: крюк, штырь с упорным диском и блин на нём
  k.add(low, new THREE.TorusGeometry(0.013, 0.0035, 10, 28), S, 0, -0.013, 0);
  k.bar(low, S, [0, -0.026, 0], [0, -0.115, 0], 0.011, 22);
  k.bar(low, S, [0, -0.115, 0], [0, -0.122, 0], 0.045, 36);
  const disc = k.add(low, plateGeometry(pr, pw), P, 0, -0.115, 0);
  disc.rotation.z = Math.PI / 2;
  k.bar(low, S, [0, -0.114, 0], [0, -0.115 + pw - 0.001, 0], SHAFT.sleeveR + 0.004, 32);
  const put = ({ bar }: Sample) => {
    if (!bar) return;
    const wound = -(bar[2] ?? 0), on = 1.4 + wound / (2 * Math.PI); // витков на катушке
    rod.position.set(0, bar[0], bar[1]);
    rod.rotation.x = bar[2] ?? 0;
    coils.forEach((c, i) => { c.visible = i < on; });
    const x = (Math.min(5, on) - 2.5) * pitch;
    a.set(x, bar[0], bar[1] + g.spool);
    b.set(0, bar[0] - g.cord + g.spool * wound, bar[1] + g.spool);
    line.set(a, b);
    low.position.copy(b);
  };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return [new THREE.Vector3(-g.half, a.y, a.z), new THREE.Vector3(g.half, a.y, a.z), ...Array.from({ length: 8 }, (_, i) => new THREE.Vector3(pr * Math.cos((i * Math.PI) / 4), b.y - 0.122, b.z + pr * Math.sin((i * Math.PI) / 4)))]; });
}

/** Надпись «10 КГ» в одну строку. */
function kilos(kg: number) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 62px Unbounded, Manrope, sans-serif';
  x.fillText(`${kg} КГ`.replace('.', ','), 128, 66);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type GripsGear = SideBar | GripPlates | PinchPlates | Gripper | WristRoll;
export const GRIPS = { sidebar, gripplates, pinchplates, gripper, wristroll };
