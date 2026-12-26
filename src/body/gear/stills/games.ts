import * as THREE from 'three';
import { corners, place, type Kit, type P3, type Sample } from '../kit';

// Снаряды игр для неподвижных картинок: мячи, кольцо, сетка, лестница, фишки, ракетка, клюшка, слайд-борд, бассейн, тропа.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const v3 = (p: P3) => V(p[0], p[1], p[2]);

/** Линия по поверхности шара: точки — направления. */
const line = (k: Kit, to: THREE.Object3D, m: THREE.Material, dirs: THREE.Vector3[], R: number, r: number, closed = false) =>
  k.add(to, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dirs.map((d) => d.clone().setLength(R)), closed), Math.max(24, dirs.length * 2), r, 8, closed), m);
const arc = (a: THREE.Vector3, b: THREE.Vector3, n = 10) => Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).normalize());

/** Мяч: at — середина, r — радиус, look — рисунок, turn — поворот, ° (x, y, z). */
interface Ball { kind: 'gameball'; at: P3; r: number; look: 'basket' | 'volley' | 'foot'; turn?: P3 }
function gameball(k: Kit, g: Ball) {
  const o = new THREE.Group(), t = g.turn ?? [15, 25, 10], S = k.mat('rubber'), R = g.r;
  o.position.set(...(g.at as [number, number, number]));
  o.rotation.set(...(t.map((a) => (a * Math.PI) / 180) as [number, number, number]));
  k.group.add(o);
  k.add(o, new THREE.SphereGeometry(R, 56, 40), k.mat('frame'));
  if (g.look === 'basket') {
    const w = 0.0042, n = 48, circle = (f: (a: number) => THREE.Vector3) => line(k, o, S, Array.from({ length: n }, (_, i) => f((i / n) * 2 * Math.PI)), R - 0.0016, w, true);
    circle((a) => V(0, Math.sin(a), Math.cos(a)));
    circle((a) => V(Math.sin(a), 0, Math.cos(a)));
    for (const s of [-1, 1]) circle((a) => { const q = ((50 + 15 * Math.cos(2 * a)) * Math.PI) / 180; return V(s * Math.cos(q), Math.sin(q) * Math.sin(a), Math.sin(q) * Math.cos(a)); });
  } else if (g.look === 'volley') {
    // шесть сторон по три полосы, соседние стороны — поперёк друг друга
    const ax = [V(1), V(0, 1), V(0, 0, 1)];
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const n = ax[i].clone().multiplyScalar(s), u = ax[(i + 1) % 3], v = ax[(i + 2) % 3], P = (a: number, b: number) => n.clone().addScaledVector(u, a).addScaledVector(v, b);
      for (const a of [-1, -0.36, 0.36, 1]) line(k, o, S, arc(P(a, -1), P(a, 1)), R - 0.001, 0.0028);
    }
  } else {
    // двенадцать тёмных пятиугольников и швы между ними
    const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, tops: THREE.Vector3[] = [];
    for (let i = 0; i < ico.count; i++) { const p = V().fromBufferAttribute(ico, i).normalize(); if (!tops.some((q) => q.distanceTo(p) < 0.01)) tops.push(p); }
    for (const c of tops) {
      const near = tops.filter((q) => q !== c && q.distanceTo(c) < 1.2), e = near[0].clone().addScaledVector(c, -near[0].dot(c)).normalize(), f = c.clone().cross(e);
      const ring = near.map((q) => ({ q, a: Math.atan2(q.dot(f), q.dot(e)) })).sort((a, b) => a.a - b.a).map(({ q }) => ({ q, p: c.clone().lerp(q, 0.355).normalize() }));
      const pos: number[] = [], N = 6;
      for (let i = 0; i < 5; i++) {
        const a = ring[i].p, b = ring[(i + 1) % 5].p, at = (x: number, y: number) => { const w = c.clone().multiplyScalar(1 - x).addScaledVector(a.clone().lerp(b, x ? y / x : 0), x).normalize().multiplyScalar(R + 0.0012); return w; };
        for (let x = 0; x < N; x++) for (let y = 0; y <= x; y++) {
          const A = at(x / N, y / N), B = at((x + 1) / N, y / N), C = at((x + 1) / N, (y + 1) / N);
          for (const p of [A, B, C]) pos.push(p.x, p.y, p.z);
          if (y < x) for (const p of [A, C, at(x / N, (y + 1) / N)]) pos.push(p.x, p.y, p.z);
        }
        if (tops.indexOf(c) < tops.indexOf(ring[i].q)) line(k, o, S, arc(a, ring[i].q.clone().lerp(c, 0.355).normalize(), 6), R - 0.0006, 0.0024);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v) => v / (R + 0.0012)), 3));
      k.add(o, geo, S);
    }
  }
}

/** Сетка из нитей между углами: rows и cols — число ячеек. */
function mesh(k: Kit, a: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, cols: number, rows: number, r: number, m = k.mat('cord')) {
  for (let i = 0; i <= cols; i++) k.bar(k.group, m, a.clone().addScaledVector(u, i / cols), a.clone().addScaledVector(u, i / cols).add(v), r, 6);
  for (let i = 0; i <= rows; i++) k.bar(k.group, m, a.clone().addScaledVector(v, i / rows), a.clone().addScaledVector(v, i / rows).add(u), r, 6);
}

/** Баскетбольное кольцо на стойке: at — середина кольца; щит стоит за ним, дальше по z. */
interface Hoop { kind: 'hoop'; at: P3 }
function hoop(k: Kit, g: Hoop) {
  const [x, y, z] = g.at, F = k.mat('frame'), S = k.mat('steel'), C = k.mat('cord'), R = 0.225, wall = z + R + 0.13;
  const ring = k.add(k.group, new THREE.TorusGeometry(R, 0.0125, 14, 64), S, x, y, z);
  ring.rotation.x = Math.PI / 2;
  k.box(k.group, S, 0.16, 0.012, 0.15, x, y, z + R + 0.065, 0.004);
  k.box(k.group, S, 0.16, 0.13, 0.014, x, y - 0.03, wall - 0.008, 0.004);
  // сетка: нити крест-накрест, книзу у́же
  const n = 12, rows = 4, P = (i: number, j: number) => { const a = ((i + j / 2) / n) * 2 * Math.PI, q = R - 0.005 - 0.085 * Math.sin((j / rows) * 1.35); return V(x + q * Math.cos(a), y - 0.012 - (0.4 * j) / rows, z + q * Math.sin(a)); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { k.bar(k.group, C, P(i, j), P(i, j + 1), 0.0032, 6); k.bar(k.group, C, P(i, j), P(i - 1, j + 1), 0.0032, 6); }
  // щит с рамкой прицела
  const w = 0.84, h = 0.54, yc = y + 0.18;
  k.box(k.group, F, w, h, 0.03, x, yc, wall + 0.015, 0.012);
  const frame = (W: number, H: number, c: number, t: number) => { for (const s of [-1, 1]) { k.box(k.group, k.mat('rubber'), t, H, 0.004, x + s * (W / 2 - t / 2), c, wall - 0.001, 0.001); k.box(k.group, k.mat('rubber'), W, t, 0.004, x, c + s * (H / 2 - t / 2), wall - 0.001, 0.001); } };
  frame(w - 0.03, h - 0.03, yc, 0.022);
  frame(0.4, 0.27, y + 0.16, 0.02);
  const back = wall + 0.26;
  k.beam(k.group, F, [x, 0.06, back], [x, y + 0.3, back], 0.08, 0.08);
  for (const d of [0.02, 0.32]) k.beam(k.group, F, [x, y + d - 0.12, back], [x, y + d, wall + 0.02], 0.045, 0.045);
  k.box(k.group, k.mat('plate'), 0.66, 0.1, 0.5, x, 0.05, back, 0.02);
}

/** Волейбольная сетка поперёк z: z — где она, top — верхний край, half — половина ширины видимого куска. */
interface VNet { kind: 'vnet'; z: number; top: number; half: number }
function vnet(k: Kit, g: VNet) {
  const deep = 0.8, w = g.half;
  mesh(k, V(-w, g.top - deep, g.z), V(2 * w, 0, 0), V(0, deep - 0.05, 0), Math.round(w * 18), 7, 0.0032);
  k.box(k.group, k.mat('frame'), 2 * w, 0.07, 0.012, 0, g.top - 0.035, g.z, 0.004);
  k.box(k.group, k.mat('frame'), 2 * w, 0.035, 0.01, 0, g.top - deep, g.z, 0.004);
  for (const s of [-1, 1]) {
    k.bar(k.group, k.mat('steel'), [s * (w + 0.07), 0, g.z], [s * (w + 0.07), g.top + 0.03, g.z], 0.032, 28);
    k.bar(k.group, k.mat('rubber'), [s * (w + 0.07), 0, g.z], [s * (w + 0.07), 0.03, g.z], 0.15, 40);
    for (const y of [g.top - 0.035, g.top - deep]) k.bar(k.group, k.mat('cord'), [s * w, y, g.z], [s * (w + 0.07), y, g.z], 0.006, 10);
  }
}

/** Координационная лестница вдоль x: from — левый край, n — ячеек, step — длина ячейки, half — половина ширины, z — середина. */
interface Ladder { kind: 'floorladder'; from: number; n: number; step: number; half: number; z: number }
function floorladder(k: Kit, g: Ladder) {
  const L = g.n * g.step;
  for (let i = 0; i <= g.n; i++) k.box(k.group, k.mat('cord'), 0.035, 0.007, g.half * 2 + 0.03, g.from + i * g.step, 0.0045, g.z, 0.003);
  for (const s of [-1, 1]) k.box(k.group, k.mat('frame'), L + 0.03, 0.004, 0.028, g.from + L / 2, 0.0025, g.z + s * g.half, 0.001);
}

/** Фишки: конусы, у каждого своё место [x, z]; h — высота. */
interface Cones { kind: 'cones'; list: [number, number][]; h: number }
function cones(k: Kit, g: Cones) {
  const h = g.h, r = h * 0.3, t = 0.014;
  for (const [x, z] of g.list) {
    k.box(k.group, k.mat('frame'), h * 0.86, t, h * 0.86, x, t / 2, z, 0.006);
    const at = (y: number) => r + (0.03 - r) * y;
    for (const [a, b, m] of [[0, 0.36, 'frame'], [0.36, 0.62, 'rubber'], [0.62, 1, 'frame']] as const) k.bar(k.group, k.mat(m), [x, t + (h - t) * a, z], [x, t + (h - t) * b, z], at(a), 40, at(b));
  }
}

/** Ракетка в правой руке: ось рукояти — x, головка — со стороны большого пальца; tail — сколько рукояти ниже середины кулака. */
interface Racket { kind: 'racket'; r: number; tail: number; neck: number }
const HEAD = { a: 0.17, b: 0.132 };
function racket(k: Kit, g: Racket) {
  const o = new THREE.Group(), F = k.mat('frame'), R = k.mat('rubber');
  o.userData.moving = true;
  k.group.add(o);
  k.bar(o, R, [g.tail, 0, 0], [-g.neck, 0, 0], g.r, 28);
  k.bar(o, R, [g.tail - 0.014, 0, 0], [g.tail, 0, 0], g.r * 1.1, 28, g.r * 1.2);
  const c = -(g.neck + 0.13 + HEAD.a), oval = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI; return V(c + HEAD.a * Math.cos(a), 0, HEAD.b * Math.sin(a)); });
  k.add(o, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oval, true), 96, 0.0105, 14, true), F);
  for (const s of [-1, 1]) k.tube(o, F, [[-g.neck + 0.01, 0, s * 0.008], [-g.neck - 0.05, 0, s * 0.022], [c + HEAD.a * 0.8, 0, s * HEAD.b * 0.62]], 0.0095, 0.05, 14);
  const n = 11, m = 14, w = 0.0015;
  for (let i = 1; i < n; i++) { const z = HEAD.b * ((2 * i) / n - 1), x = HEAD.a * Math.sqrt(1 - (z / HEAD.b) ** 2); k.bar(o, k.mat('cord'), [c - x, 0, z], [c + x, 0, z], w, 6); }
  for (let i = 1; i < m; i++) { const x = HEAD.a * ((2 * i) / m - 1), z = HEAD.b * Math.sqrt(1 - (x / HEAD.a) ** 2); k.bar(o, k.mat('cord'), [c + x, 0, -z], [c + x, 0, z], w, 6); }
  k.poses.push((s: Sample) => place(o, -1, s));
  k.reach.push((s: Sample) => { place(o, -1, s); return corners(o); });
}

/** Клюшка: top — верхний конец, heel — пятка у льда, toe — конец крюка; puck — где шайба [x, z]. */
interface HStick { kind: 'hstick'; top: P3; heel: P3; toe: P3; puck: [number, number] }
function hstick(k: Kit, g: HStick) {
  const F = k.mat('frame'), R = k.mat('rubber'), a = v3(g.top), b = v3(g.heel), c = v3(g.toe);
  k.bar(k.group, F, a, b, 0.0135, 20);
  k.bar(k.group, R, a, a.clone().lerp(b, 0.14), 0.0145, 20);
  k.add(k.group, new THREE.SphereGeometry(0.0175, 20, 14), R, ...g.top);
  // крюк: пластина стоит ребром на полу
  const d = c.clone().sub(b).setY(0).normalize(), len = c.clone().sub(b).setY(0).length(), s = new THREE.Shape();
  s.moveTo(-0.02, 0); s.lineTo(len - 0.03, 0); s.quadraticCurveTo(len, 0, len, 0.035); s.quadraticCurveTo(len, 0.075, len - 0.04, 0.075); s.lineTo(0.03, 0.068); s.lineTo(-0.02, 0.09); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 });
  geo.translate(0, 0.003, -0.006);
  const e = k.add(k.group, geo, R, b.x, 0, b.z);
  e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, V(0, 1), d.clone().cross(V(0, 1))));
  k.bar(k.group, R, [g.puck[0], 0.001, g.puck[1]], [g.puck[0], 0.027, g.puck[1]], 0.042, 44);
}

/** Слайд-борд поперёк: half — от середины до упора, z — середина, deep — глубина. */
interface SlideBoard { kind: 'slideboard'; half: number; z: number; deep: number; x?: number }
function slideboard(k: Kit, g: SlideBoard) {
  const c = g.x ?? 0;
  k.box(k.group, k.mat('rubber'), g.half * 2 + 0.12, 0.008, g.deep + 0.03, c, 0.004, g.z, 0.003);
  k.box(k.group, k.mat('steel'), g.half * 2, 0.006, g.deep, c, 0.0085, g.z, 0.002);
  for (const s of [-1, 1]) k.beam(k.group, k.mat('pad'), [c + s * (g.half + 0.03), 0.05, g.z - g.deep / 2], [c + s * (g.half + 0.03), 0.05, g.z + g.deep / 2], 0.075, 0.09, 0.016);
}

/** Спокойная вода: прозрачная гладь на высоте y, [x0, x1] × [z0, z1]. */
interface Water { kind: 'poolwater'; y: number; x: [number, number]; z: [number, number] }
function poolwater(k: Kit, g: Water) {
  const w = g.x[1] - g.x[0], l = g.z[1] - g.z[0], geo = new THREE.PlaneGeometry(w, l);
  geo.rotateX(-Math.PI / 2);
  const o = k.badge(k.group, geo, () => {
    const cv = document.createElement('canvas'), m = 420, W = (cv.width = Math.round(w * m)), H = (cv.height = Math.round(l * m)), x = cv.getContext('2d')!;
    const light = document.documentElement.dataset.theme === 'day';
    x.fillStyle = light ? 'rgba(70,140,185,.42)' : 'rgba(110,180,215,.34)';
    x.beginPath(); x.roundRect(0, 0, W, H, 0.12 * m); x.fill(); x.clip();
    // рябь: короткие волнистые блики
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.lineCap = 'round';
    for (let i = 0; i < w * l * 26; i++) {
      const cx = rnd() * W, cy = rnd() * H, len = (0.07 + rnd() * 0.16) * m, a = 0.16 + rnd() * 0.3;
      x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = (0.006 + rnd() * 0.007) * m;
      x.beginPath(); x.moveTo(cx - len / 2, cy); x.bezierCurveTo(cx - len / 5, cy - 0.022 * m, cx + len / 5, cy + 0.022 * m, cx + len / 2, cy); x.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  o.position.set((g.x[0] + g.x[1]) / 2, g.y, (g.z[0] + g.z[1]) / 2);
  o.receiveShadow = false;
  (o.material as THREE.MeshStandardMaterial).depthWrite = false;
}

/** Плавательная доска: середина верха at, [ширина, толщина, длина], pitch — передний край вверх, °. */
interface Kickboard { kind: 'gamekickboard'; at: P3; size: P3; pitch: number }
function gamekickboard(k: Kit, g: Kickboard) {
  const [w, t, l] = g.size, s = new THREE.Shape(), r = w / 2, o = new THREE.Group();
  s.moveTo(-r + 0.03, -l / 2); s.lineTo(r - 0.03, -l / 2); s.quadraticCurveTo(r, -l / 2, r, -l / 2 + 0.03); s.lineTo(r, l / 2 - r * 0.8); s.bezierCurveTo(r, l / 2, r * 0.4, l / 2, 0, l / 2); s.bezierCurveTo(-r * 0.4, l / 2, -r, l / 2, -r, l / 2 - r * 0.8); s.lineTo(-r, -l / 2 + 0.03); s.quadraticCurveTo(-r, -l / 2, -r + 0.03, -l / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: t - 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 24 });
  geo.rotateX(Math.PI / 2); // лист лежит, длина — вдоль z
  geo.translate(0, -0.006, 0);
  k.add(o, geo, k.mat('frame'));
  o.position.set(...(g.at as [number, number, number]));
  o.rotation.x = (-g.pitch * Math.PI) / 180;
  k.group.add(o);
}

/** Бортик бассейна спереди: z — его край у воды, top — верх, x — от и до. */
interface PoolEdge { kind: 'pooledge'; z: number; top: number; x: [number, number]; deep: number }
function pooledge(k: Kit, g: PoolEdge) {
  const w = g.x[1] - g.x[0], c = (g.x[0] + g.x[1]) / 2;
  k.box(k.group, k.mat('frame'), w, 0.05, g.deep + 0.03, c, g.top - 0.025, g.z + g.deep / 2 - 0.015, 0.02);
  k.box(k.group, k.mat('plate'), w - 0.02, g.top - 0.05, g.deep - 0.03, c, (g.top - 0.05) / 2, g.z + 0.015 + (g.deep - 0.03) / 2, 0.004);
  // плитка на стенке
  for (let x = g.x[0] + 0.12; x < g.x[1] - 0.04; x += 0.12) k.box(k.group, k.mat('steel'), 0.005, g.top - 0.06, 0.003, x, (g.top - 0.06) / 2, g.z + 0.0145, 0.001);
  for (let y = 0.1; y < g.top - 0.06; y += 0.12) k.box(k.group, k.mat('steel'), w - 0.03, 0.005, 0.003, c, y, g.z + 0.0145, 0.001);
}

/** Стрелки на полу от точки at: у каждой направление (° от «вперёд» влево), длина и начало. */
interface Arrows { kind: 'floorarrows'; at: [number, number]; list: [number, number, number][] }
function floorarrows(k: Kit, g: Arrows) {
  for (const [deg, from, to] of g.list) {
    const s = new THREE.Shape(), w = 0.022, h = 0.062;
    s.moveTo(-w, from); s.lineTo(-w, to - 0.11); s.lineTo(-h, to - 0.11); s.lineTo(0, to); s.lineTo(h, to - 0.11); s.lineTo(w, to - 0.11); s.lineTo(w, from); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); geo.translate(0, 0.0045, 0); // рисунок лежит на полу, вдоль +z
    const o = k.add(k.group, geo, k.mat('cord'), g.at[0], 0, g.at[1]);
    o.rotation.y = (deg * Math.PI) / 180;
  }
}

/** Мяч на шнуре: from — верх мяча, top — высота крепления. */
interface Hang { kind: 'hangcord'; from: P3; top: number }
function hangcord(k: Kit, g: Hang) {
  const [x, y, z] = g.from;
  k.bar(k.group, k.mat('cord'), [x, y - 0.004, z], [x, g.top, z], 0.004, 10);
  k.bar(k.group, k.mat('rubber'), [x, y - 0.006, z], [x, y + 0.012, z], 0.012, 20);
  k.box(k.group, k.mat('frame'), 0.22, 0.03, 0.22, x, g.top + 0.012, z, 0.006);
}

/** Тропа: полоса земли с высотами [z, y], камни [x, y, z, r] и ёлки [x, z, высота]. */
interface Trail { kind: 'gametrail'; half: number; line: [number, number][]; stones: [number, number, number, number][]; firs: [number, number, number][] }
function gametrail(k: Kit, g: Trail) {
  const s = new THREE.Shape(), P = g.line;
  s.moveTo(P[0][0], 0); for (const [z, y] of P) s.lineTo(z, y); s.lineTo(P[P.length - 1][0], 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: g.half * 2 - 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2 });
  geo.rotateY(-Math.PI / 2); geo.translate(g.half - 0.01, 0, 0);
  k.add(k.group, geo, k.mat('pad'));
  g.stones.forEach(([x, y, z, r], i) => {
    const e = new THREE.IcosahedronGeometry(1, 1), p = e.attributes.position;
    for (let j = 0; j < p.count; j++) { const v = V().fromBufferAttribute(p, j), h = Math.sin(v.x * 5.1 + i) * Math.cos(v.y * 4.3 + i * 2) * Math.sin(v.z * 4.7 + i * 3); v.multiplyScalar(1 + 0.16 * h); p.setXYZ(j, v.x, v.y, v.z); }
    e.computeVertexNormals();
    const o = k.add(k.group, e, k.mat('frame'), x, y, z);
    o.scale.set(r * 1.25, r * 0.75, r); o.rotation.y = i * 1.3;
  });
  for (const [x, z, h] of g.firs) {
    k.bar(k.group, k.mat('rubber'), [x, 0, z], [x, h * 0.4, z], 0.035, 16);
    for (let i = 0; i < 4; i++) { const a = 0.16 + i * 0.19; k.bar(k.group, k.mat('plate'), [x, h * a, z], [x, h * Math.min(1, a + 0.34), z], h * (0.23 - i * 0.045), 9, 0.004); }
  }
}

/** Часы на левом запястье: at — середина, out — куда смотрит циферблат, along — вдоль предплечья, r — [радиус ремешка поперёк, в глубину]. */
interface Watch { kind: 'wristwatch'; at: P3; out: P3; along: P3; r: [number, number] }
function wristwatch(k: Kit, g: Watch) {
  const o = new THREE.Group(), z = v3(g.out).normalize(), y = v3(g.along).addScaledVector(z, -v3(g.along).dot(z)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
  o.position.set(...(g.at as [number, number, number]));
  k.group.add(o);
  const [a, b] = g.r, e = k.add(o, new THREE.CylinderGeometry(1, 1, 0.024, 48, 1, true), k.mat('frame'));
  e.scale.set(a, 1, b);
  k.bar(o, k.mat('steel'), [0, 0, b - 0.003], [0, 0, b + 0.008], 0.0225, 36);
  k.bar(o, k.mat('rubber'), [0, 0, b + 0.007], [0, 0, b + 0.0088], 0.0185, 36);
}

export const GEAR = { gameball, hoop, vnet, floorladder, cones, racket, hstick, slideboard, poolwater, gamekickboard, pooledge, floorarrows, hangcord, gametrail, wristwatch };
