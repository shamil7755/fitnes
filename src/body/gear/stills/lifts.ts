import * as THREE from 'three';
import { corners, creased, SIDES, type Kit, type Sample } from '../kit';

// Снаряды для картинок рывков, толчков и гирь: гиря, цепи на грифе, плинты с резиной, каменный шар.

/** Гиря: track — имя пути в tracks: середина рукояти и поворот (ось рукояти — x, шар — по −y). */
interface StillBell { kind: 'stillbell'; kg: number; track?: string }
/** Вес → радиус шара, его середина под рукоятью, дно под рукоятью, радиус рукояти, половина ширины дужки, м. Те же числа — в scripts/moves/lib/still-lifts.mjs. */
const BELLS: Record<number, { ball: number; drop: number; low: number; r: number; half: number }> = {
  12: { ball: 0.09, drop: 0.162, low: 0.243, r: 0.0165, half: 0.086 },
  16: { ball: 0.099, drop: 0.172, low: 0.261, r: 0.0165, half: 0.088 },
};

function stillbell(k: Kit, g: StillBell) {
  const { ball, drop, low, r, half } = BELLS[g.kg], flat = low - drop, a = Math.acos(flat / ball), N = 40, o = new THREE.Group();
  o.userData.moving = true;
  k.group.add(o);
  const profile = [new THREE.Vector2(0.0001, -flat), new THREE.Vector2(ball * Math.sin(a) - 0.004, -flat)];
  for (let i = 0; i <= N; i++) { const t = a + 0.05 + ((Math.PI - a - 0.05) * i) / N; profile.push(new THREE.Vector2(Math.max(0.0001, ball * Math.sin(t)), -ball * Math.cos(t))); }
  k.add(o, creased(new THREE.LatheGeometry(profile, 64)), k.mat('plate'), 0, -drop, 0);
  // дужка сужается к шару, концы уходят в него
  const foot = ball * 0.66, y = -drop + Math.sqrt(ball * ball - foot * foot) - 0.014, d = new THREE.Vector3(half - foot, -y, 0).normalize();
  k.tube(o, k.mat('knurl'), [[-foot, y, 0], [-half, 0, 0], [half, 0, 0], [foot, y, 0]], r, 0.03, 22);
  for (const s of SIDES) k.bar(o, k.mat('knurl'), [s * (foot + d.x * 0.004), y + d.y * 0.004, 0], [s * (foot + d.x * 0.03), y + d.y * 0.03, 0], r + 0.009, 28, r + 0.0008);
  for (const s of SIDES) {
    const face = k.badge(o, new THREE.SphereGeometry(ball + 0.0006, 24, 16, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.62, 1.24), () => weight(g.kg));
    face.position.set(0, -drop, 0);
    face.rotation.y = s > 0 ? 0 : Math.PI;
  }
  const put = ({ at }: Sample) => { const b = at[g.track ?? 'bell']; o.position.set(b[0], b[1], b[2]); o.quaternion.set(b[3], b[4], b[5], b[6]); };
  k.poses.push(put);
  k.reach.push((s) => { put(s); return corners(o); });
}

/** Надпись на гире: вес и «кг». */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.42}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), S / 2, S * 0.43);
  x.font = `700 ${S * 0.17}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', S / 2, S * 0.75);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Цепи, перекинутые через концы грифа: y, z — его ось, x — места цепей от середины. Концы свисают и ложатся на пол кучкой. */
interface StillChains { kind: 'stillchains'; y: number; z: number; x: number[]; r: number }
function stillchains(k: Kit, g: StillChains) {
  const M = k.mat('steel'), wire = 0.0055, L = 0.042, W = 0.017, step = L - 2 * wire - 0.001; // звено: внутренний шаг
  const link = (p: THREE.Vector3, d: THREE.Vector3, turned: boolean) => {
    const pts: THREE.Vector3[] = [], a = L / 2 - W / 2;
    for (let i = 0; i < 24; i++) { const t = (i / 24) * 2 * Math.PI, c = Math.cos(t) * (W / 2 - wire * 0.2), s = Math.sin(t) * (W / 2 - wire * 0.2); pts.push(new THREE.Vector3(c, s + Math.sign(s) * a, 0)); }
    const o = k.add(k.group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 36, wire, 8, true), M);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (turned ? Math.PI / 2 : 0) + Math.PI / 4));
    o.position.copy(p);
  };
  /** Звенья вдоль пути. */
  const chain = (path: THREE.Vector3[]) => { const c = new THREE.CatmullRomCurve3(path, false, 'centripetal'), n = Math.floor(c.getLength() / step); c.arcLengthDivisions = 400; c.updateArcLengths(); for (let i = 0; i <= n; i++) link(c.getPointAt(i / n), c.getTangentAt(i / n), i % 2 > 0); };
  const up = g.r + wire + 0.006, floor = W / 2 + 0.001;
  for (const s of SIDES) for (const x0 of g.x) {
    const x = s * x0, P = (dx: number, y: number, z: number) => new THREE.Vector3(x + s * dx, y, g.z + z);
    const over = [P(0, g.y, up), P(0, g.y + up * 0.72, up * 0.72), P(0, g.y + up, 0), P(0, g.y + up * 0.72, -up * 0.72), P(0, g.y, -up)];
    const heap = (e: number) => [P(0, 0.1, e * up), P(0.004, 0.03, e * (up + 0.006)), P(0.012, floor, e * (up + 0.035)), P(0.045, floor, e * (up + 0.085)), P(0.02, floor, e * (up + 0.13)), P(-0.03, floor, e * (up + 0.11)), P(-0.05, floor, e * (up + 0.06))];
    chain([...heap(1).reverse(), P(0, g.y * 0.5, up), ...over, P(0, g.y * 0.5, -up), ...heap(-1)]);
  }
}

/** Плинты под блинами и резиновые петли от грифа к тяжёлым гантелям на полу. y, z — ось грифа, disc — радиус блина. */
interface StillPlinths { kind: 'stillplinths'; y: number; z: number; disc: number; x: number; band: number }
function stillplinths(k: Kit, g: StillPlinths) {
  const top = g.y - g.disc;
  for (const s of SIDES) {
    // тумба: деревянные щиты, сверху резиновый мат
    const n = 2, h = (top - 0.02) / n;
    for (let i = 0; i < n; i++) k.box(k.group, k.mat('frame'), 0.36, h - 0.006, 0.56, s * g.x, h * (i + 0.5), g.z, 0.012);
    k.box(k.group, k.mat('rubber'), 0.37, 0.022, 0.57, s * g.x, top - 0.011, g.z, 0.006);
    // гантель поперёк петли: лента обхватывает её рукоять и гриф
    const x = s * g.band, R = 0.076, len = 0.097, half = 0.064, r = 0.0165, bar = 0.014, t = 0.004, w = 0.03;
    k.rod(k.group, k.mat('knurl'), r, half * 2, x, R, g.z);
    for (const e of SIDES) { const m = k.rod(k.group, k.mat('plate'), R / Math.cos(Math.PI / 6), len, x + e * (half + len / 2), R, g.z, 6); m.rotation.x = Math.PI / 6; }
    const path = new THREE.Shape(), a = bar + t, b = r + t, d = g.y - R, tilt = Math.asin((b - a) / d);
    path.absarc(0, d, a, -tilt, Math.PI + tilt, false); path.absarc(0, 0, b, Math.PI + tilt, 2 * Math.PI - tilt, false); path.closePath();
    const hole = new THREE.Path(); hole.absarc(0, d, bar, -tilt, Math.PI + tilt, false); hole.absarc(0, 0, r, Math.PI + tilt, 2 * Math.PI - tilt, false); hole.closePath();
    path.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(path, { depth: w, bevelEnabled: false, curveSegments: 20 });
    geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2);
    k.add(k.group, geo, k.mat('cord'), x, R, g.z);
  }
}

/** Каменный шар: c — середина, r — радиус. Поверхность чуть неровная. */
interface StillStone { kind: 'stillstone'; c: [number, number, number]; r: number }
function stillstone(k: Kit, g: StillStone) {
  const geo = new THREE.IcosahedronGeometry(g.r, 48), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const [x, y, z] = v.clone().multiplyScalar(1 / g.r).toArray(), w = Math.sin(x * 9 + y * 5) * Math.sin(y * 11 - z * 4) * Math.sin(z * 8 + x * 6) + 0.5 * Math.sin(x * 23 + z * 17) * Math.sin(y * 21 + 1);
    v.multiplyScalar(1 + w * 0.004);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  k.add(k.group, geo, k.mat('plate'), ...g.c);
}

export const GEAR = { stillbell, stillchains, stillplinths, stillstone };
