import * as THREE from 'three';
import { SHAFT } from './free';
import { creased, SIDES, type Kit, type P3, type Side } from './kit';
import { disc } from './pushdowns';

// Снаряды: приседания со штангой: варианты. Силовая рама, цепи на втулках грифа, тяжёлые гантели, за которые цепляют ленту.

/**
 * Силовая рама: четыре стойки, человек внутри. half — стойки от середины, front и back — передняя и задняя пара (z), height — верх рамы;
 * hook — высота, на которой гриф лежит на крюках передних стоек, stop — верх страховочных штанг по бокам.
 * Штыри под ленту: high — на верхних балках над грифом, смотрят внутрь, low — у самого пола, смотрят наружу (места вдоль z).
 */
export interface PowerCage { kind: 'powercage'; half: number; front: number; back: number; height: number; hook: number; stop: number; high?: number[]; low?: number[] }
/**
 * Цепи на втулках грифа: тонкая перекинута через втулку, на ней карабин, в карабине — середина тяжёлой цепи, её половины свисают до пола и ложатся кучкой.
 * x — место на втулке от середины грифа, z — над каким местом ходит гриф, lead — от оси грифа до карабина, links — звеньев в каждой половине тяжёлой цепи.
 */
export interface BarChains { kind: 'barchains'; x: number; z: number; lead: number; links: number }
/** Пара тяжёлых гантелей на полу под втулками грифа: x — от середины, рукоять смотрит вперёд-назад (ось — z). За рукояти зацеплена лента. */
export interface BandBells { kind: 'bandbells'; x: number; z: number; kg: number }
/** Блин лежит на полу, и его двигают ногой: место — в tracks.disc. span — [x, y, z] самого дальнего места конца грифа: пока человек со штангой ходит вбок, гриф не должен уходить из кадра. */
export interface SlidePlate { kind: 'slideplate'; kg: number; span: [number, number, number] }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function slideplate(k: Kit, { kg, span: [x, y, z] }: SlidePlate) {
  disc(k, { kind: 'disc', kg });
  k.reach.push(() => SIDES.map((s) => V(s * x, y, z)));
}

// ---------- силовая рама ----------
const POST = 0.07;
/** Где штыри под ленту: высота нижних и верхних, докуда они торчат от середины рамы. */
export const PEGS = { low: 0.1, out: 0.27, in: 0.125, r: 0.0125 };

export function powercage(k: Kit, g: PowerCage) {
  const { group, box, bar, rod, feet, mat, add } = k, x = g.half, top = g.height, mid = (g.front + g.back) / 2, deep = g.front - g.back;
  for (const s of SIDES) {
    const F = mat('frame', s), S = mat('steel', s), R = mat('rubber', s);
    box(group, F, POST, 0.055, deep + 0.26, s * x, 0.034, mid);
    feet(group, [[s * x, 0, g.back - 0.12], [s * x, 0, g.front + 0.12]], 0.084, 0.05, s);
    box(group, F, POST, POST, deep - POST, s * x, top - POST / 2, mid);
    for (const z of [g.front, g.back]) {
      box(group, F, POST, top - 0.05, POST, s * x, top / 2 + 0.025, z);
      // косынка у пола и ряд отверстий: спереди, сзади и снаружи
      const e = z === g.front ? -1 : 1;
      k.beam(group, F, [s * x, 0.05, z + e * 0.17], [s * x, 0.2, z + e * 0.03], 0.012, 0.05, 0.004);
      for (let y = 0.3; y < top - 0.1; y += 0.1) {
        const hole = (dx: number, dz: number, turn: number) => { const o = add(group, new THREE.CircleGeometry(0.0105, 14), R, s * x + dx, y, z + dz); o.rotation.y = turn; o.castShadow = false; };
        hole(0, POST / 2 + 0.0006, 0);
        hole(0, -POST / 2 - 0.0006, Math.PI);
        hole(s * (POST / 2 + 0.0006), 0, s * Math.PI / 2);
      }
    }
    // крюк с внутренней стороны передней стойки: скоба вокруг стойки, полка и бортик, чтобы гриф не скатился
    const zh = g.front - POST / 2, hy = g.hook - SHAFT.r;
    box(group, R, POST + 0.014, 0.12, POST + 0.014, s * x, g.hook + 0.012, g.front, 0.006);
    box(group, F, POST - 0.012, 0.024, 0.1, s * x, hy - 0.012, zh - 0.05, 0.006);
    box(group, R, POST - 0.014, 0.006, 0.076, s * x, hy + 0.001, zh - 0.05, 0.003);
    box(group, F, POST - 0.012, 0.062, 0.016, s * x, hy + 0.012, zh - 0.1, 0.006);
    // страховочная штанга проходит через обе стойки
    bar(group, S, [s * x, g.stop - 0.0165, g.back - 0.075], [s * x, g.stop - 0.0165, g.front + 0.075], 0.0165, 24);
    for (const [z, e] of [[g.back - 0.075, -1], [g.front + 0.075, 1]] as const) bar(group, R, [s * x, g.stop - 0.0165, z], [s * x, g.stop - 0.0165, z + e * 0.022], 0.021, 24);
    // штыри под ленту с бортиком на конце
    const peg = (y: number, z: number, a: number, b: number) => { bar(group, S, [s * a, y, z], [s * b, y, z], PEGS.r, 20); const d = Math.sign(b - a); bar(group, R, [s * b, y, z], [s * (b + d * 0.012), y, z], PEGS.r * 1.7, 24); };
    for (const z of g.high ?? []) { box(group, R, POST + 0.012, POST * 0.62, 0.05, s * x, top - POST / 2, z, 0.006); peg(top - POST / 2, z, x + 0.05, x - PEGS.in); }
    for (const z of g.low ?? []) { box(group, F, POST, PEGS.low + 0.02, 0.05, s * x, PEGS.low / 2 + 0.012, z, 0.006); peg(PEGS.low, z, x + 0.02, x + PEGS.out); }
  }
  // поперечины: сзади у пола и наверху, спереди наверху — турник
  box(group, mat('frame'), x * 2 - POST, 0.055, POST, 0, 0.034, g.back);
  box(group, mat('frame'), x * 2 - POST, POST, POST, 0, top - POST / 2, g.back);
  rod(group, mat('steel'), 0.0165, x * 2 - POST, 0, top - POST / 2, g.front);
  for (const s of SIDES) rod(group, mat('frame', s), 0.03, 0.012, s * (x - POST / 2 - 0.006), top - POST / 2, g.front, 28);
}

// ---------- цепи ----------
interface LinkShape { a: number; l: number; w: number }
const HEAVY: LinkShape = { a: 0.0066, l: 0.037, w: 0.0172 }, THIN: LinkShape = { a: 0.0034, l: 0.0172, w: 0.0088 };
/** Шаг цепи: от середины звена до середины соседнего. */
const pitch = ({ a, l }: LinkShape) => 2 * (l - a);

/** Звено: овал из круглого прутка, длинной стороной вдоль y, плоскость — xy. */
function link({ a, l, w }: LinkShape, arc = 5, seg = 6) {
  const way: [number, number, number, number][] = []; // точка и нормаль наружу
  for (const e of [1, -1]) for (let i = 0; i <= arc; i++) { const f = (i / arc) * Math.PI, c = e * Math.cos(f), s = e * Math.sin(f); way.push([w * c, e * (l - w) + w * s, c, s]); }
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], n = way.length;
  way.forEach(([x, y, nx, ny]) => { for (let j = 0; j < seg; j++) { const f = (j / seg) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); pos.push(x + a * c * nx, y + a * c * ny, a * s); nor.push(c * nx, c * ny, s); } });
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const p = i * seg + j, q = i * seg + ((j + 1) % seg), r = ((i + 1) % n) * seg + j, t = ((i + 1) % n) * seg + ((j + 1) % seg); idx.push(p, q, r, q, t, r); }
  return { pos, nor, idx, size: n * seg };
}

/** Сетка из count одинаковых звеньев: put(i, середина, вдоль, плоскость) ставит звено на место. */
function chainMesh(shape: LinkShape, count: number) {
  const one = link(shape), geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(one.size * count * 3), 3), nor = new THREE.BufferAttribute(new Float32Array(one.size * count * 3), 3), idx: number[] = [];
  for (let i = 0; i < count; i++) for (const v of one.idx) idx.push(v + i * one.size);
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); geo.setIndex(idx);
  const p = V(), q = new THREE.Quaternion();
  return {
    geo,
    put(i: number, at: THREE.Vector3, turn: THREE.Quaternion) {
      q.copy(turn);
      for (let v = 0; v < one.size; v++) {
        p.set(one.pos[v * 3], one.pos[v * 3 + 1], one.pos[v * 3 + 2]).applyQuaternion(q).add(at); pos.setXYZ(i * one.size + v, p.x, p.y, p.z);
        p.set(one.nor[v * 3], one.nor[v * 3 + 1], one.nor[v * 3 + 2]).applyQuaternion(q); nor.setXYZ(i * one.size + v, p.x, p.y, p.z);
      }
    },
    done() { pos.needsUpdate = nor.needsUpdate = true; geo.computeBoundingSphere(); },
  };
}

/** Поворот звена: вдоль — along, а плоскость наклонена к направлению up на tilt (соседние звенья — под прямым углом друг к другу). */
function turned(along: THREE.Vector3, up: THREE.Vector3, tilt: number) {
  const y = along.clone().normalize(), z = up.clone().addScaledVector(y, -up.dot(y)).normalize(), x = y.clone().cross(z);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  return new THREE.Quaternion().setFromAxisAngle(y, tilt).multiply(new THREE.Quaternion().setFromRotationMatrix(m));
}

/**
 * Как цепь лежит на полу: места стыков от свободного конца. Кучка — неровные кольца вокруг (x, z), верхние ложатся на нижние.
 * Уже лёгшие звенья не двигаются, поэтому места считаются один раз.
 */
function heap(count: number, step: number, way: 1 | -1, seed: number) {
  const noise = (i: number) => { const v = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const spot = (a: number, i: number) => { const r = 0.062 + 0.012 * noise(i), up = Math.max(0, a / (Math.PI * 2) - 0.92); return V(Math.sin(way * a + seed) * r, 0.0195 + 0.021 * up, Math.cos(way * a + seed) * r); };
  const out = [spot(0, 0)];
  let a = 0;
  for (let i = 1; i <= count; i++) {
    let lo = a + 0.2, hi = a + 2.4; // угол, на котором до прошлого стыка ровно шаг цепи
    for (let j = 0; j < 30; j++) { const m = (lo + hi) / 2; if (spot(m, i).distanceTo(out[i - 1]) < step) lo = m; else hi = m; }
    a = (lo + hi) / 2;
    out.push(spot(a, i));
  }
  return out;
}

export function barchains(k: Kit, g: BarChains) {
  const { group, add, mat, tube, bar } = k, P = pitch(HEAVY), X = V(1, 0, 0), UP = V(0, 1, 0), quarter = Math.PI / 4;
  const drop = -g.lead; // дно карабина, на нём висит тяжёлая цепь
  const parts = SIDES.map((s: Side) => {
    // тонкая цепь и карабин едут вместе с грифом
    const o = new THREE.Group();
    o.userData.moving = true;
    group.add(o);
    const R = SHAFT.sleeveR + 0.0075, from = V(s * g.x, drop + 0.071, 0), d = -from.y, t = Math.acos(R / d); // прямые от карабина касаются втулки
    const round = (a: number) => V(s * g.x, -R * Math.cos(a), R * Math.sin(a)), straight = Math.sqrt(d * d - R * R), arc = R * 2 * (Math.PI - t), long = straight * 2 + arc;
    const at = (v: number) => { // точка петли: вверх спереди, через втулку, вниз сзади
      if (v < straight) return from.clone().lerp(round(t), v / straight);
      if (v < straight + arc) return round(t + (v - straight) / R);
      return round(2 * Math.PI - t).lerp(from, (v - straight - arc) / straight);
    };
    const n = Math.round(long / pitch(THIN)), step = long / n, lead = chainMesh(THIN, n);
    for (let i = 0; i < n; i++) { const a = at(i * step), b = at((i + 1) * step); lead.put(i, a.clone().add(b).multiplyScalar(0.5), turned(b.clone().sub(a), X, i % 2 ? quarter : -quarter)); }
    lead.done();
    add(o, lead.geo, mat('steel', s));
    // карабин: скоба с муфтой
    const w = 0.0185, y0 = drop, y1 = drop + 0.078;
    const ring: P3[] = [[s * g.x, y0, 0], [s * g.x, y0, w], [s * g.x, y1, w * 0.86], [s * g.x, y1, -w * 0.86], [s * g.x, y0, -w], [s * g.x, y0, 0.0005]];
    tube(o, mat('frame', s), ring, 0.0052, 0.016, 12);
    bar(o, mat('knurl', s), [s * g.x, y0 + 0.024, w * 0.97], [s * g.x, y0 + 0.052, w * 0.92], 0.0086, 18);
    // тяжёлая цепь: две половины, у каждой своя кучка на полу
    const mesh = chainMesh(HEAVY, g.links * 2), body = add(group, mesh.geo, mat('steel', s));
    body.userData.live = body.userData.moving = true;
    body.frustumCulled = false;
    const halves = SIDES.map((e, i) => ({ e, floor: heap(g.links, P, (e * s) as 1 | -1, 1.3 + i * 2.1 + (s > 0 ? 0.7 : 0)).map((p) => p.add(V(s * g.x, 0, g.z + e * 0.07))) }));
    return { s, o, mesh, halves };
  });
  const seam = V(), a = V(), b = V();
  const lay = (y: number, z: number) => {
    for (const { s, o, mesh, halves } of parts) {
      o.position.set(0, y, z);
      halves.forEach(({ e, floor }, h) => {
        const C = V(s * g.x, y + drop - 0.004, z + e * 0.006), K = g.links;
        // сколько звеньев уже лежит: остальным хватает длины, чтобы висеть натянуто
        let n = 0;
        while (n < K - 1 && C.distanceTo(floor[n + 1]) < (K - n - 1) * P) n++;
        const u = C.clone().sub(floor[n]).normalize(), v = floor[n + 1].clone().sub(floor[n]).normalize(), wide = u.angleTo(v), axis = u.clone().cross(v).normalize();
        const next = (t: number) => floor[n].clone().addScaledVector(u.clone().applyAxisAngle(axis, wide * t), P);
        let lo = 0, hi = 1; // звено, которое сейчас ложится: 0 — ещё висит, 1 — уже лежит
        for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (C.distanceTo(next(m)) < (K - n - 1) * P) lo = m; else hi = m; }
        const t = (lo + hi) / 2, knot = next(t);
        for (let i = 0; i < K; i++) {
          const tilt = i % 2 ? quarter : -quarter;
          if (i < n) { a.copy(floor[i]); b.copy(floor[i + 1]); } else if (i === n) { a.copy(floor[n]); b.copy(knot); } else { a.copy(knot).lerp(C, (i - n - 1) / (K - n - 1)); b.copy(knot).lerp(C, (i - n) / (K - n - 1)); }
          seam.copy(b).sub(a);
          const q = i < n ? turned(seam, UP, tilt) : turned(seam, X, tilt);
          if (i === n) q.slerp(turned(v, UP, tilt), t * t * (3 - 2 * t)); // ложась, звено поворачивается с ребра на бок
          mesh.put(h * K + i, a.clone().add(b).multiplyScalar(0.5), q);
        }
      });
      mesh.done();
    }
  };
  k.poses.push(({ bar: at }) => { if (at) lay(at[0], at[1]); });
  k.reach.push(() => SIDES.flatMap((s) => [-1, 1].map((e) => V(s * (g.x + 0.08), 0, g.z + e * 0.15))));
}

// ---------- гантели-якоря ----------
/** Большая гантель: шестигранные головы; ось рукояти над полом — r. */
export const ANCHOR = { r: 0.098, len: 0.15, grip: 0.017, half: 0.07 };

export function bandbells(k: Kit, g: BandBells) {
  const { r, len, grip, half } = ANCHOR;
  for (const s of SIDES) {
    const o = new THREE.Group();
    o.position.set(s * g.x, r + 0.002, g.z);
    o.rotation.y = -Math.PI / 2;
    k.group.add(o);
    k.rod(o, k.mat('steel', s), grip, half * 2 + 0.02, 0);
    k.rod(o, k.mat('knurl', s), grip + 0.0006, half * 2 - 0.03, 0);
    for (const e of SIDES) {
      k.rod(o, k.mat('steel', s), grip * 1.5, 0.01, e * (half - 0.004));
      const head = k.add(o, hexagon(r, len), k.mat('plate', s), e * half, 0, 0);
      if (e < 0) head.rotation.y = Math.PI;
      const face = k.badge(o, new THREE.CircleGeometry(r * 0.76, 40), () => weight(g.kg), s);
      face.position.set(e * (half + len + 0.0006), 0, 0);
      face.rotation.y = e * Math.PI / 2;
    }
  }
}

/** Шестигранная голова с фасками: ось — x, внутренняя сторона в нуле, грань лежит на полу. */
function hexagon(r: number, len: number) {
  const s = new THREE.Shape(), bevel = 0.014, R = (r - bevel) / Math.cos(Math.PI / 6);
  for (let i = 0; i < 6; i++) { const a = (i + 1) * Math.PI / 3; if (i) s.lineTo(R * Math.cos(a), R * Math.sin(a)); else s.moveTo(R * Math.cos(a), R * Math.sin(a)); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: len - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  geo.translate(0, 0, bevel);
  geo.rotateY(Math.PI / 2);
  return creased(geo);
}
/** Вес на торце гантели. */
function weight(kg: number) {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const x = cv.getContext('2d')!;
  x.translate(S / 2, S / 2);
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, S * 0.45, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.86)';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${S * 0.36}px Unbounded, Manrope, sans-serif`;
  x.fillText(String(kg), 0, -S * 0.07);
  x.font = `700 ${S * 0.15}px Unbounded, Manrope, sans-serif`;
  x.fillText('КГ', 0, S * 0.2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type BarsquatGear = PowerCage | BarChains | BandBells | SlidePlate;
export const BARSQUAT = { powercage, barchains, bandbells, slideplate };
