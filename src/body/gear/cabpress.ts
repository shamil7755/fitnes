import * as THREE from 'three';
import { clip, hands } from './cable';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: грудь на блоках.

/**
 * Кроссовер, у которого каретки стоят на разной высоте: at — середина между башнями [x, z], turn — поворот всей рамы, °; side — от середины до роликов.
 * Дальше парами [справа, слева]: y — высота роликов, rope — самая короткая длина троса до рукояти (null — рукоять свободна и висит под роликом), picked — сколько плиток на штыре.
 * r — радиус рукояти. rail — отвесная ручка на левой башне для свободной руки: высота, половина длины, вылет от стойки и радиус.
 */
export interface CabDuo { kind: 'cabduo'; at: [number, number]; turn: number; side: number; y: [number, number]; r: number; rope: [number | null, number | null]; picked: [number, number]; rail?: { y: number; half: number; out: number; r: number } }
/**
 * Трубчатый эспандер вокруг стойки за спиной. track — имя пути правой половины: count точек от стропы до середины позади стойки, по две в tracks.<track>0, 1, …; слева — отражение.
 * r — радиус трубки, rest — длина половины в покое, grip — радиус рукояти.
 */
export interface CabTube { kind: 'cabtube'; track: string; count: number; r: number; rest: number; grip: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const POST = 0.07, WHEEL = 0.045, TOP = 2.22;
/** Середина рукояти на столько ближе к мизинцу, чем точка хвата; от точки хвата до конца троса — как у рукояти кроссовера. */
const OFF = 0.009, HOOK = 0.262;

export function cabduo(k: Kit, g: CabDuo) {
  const { box, bar, beam, tube, handle, knob, feet, mat } = k, home = new THREE.Group(), px = g.side;
  Object.assign(k.veil, { from: 0.8, to: 0.96, min: 0.2 });
  home.position.set(g.at[0], 0, g.at[1]);
  home.rotation.y = (g.turn * Math.PI) / 180;
  k.group.add(home);
  home.updateMatrixWorld(true);
  const back = home.matrixWorld.clone().invert();
  const xi = px + 0.075, xo = xi + 0.34, xs = (xi + xo) / 2;
  const towers = SIDES.map((s, i) => {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s), P = mat('plate', s), py = g.y[i], brace = Math.min(0.3, py - 0.115), free = g.rope[i] === null;
    for (const x of [xi, xo]) {
      box(home, F, POST, TOP, POST, s * x, TOP / 2, 0);
      box(home, F, 0.06, 0.05, 0.84, s * x, 0.032, 0.04);
      feet(home, [[s * x, 0, -0.375], [s * x, 0, 0.455]], 0.072, 0.045, s);
      for (const e of SIDES) beam(home, F, [s * x, 0.05, e * 0.27], [s * x, brace, e * 0.02], 0.035, 0.035);
    }
    box(home, F, xo - xi, 0.05, 0.06, s * xs, 0.034, 0);
    box(home, F, xo - xi + POST + 0.16, 0.12, 0.1, s * (xs - 0.08), TOP + 0.03, 0);
    const pack = k.stack(home, { x: s * xs, z: 0, base: 0.13, width: 0.25, depth: 0.11, count: 15, picked: g.picked[i], height: TOP - 0.02, side: s });
    for (let y = 0.45; y < TOP - 0.12; y += 0.1) if (Math.abs(y - py) > 0.09) bar(home, R, [s * xi, y, POST / 2 - 0.001], [s * xi, y, POST / 2 + 0.0008], 0.0075, 14);
    // каретка с фиксатором и поворотный ролик
    box(home, P, 0.094, 0.15, 0.094, s * xi, py, 0, 0.01);
    knob(home, [s * xi, py + 0.035, 0.047], [s * xi, py + 0.035, 0.085], 0.024, s);
    for (const e of SIDES) box(home, F, 0.06, 0.012, 0.045, s * (px + 0.015), py + e * 0.062, 0, 0.004);
    const swivel = new THREE.Group();
    swivel.position.set(s * px, py, 0);
    if (!free) swivel.userData.moving = true;
    home.add(swivel);
    for (const e of SIDES) { box(swivel, F, 0.005, 0.12, 0.034, e * 0.0165, 0, 0.012, 0.002); box(swivel, F, 0.005, 0.05, 0.05, e * 0.0165, 0, 0.032, 0.002); }
    k.pulley(swivel, [0, 0, WHEEL], 'x', WHEEL, s, false);
    bar(swivel, S, [-0.022, 0, WHEEL], [0.022, 0, WHEEL], 0.008, 16);
    k.still(home, [s * px, py, 0], [s * px, TOP - 0.02, 0], s);
    const rf = 0.032, top = pack.top.y + 0.02;
    k.pulley(pack.up, [0, top, 0], 'z', rf, s);
    // рукоять: стальная скоба, резиновая накладка, карабин и шарик-упор
    const hand = new THREE.Group(), grip = new THREE.Group();
    if (!free) hand.userData.moving = true;
    home.add(hand);
    hand.add(grip);
    grip.position.x = OFF;
    handle(grip, [-0.056, 0, 0], [0.056, 0, 0], g.r, s);
    tube(grip, S, [[-0.07, -0.006, 0], [-0.07, 0.085, 0], [0, 0.205, 0], [0.07, 0.085, 0], [0.07, -0.006, 0]], 0.0052, 0.03, 12);
    bar(grip, S, [-0.074, 0, 0], [0.074, 0, 0], 0.0062, 14);
    clip({ ...k, mat: (n) => k.mat(n, s) }, grip, 0.189);
    if (free) {
      // рукоять висит под роликом, груз лежит на упоре
      const y = py - WHEEL - 0.03, z = 2 * WHEEL;
      hand.position.set(s * px - OFF, y - HOOK, z);
      k.still(home, [s * px, py, z], [s * px, y, z], s);
      pack.lift(0);
      for (const e of SIDES) k.still(home, [s * xs + e * rf, top, 0], [s * xs + e * rf, TOP - 0.02, 0], s);
      return null;
    }
    return { s, py, swivel, pack, top, rf, drops: [k.cable(home, s), k.cable(home, s)], hand, rope: k.cable(home, s) };
  });
  box(home, mat('frame'), xi * 2, 0.07, 0.07, 0, TOP + 0.03, 0);
  const pull: P3[] = [[-0.62, TOP + 0.02, 0.03], [-0.56, TOP - 0.02, 0.17], [0.56, TOP - 0.02, 0.17], [0.62, TOP + 0.02, 0.03]];
  tube(home, mat('steel'), pull, 0.0155, 0.07);
  for (const s of SIDES) { bar(home, mat('rubber'), [s * 0.3, TOP - 0.02, 0.17], [s * 0.48, TOP - 0.02, 0.17], 0.0185, 28); beam(home, mat('frame'), [s * 0.14, TOP + 0.02, 0.03], [s * 0.14, TOP - 0.012, 0.165], 0.03, 0.012, 0.004); }
  if (g.rail) {
    // отвесная ручка на передней грани внутренней стойки: две лапы и накладка, как на рукоятях
    const { y, half, out, r } = g.rail, z = POST / 2 + out, S = mat('steel', 1);
    tube(home, S, [[xi, y - half - 0.03, POST / 2 - 0.005], [xi, y - half - 0.03, z], [xi, y + half + 0.03, z], [xi, y + half + 0.03, POST / 2 - 0.005]], r * 0.8, 0.03, 16);
    bar(home, mat('rubber', 1), [xi, y - half, z], [xi, y + half, z], r, 28);
    for (const e of SIDES) box(home, mat('plate', 1), 0.05, 0.05, 0.008, xi, y + e * (half + 0.03), POST / 2 + 0.003, 0.003);
  }

  const x = V(), y = V(), z = V(), end = V(), from = V(), h = V(), d = V(), p = V(), m = new THREE.Matrix4();
  k.poses.push((sample) => {
    if (!sample.grip) return;
    const held = hands(sample);
    towers.forEach((o, i) => {
      if (!o) return;
      from.set(o.s * px, o.py, 0);
      p.copy(held[i].p).applyMatrix4(back);
      x.copy(held[i].d).transformDirection(back);
      y.copy(from).sub(p);
      y.addScaledVector(x, -y.dot(x)).normalize();
      o.hand.position.copy(p);
      o.hand.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z.crossVectors(x, y)));
      end.copy(p).addScaledVector(x, OFF).addScaledVector(y, HOOK);
      h.copy(end).sub(from).setY(0).normalize();
      o.swivel.rotation.y = Math.atan2(h.x, h.z);
      const c = from.clone().addScaledVector(h, WHEEL), out = c.clone();
      for (let n = 0; n < 4; n++) { d.copy(end).sub(out).normalize(); const flat = d.dot(h); out.copy(c).addScaledVector(h, d.y * WHEEL).setY(c.y - flat * WHEEL); }
      o.rope.set(out, end);
      const up = 0.014 + Math.max(0, p.distanceTo(from) - g.rope[i]!) / 2;
      o.pack.lift(up);
      o.drops.forEach((t, n) => t.set(V(o.s * xs + (n ? o.rf : -o.rf), o.top + up, 0), V(o.s * xs + (n ? o.rf : -o.rf), TOP - 0.02, 0)));
    });
  });
}

/** Длина стропы от середины рукояти до втулки, м. Её знает и scripts/moves/cabpress.mjs. */
const STRAP = 0.17;
export function cabtube(k: Kit, g: CabTube) {
  const UP = V(0, 1, 0), C = k.mat('cord'), R = k.mat('rubber');
  const sides = SIDES.map(() => {
    const o = new THREE.Group(), strap = new THREE.Group(), n = g.count - 1;
    const lines = Array.from({ length: n }, () => k.add(k.group, new THREE.CylinderGeometry(g.r, g.r, 1, 14), C)), knots = Array.from({ length: n }, () => k.add(k.group, new THREE.SphereGeometry(g.r, 14, 10), C));
    for (const m of [o, strap, ...lines, ...knots]) m.userData.moving = true;
    for (const m of [...lines, ...knots]) m.userData.live = true;
    k.group.add(o, strap);
    // рукоять с резиновой накладкой; две ветви тканевой стропы и стальная втулка тянутся туда же, куда трубка
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], g.grip);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    for (const e of SIDES) k.beam(strap, R, [e * 0.068, -0.012, 0], [e * 0.012, STRAP - 0.02, 0], 0.004, 0.022, 0.002);
    k.bar(strap, k.mat('steel'), [0, STRAP - 0.03, 0], [0, STRAP + 0.005, 0], 0.011, 20);
    return { o, strap, lines, knots };
  });
  const pts = Array.from({ length: g.count }, () => V()), a = V(), b = V(), d = V(), Y = V(), Z = V(), basis = new THREE.Matrix4();
  k.poses.push((sample) => {
    if (!sample.grip || !sample.at[`${g.track}0`]) return;
    let long = 0;
    pts.forEach((p, i) => { p.fromArray(sample.at[`${g.track}${i >> 1}`], (i % 2) * 3); if (i) long += p.distanceTo(pts[i - 1]); });
    const thin = 1 / Math.sqrt(Math.max(1, long / g.rest)); // резина тянется и становится тоньше
    hands(sample).forEach(({ p, d: axis }, i) => {
      const { o, strap, lines, knots } = sides[i], s = -SIDES[i];
      const set = (to: THREE.Group, x: THREE.Vector3, y: THREE.Vector3) => { to.position.copy(p); to.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, Z.crossVectors(x, y))); };
      Y.set(s * pts[0].x, pts[0].y, pts[0].z).sub(p).normalize();
      set(strap, a.copy(axis).addScaledVector(Y, -Y.dot(axis)).normalize(), Y);
      set(o, axis, Y.addScaledVector(axis, -Y.dot(axis)).normalize());
      lines.forEach((m, j) => {
        a.set(s * pts[j].x, pts[j].y, pts[j].z); b.set(s * pts[j + 1].x, pts[j + 1].y, pts[j + 1].z);
        d.copy(b).sub(a);
        m.scale.set(thin, d.length(), thin);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(UP, d.normalize());
        knots[j].position.copy(b);
        knots[j].scale.setScalar(thin);
      });
    });
  });
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CabpressGear = CabDuo | CabTube;
export const CABPRESS = { cabduo, cabtube };
