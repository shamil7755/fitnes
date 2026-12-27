import * as THREE from 'three';
import { hands } from './cable';
import { SIDES, type Kit, type P3 } from './kit';

// Снаряды: подъёмы ног и обратные скручивания.

/**
 * Скамья с рукоятью за головой. Подушка проходит через точку (0, top, z) с наклоном tilt к полу (голова выше, 0 — ровная); up и low — от этой точки до краёв у головы и у ног, м;
 * grip — рукоять: [за краем подушки, над ней, от середины до кулака, радиус], м.
 */
export interface AbsBench { kind: 'absbench'; top: number; z: number; tilt: number; up: number; low: number; width: number; thick: number; grip: [number, number, number, number] }

export function absbench(k: Kit, g: AbsBench) {
  const { group, box, beam, bar, tube, handle, feet, knob, mat } = k, F = mat('frame'), S = mat('steel'), a = g.tilt * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
  // точка скамьи: along — к голове, deep — вглубь подушки
  const on = (along: number, deep: number, x = 0): P3 => [x, g.top + along * s - deep * c, g.z - along * c - deep * s], deep = g.thick + 0.045, y = 0.045;
  beam(group, mat('pad'), on(-g.low, g.thick / 2), on(g.up, g.thick / 2), g.width, g.thick, 0.024);
  beam(group, F, on(-g.low + 0.03, g.thick + 0.006), on(g.up - 0.03, g.thick + 0.006), g.width * 0.72, 0.012, 0.004);
  beam(group, F, on(-g.low + 0.02, deep), on(g.up + 0.02, deep), 0.06, 0.06);
  // две стойки на поперечинах, по полу их связывает балка; у наклонной — подкос
  const ends = [on(-g.low + 0.16, deep), on(g.up - 0.2, deep)];
  for (const p of ends) { box(group, F, 0.06, p[1] - 0.03, 0.07, 0, p[1] / 2, p[2]); box(group, F, 0.5, 0.05, 0.06, 0, 0.032, p[2]); feet(group, [[-0.245, 0, p[2]], [0.245, 0, p[2]]], 0.045, 0.07); }
  box(group, F, 0.05, 0.04, Math.abs(ends[0][2] - ends[1][2]), 0, y - 0.01, (ends[0][2] + ends[1][2]) / 2);
  if (g.tilt > 8) { const m = on((g.up - g.low) / 2, deep); beam(group, F, [0, y, m[2] + 0.12], m, 0.05, 0.04); knob(group, [0.03, m[1] - 0.05, m[2]], [0.062, m[1] - 0.05, m[2]], 0.016); }
  // рукоять: труба огибает край подушки и поднимается за головой
  const [over, lift, half, r] = g.grip, w = half + 0.085, far = g.up + over;
  tube(group, S, [on(g.up - 0.12, deep, w), on(far, deep * 0.6, w), on(far, -lift, w), on(far, -lift, 0), on(far, -lift, -w), on(far, deep * 0.6, -w), on(g.up - 0.12, deep, -w)], r * 0.86, 0.045, 20);
  bar(group, F, on(g.up - 0.1, deep, -w - 0.005), on(g.up - 0.1, deep, w + 0.005), 0.022);
  for (const e of SIDES) handle(group, on(far, -lift, e * (half - 0.058)), on(far, -lift, e * (half + 0.058)), r);
}

/**
 * Резиновая трубка с рукоятями: проходит под поперечиной у основания скамьи и идёт через плечи к кулакам. x — на сколько каждая половина от середины, foot — где она выходит из-под поперечины [высота, z],
 * r — радиус в покое, grip — радиус рукояти, rest — длина половины в покое вместе с куском под поперечиной. Путь правой половины — в tracks.tube0, tube1, …: по три точки [высота, z] подряд, от кулака до поперечины; левая — отражение.
 */
export interface BenchTube { kind: 'benchtube'; x: number; foot: [number, number]; r: number; grip: number; rest: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Гибкая трубка через n + 1 точек: set(точки, радиус). */
function flexible(k: Kit, m: THREE.Material, n: number, seg = 14) {
  const geo = new THREE.BufferGeometry(), idx: number[] = [], size = (n + 1) * (seg + 1) * 3;
  const pos = new THREE.BufferAttribute(new Float32Array(size), 3).setUsage(THREE.DynamicDrawUsage), nor = new THREE.BufferAttribute(new Float32Array(size), 3).setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  geo.setIndex(idx).setAttribute('position', pos).setAttribute('normal', nor);
  const mesh = k.add(k.group, geo, m), d = V(), u = V(), w = V(), e = V();
  mesh.userData.live = mesh.userData.moving = true;
  mesh.frustumCulled = false;
  return (p: THREE.Vector3[], r: number) => {
    for (let i = 0; i <= n; i++) {
      d.copy(p[Math.min(n, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize();
      u.set(1, 0, 0).addScaledVector(d, -d.x).normalize(); // трубка лежит в вертикальной плоскости, поэтому ось x всегда поперёк неё
      w.copy(d).cross(u);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, o = i * (seg + 1) + j;
        e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
        pos.setXYZ(o, p[i].x + e.x * r, p[i].y + e.y * r, p[i].z + e.z * r);
        nor.setXYZ(o, e.x, e.y, e.z);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
}

export function benchtube(k: Kit, g: BenchTube) {
  const N = 48, STRAP = 0.1, [fy, fz] = g.foot, y = g.r * 0.9 + 0.001, thin = g.r * 0.9;
  // под поперечиной трубка идёт от одной стороны к другой
  k.tube(k.group, k.mat('cord'), [[-g.x, fy, fz], [-g.x, y, fz + 0.012], [-g.x, y, fz + 0.034], [-g.x + 0.02, y, fz + 0.05], [g.x - 0.02, y, fz + 0.05], [g.x, y, fz + 0.034], [g.x, y, fz + 0.012], [g.x, fy, fz]], thin, 0.012, 14);
  const parts = SIDES.map((s) => {
    const o = new THREE.Group(), R = k.mat('rubber', s);
    o.userData.moving = true;
    k.group.add(o);
    // рукоять, тканевая стропа и втулка, в которую вставлена трубка
    k.handle(o, [-0.058, 0, 0], [0.058, 0, 0], g.grip, s);
    for (const e of SIDES) k.beam(o, R, [e * 0.068, -0.012, 0], [e * 0.012, STRAP - 0.012, 0], 0.004, 0.022, 0.002);
    k.bar(o, R, [-0.072, 0, 0], [0.072, 0, 0], 0.006, 14);
    k.bar(o, k.mat('steel', s), [0, STRAP - 0.02, 0], [0, STRAP + 0.012, 0], 0.0105, 20);
    return { s, o, line: flexible(k, k.mat('cord', s), N) };
  });
  const way = Array.from({ length: N + 1 }, () => V()), dir = V(), x = V(), m = new THREE.Matrix4();
  k.poses.push((sample) => {
    const raw: THREE.Vector3[] = [], from = [0];
    for (let i = 0, t; (t = sample.at['tube' + i]); i++) for (let j = 0; j < t.length; j += 2) raw.push(V(0, t[j], t[j + 1]));
    if (!raw.length || !sample.grip) return;
    for (let i = 1; i < raw.length; i++) from.push(from[i - 1] + raw[i].distanceTo(raw[i - 1]));
    const long = from[from.length - 1], on = (d: number, to: THREE.Vector3) => { let i = 1; while (i < raw.length - 1 && from[i] < d) i++; return to.lerpVectors(raw[i - 1], raw[i], Math.min(1, Math.max(0, (d - from[i - 1]) / (from[i] - from[i - 1] || 1)))); };
    const r = g.r / Math.sqrt(Math.max(1, (long + g.x) / g.rest)); // чем сильнее натянута, тем тоньше
    hands(sample).forEach(({ p, d: axis }, i) => {
      const { s, o, line } = parts[i];
      // втулка — на пути трубки, стропа поворачивается к ней вокруг рукояти
      on(STRAP, dir).setX(s * g.x).sub(p);
      x.copy(axis).normalize(); dir.addScaledVector(x, -dir.dot(x)).normalize();
      o.position.copy(p); o.quaternion.setFromRotationMatrix(m.makeBasis(x, dir, x.clone().cross(dir)));
      // втулка чуть в стороне от плоскости, в которой посчитан путь: трубка плавно возвращается в неё
      const off = p.clone().addScaledVector(dir, STRAP).sub(on(STRAP, V()).setX(s * g.x));
      way.forEach((q, j) => { const f = Math.max(0, 1 - j / (N * 0.4)); on(STRAP + ((long - STRAP) * j) / N, q).setX(s * g.x).addScaledVector(off, f * f * (3 - 2 * f)); });
      for (let e = 0; e < 3; e++) for (let j = 1; j < N; j++) way[j].multiplyScalar(2).add(way[j - 1]).add(way[j + 1]).multiplyScalar(0.25); // углы скруглены
      line(way, r);
    });
  });
}

/**
 * Тренажёр gym80 3008 для скручиваний сидя: рычаг за спиной несёт подушку для лопаток и две рукояти над плечами, спереди голени держит валик, башня с грузом — справа от человека.
 * seat — сиденье: [верх, край сзади z, край спереди z]; loin — подушка под поясницу: [середина, перёд z]; axle — ось рычага [высота, z];
 * на рычаге, от оси при угле 0: pad — перёд подушки для спины [высота, z, наклон назад °], hand — рукоять [от середины, высота, z, подъём вперёд °]; roller — валик [высота, z]; r — радиус рукояти.
 * Угол рычага вперёд — tracks.lever, радианы.
 */
export interface Crunch3008 { kind: 'crunch3008'; seat: [number, number, number]; loin: [number, number]; axle: [number, number]; pad: [number, number, number]; hand: [number, number, number, number]; roller: [number, number]; r: number }

/** Подушка трапецией: шире снизу; лицом к +z, перёд — в z = 0. */
function wedge(low: number, high: number, h: number, thick: number) {
  const e = 0.014, c = 0.035, p = [[-low / 2, -h / 2], [low / 2, -h / 2], [high / 2, h / 2], [-high / 2, h / 2]].map(([x, y]) => new THREE.Vector2(x + (x < 0 ? e : -e), y + (y < 0 ? e : -e))), s = new THREE.Shape();
  p.forEach((q, i) => {
    const a = p[(i + 3) % 4], b = p[(i + 1) % 4], from = q.clone().lerp(a, c / q.distanceTo(a)), to = q.clone().lerp(b, c / q.distanceTo(b));
    if (i) s.lineTo(from.x, from.y); else s.moveTo(from.x, from.y);
    s.quadraticCurveTo(q.x, q.y, to.x, to.y);
  });
  return new THREE.ExtrudeGeometry(s.closePath(), { depth: thick - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 8 }).translate(0, 0, e - thick);
}

export function crunch3008(k: Kit, g: Crunch3008) {
  const { group, add, box, beam, bar, tube, rod, handle, feet, knob, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber'), P = mat('pad'), Fr = mat('frame', -1), Sr = mat('steel', -1), Rr = mat('rubber', -1);
  const [ya, za] = g.axle, [top, z0, z1] = g.seat, thick = 0.065, H = 1.57, xt = -0.7, xc = -0.5, xl = -0.325, rc = 0.09, rw = 0.04, zs = za + rc, half = 0.235, yb = top - 0.18, zb = (z0 + z1) / 2 - 0.03, yt = H - 0.105;
  // башня: две стойки, крышка с носиком над роликами, кожух снаружи, внутри — плитки широкой стороной вдоль
  for (const z of [zs - half, zs + half]) { bar(group, Fr, [xt, 0.025, z], [xt, H - 0.03, z], 0.041, 36); bar(group, Rr, [xt, 0, z], [xt, 0.03, z], 0.046, 32); }
  box(group, Fr, 0.15, 0.045, half * 2 + 0.16, xt, H - 0.022, zs, 0.02);
  box(group, Fr, 0.24, 0.035, 0.13, xt + 0.13, H - 0.022, zs, 0.014);
  box(group, mat('plate', -1), 0.006, H - 0.2, half * 2 - 0.07, xt - 0.072, H / 2 + 0.06, zs, 0.002);
  for (const [y, r] of [[0.41, 0.04], [0.1, 0.034]]) bar(group, Fr, [xt, y, zs - half], [xt, y, zs + half], r, 32);
  const pack = k.stack(group, { x: xt, z: zs, base: 0.5, width: 0.3, depth: 0.12, count: 15, picked: 4, height: H - 0.05, side: -1, turn: true }), yoke = pack.top.y;
  // рама под сиденьем: две поперечины от башни к левой стойке, у пола спереди — упор
  for (const [y, r] of [[yb, 0.041], [0.12, 0.034]]) bar(group, F, [xt, y, zb], [0.3, y, zb], r, 32);
  bar(group, Fr, [xt, yb, zs - half], [xt, yb, zs + half], 0.036, 32);
  bar(group, F, [0.3, 0.025, zb], [0.3, yb, zb], 0.041, 36);
  bar(group, R, [0.3, 0, zb], [0.3, 0.03, zb], 0.046, 32);
  bar(group, R, [0.336, yb, zb], [0.35, yb, zb], 0.043, 32);
  bar(group, F, [xt, 0.05, zs + half], [-0.2, 0.05, zs + half], 0.036, 32);
  feet(group, [[-0.215, 0, zs + half]], 0.05, 0.085);
  // сиденье и подушка под поясницу
  box(group, P, 0.4, thick, z1 - z0, 0, top - thick / 2, (z0 + z1) / 2, 0.026);
  box(group, F, 0.3, 0.014, z1 - z0 - 0.07, 0, top - thick - 0.007, (z0 + z1) / 2, 0.004);
  box(group, F, 0.12, top - thick - yb, 0.2, 0, (top - thick + yb) / 2, zb, 0.01);
  const [yl, zl] = g.loin, back = zl - 0.07;
  box(group, P, 0.27, 0.17, 0.07, 0, yl, zl - 0.035, 0.026);
  box(group, F, 0.17, 0.1, 0.012, 0, yl, back - 0.005, 0.004);
  tube(group, F, [[0, yl, back - 0.004], [0, yl, back - 0.055], [0, yb, back - 0.055], [0, yb, zb]], 0.021, 0.05, 20);
  knob(group, [0.02, yl - 0.09, back - 0.055], [0.05, yl - 0.09, back - 0.055], 0.02);
  // валик: диск с отверстиями на боковине, рычажок и ось
  const [yr, zr] = g.roller, yd = yr + 0.11, zd = zr - 0.075, rr = 0.055;
  beam(group, F, [-0.29, yb, zb], [-0.29, yd, zd], 0.035, 0.06);
  bar(group, F, [-0.268, yd, zd], [-0.256, yd, zd], 0.078, 44);
  for (let i = 0; i < 9; i++) { const a = (i * 20 - 40) * Math.PI / 180, y = yd - Math.cos(a) * 0.06, z = zd - Math.sin(a) * 0.06; bar(group, R, [-0.2565, y, z], [-0.2552, y, z], 0.0065, 16); }
  beam(group, mat('plate'), [-0.242, yd, zd], [-0.242, yr, zr], 0.018, 0.046);
  bar(group, S, [-0.262, yd, zd], [-0.226, yd, zd], 0.014, 24);
  knob(group, [-0.232, (yd + yr) / 2, (zd + zr) / 2], [-0.21, (yd + yr) / 2, (zd + zr) / 2], 0.014);
  bar(group, S, [-0.25, yr, zr], [0.238, yr, zr], 0.012, 20);
  bar(group, P, [-0.2, yr, zr], [0.215, yr, zr], rr, 40);
  for (const [a, c] of [[-0.206, -0.2], [0.215, 0.221]]) bar(group, P, [a, yr, zr], [c, yr, zr], rr * 0.9, 40);
  bar(group, S, [0.221, yr, zr], [0.24, yr, zr], 0.02, 24);
  // ось рычага: вал в подшипнике на кронштейне, на валу — кулачок с тросом
  beam(group, Fr, [xt, ya - 0.15, zs - half], [-0.395, ya - 0.15, za], 0.045, 0.045);
  box(group, Fr, 0.03, 0.225, 0.07, -0.395, ya - 0.06, za, 0.012);
  bar(group, Fr, [-0.42, ya, za], [-0.37, ya, za], 0.036, 36);
  k.still(group, [xc, ya, zs], [xc, yt, zs], -1);
  k.still(group, [xc - rw, yt + rw, zs], [xt + rw, yt + rw, zs], -1);
  for (const x of [xc - rw, xt + rw]) { k.pulley(group, [x, yt, zs], 'z', rw, -1); for (const e of SIDES) box(group, Fr, 0.034, 0.075, 0.005, x, yt + 0.025, zs + e * 0.0165, 0.002); }
  const drop = k.cable(group, -1);

  const up = new THREE.Group(), [yp, zp, lean] = g.pad, [hx, hy, hz, rise] = g.hand, t = lean * Math.PI / 180, w = rise * Math.PI / 180, on = (h: number, deep: number): [number, number] => [yp + h * Math.cos(t) - deep * Math.sin(t) * -1, zp - h * Math.sin(t) - deep * Math.cos(t)];
  up.position.set(0, ya, za);
  up.userData.moving = true;
  group.add(up);
  bar(up, Sr, [xc - 0.03, 0, 0], [xl - 0.01, 0, 0], 0.016, 24);
  const cam = k.pulley(up, [xc, 0, 0], 'x', rc, -1, false);
  for (const e of SIDES) bar(cam, Fr, [0, e * 0.006, 0], [0, e * 0.0105, 0], rc * 0.74, 36);
  // тёмная дуга от оси к поперечине за спиной
  const [yc, zc] = on(-0.1, 0.105), xb = 0.24;
  rod(up, mat('plate'), 0.044, 0.05, xl, 0, 0, 36);
  tube(up, mat('plate'), [[xl, 0, 0], [xl, yc * 0.55, zc * 0.25], [xl, yc, zc], [xl + 0.09, yc, zc]], 0.03, 0.11, 24);
  bar(up, F, [xl + 0.07, yc, zc], [xb, yc, zc], 0.037, 36);
  bar(up, R, [xb, yc, zc], [xb + 0.012, yc, zc], 0.039, 36);
  const pad = add(up, wedge(0.27, 0.19, 0.35, 0.058), P, 0, yp, zp);
  pad.rotation.x = -t;
  beam(up, F, [0, ...on(-0.1, 0.05)], [0, yc, zc], 0.1, 0.09);
  // трубы поднимаются за плечами, перегибаются вперёд и несут рукояти
  const low = [hy - Math.sin(w) * 0.066, hz - Math.cos(w) * 0.066], dip = 0.035;
  for (const s of SIDES) {
    tube(up, F, [[s * (hx + 0.02), yc, zc], [s * (hx + 0.02), low[0] - dip - 0.02, zc], [s * (hx + 0.01), low[0] - dip, low[1] - 0.02], [s * hx, low[0], low[1]]], 0.014, 0.05, 20);
    bar(up, S, [s * hx, low[0], low[1]], [s * hx, hy + Math.sin(w) * 0.07, hz + Math.cos(w) * 0.07], g.r * 0.8, 20);
    handle(up, [s * hx, hy - Math.sin(w) * 0.06, hz - Math.cos(w) * 0.06], [s * hx, hy + Math.sin(w) * 0.06, hz + Math.cos(w) * 0.06], g.r);
  }
  k.poses.push(({ lever: a = 0 }) => { const h = 0.012 + rc * a; up.rotation.x = a; pack.lift(h); drop.set(V(xt, yoke + h, zs), V(xt, yt, zs)); });
  k.reach.push(({ lever: a = 0 }) => [[hy + 0.07, hz + 0.07], [yc, zc - 0.04]].flatMap(([y, z]) => SIDES.map((s) => V(s * 0.25, ya + y * Math.cos(a) - z * Math.sin(a), za + y * Math.sin(a) + z * Math.cos(a)))));
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type LegraisesGear = AbsBench | BenchTube | Crunch3008;
export const LEGRAISES = { absbench, benchtube, crunch3008 };
