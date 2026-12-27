// Тяжёлая атлетика: тяга, подрыв, подсед под гриф, штанга на груди и над головой, ножницы. Общий расчёт для взятий, толчков и рывков.
//
// Повтор разбит по времени на отрезки двух видов:
//   • штанга висит на прямых руках у ног (hang): поза зависит от высоты грифа, а высота — от времени, поэтому скорость штанги задаётся прямо;
//   • штанга идёт вдоль тела, лежит на плечах или стоит над головой (Path): место грифа считается от плеч, p — доля пути, руки для каждого p найдены заранее.
// Тело между отрезками тяги ведут кривые по времени: высота таза, наклон, пятки, стопы. Они начинаются с той скоростью, с какой тяга кончилась, поэтому рывков на стыке нет.
import * as THREE from 'three';
import { GRIP, V, lerp, rad, round } from './kit.mjs';
import { Body, SIDES, X, along, at, cm, elbowTo, toLine } from './body.mjs';
import { ride } from './dbpress-rig.mjs';
import { smooth } from './deads2-hinge.mjs';
import { hull } from './flow-keys.mjs';
import { OVER } from './hang.mjs';
import { curve } from './jumps-air.mjs';
import { root } from './solve.mjs';
import { sink } from './squat-body.mjs';
import { drape } from './squat-rack.mjs';
import { fast, shifted, step } from './swings.mjs';

export { V, cm, curve, lerp, ride, round, step };
export const SHAFT = 0.014, FLOOR = 0.225, FPS = 30;
const CLEAR = 0.005; // просвет между грифом и ногами, м
/** Спина ровная, грудь чуть раскрыта. */
const SPINE = [0, 0, -1, -1, -1];
/** Шея сгибается больше у основания: голова уходит назад, а взгляд остаётся вперёд. */
const NECK = [1.3, 1, 0.6];
/** Гриф на пальцах раскрытой кисти: пальцы под грифом, хват ослаблен. */
export const OPEN = { slant: 46, curl: [[34, 38, 42, 46], [44, 48, 52, 56], [22, 24, 26, 28]], low: 0.088, thumb: { thumb_01: { flexion: 2, abduction: 22, rotation: 0 }, thumb_02: { flexion: 14 }, thumb_03: { flexion: 22 } } };

/** За сколько секунд до стыка двух путей и после него рука переходит от одного решения к другому. */
const SEAM = 0.25, TURNS = ['elbow', 'supination', 'hand', 'deviation'];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** Больше из двух, но с плавным переходом шириной k, м. */
const above = (a, b, k = 0.008) => { const m = Math.max(a, b); return m + k * Math.log(Math.exp((a - m) / k) + Math.exp((b - m) / k)); };
/** Сгладить ряд чисел; края стоят на месте. */
const soft = (y, times) => { let a = y; for (let k = 0; k < times; k++) a = a.map((v, i) => (i === 0 || i === a.length - 1 ? v : (a[i - 1] + 2 * v + a[i + 1]) / 4)); return a; };
/** Пальцы между двумя хватами. */
const blend = (a, c, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Object.fromEntries([...new Set([...Object.keys(a[n]), ...Object.keys(c[n] ?? {})])].map((x) => [x, lerp(a[n][x] ?? 0, c[n]?.[x] ?? 0, k)]))]));
export const copy = (a) => ({ ...a, quat: a.quat.clone() });
/** Рука между двумя близкими позами. */
const mixArm = (a, c, k) => { const q = c.quat.clone(); if (a.quat.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); return { ...a, quat: a.quat.clone().slerp(q, k), ...Object.fromEntries(['elbow', 'supination', 'hand', 'deviation'].map((n) => [n, lerp(a[n], c[n], k)])) }; };
/** Каждая n-я точка участка: для поиска касания хватает. */
const thin = (part, n) => { const keep = part.ids.map((_, i) => i).filter((i) => i % n === 0), take = (a, m) => { const o = new a.constructor(keep.length * m); keep.forEach((v, i) => { for (let k = 0; k < m; k++) o[i * m + k] = a[v * m + k]; }); return o; }; return { ids: keep.map((i) => part.ids[i]), P: take(part.P, 3), N: take(part.N, 3), J: take(part.J, 4), W: take(part.W, 4) }; };

/** Стопа: x — голеностоп от середины наружу, z — вдоль, yaw — носок наружу, °, knee — куда смотрит колено, ° наружу. */
export const foot = (x, z = 0, yaw = 14, knee = yaw + 5) => ({ x, z, yaw, knee });
const planted = (s, f, y = 0, heel = 0) => ({ x: f.x, z: f.z, y, yaw: f.yaw, heel, pole: V((s === 'r' ? -1 : 1) * Math.sin(rad(f.knee)), 0, Math.cos(rad(f.knee))) });

export class Lifter {
  /**
   * half — кисть от середины грифа, slant — насколько наискось гриф лежит в ладони, share — вес штанги в долях веса тела, feet — стойка в тяге: foot() или { r, l };
   * closed — свой закрытый хват { grip, offset } из gripFor(): для широкого хвата, где гриф лежит в ладони наискось.
   */
  constructor(fig, log, { half = 0.31, slant = 10, share = 0.6, feet = foot(0.14), open = OPEN, closed = null } = {}) {
    const b = new Body(fig, { slant }), loose = drape(fig, open), own = closed ?? { grip: GRIP, offset: fig.meta.anchors.palm_r.offset };
    Object.assign(this, { fig, b, log, half, share, feet: feet.r ? feet : { r: feet, l: feet }, hz: 0 });
    /** Хват: 0 — кулак закрыт, 1 — гриф на пальцах раскрытой кисти. */
    this.hold = (k) => b.grasp({ grip: blend(own.grip, loose.grip, k), offset: own.offset.map((v, i) => lerp(v, loose.offset[i], k)), slant: lerp(slant, loose.slant, k) });
    this.legs = thin(b.patch('front', /^(pelvis|spine_0[123]|thigh|shin|foot)/, (p, q) => q[2] > -0.3), 5);
    this.front = thin(b.patch('belly', /^(pelvis|spine|thigh)/, (p, q) => q[2] > -0.1 && Math.abs(p[0]) < 0.3), 4);
    this.delts = thin(b.patch('delts', /^(spine|scapula|clavicle|upper_arm)/, (p) => p[1] > 1.1), 3);
    b.hipsAt(V(0, 0.86, 0));
  }
  /** Середина между плечевыми суставами. */
  C() { return this.b.joint('upper_arm_r').add(this.b.joint('upper_arm_l')).multiplyScalar(0.5); }
  girdle([f, u]) { for (const s of SIDES) Object.assign(this.b.arm[s], { protraction: f, elevation: u }); }
  /** Гриф подводится к телу спереди на этой высоте и останавливается у кожи: его z. */
  touch(P, y, from0) { let z = from0 + 0.12; for (let k = 0; k < 60; k++) { const g = toLine(P, V(-0.3, y, z), V(0.3, y, z)).gap - SHAFT - CLEAR; z -= g; if (g < 2e-5) break; } return z; }
  /** Середина стоп: над ней держится тяжесть. */
  mid(feet) { return (this.b.arch(feet.r) + this.b.arch(feet.l)) / 2; }

  /**
   * Поставить тело: v = { lean, neck, girdle, feet: { r, l } как у Body.step, knee — сгиб колен или y — высота таза, z — таз вдоль, а без него
   * over — на сколько тяжесть впереди середины стоп, или rail — где направляющие машины: тогда тело встаёт так, чтобы гриф load() был на них }; load() → где сейчас гриф. Возвращает ноги.
   */
  put(v, load) {
    const { b } = this;
    b.pitch = v.lean; b.spine = { flexion: v.spine ?? SPINE }; b.neck = { flexion: NECK.map((k) => k * v.neck) };
    this.girdle(v.girdle);
    const set = (z) => {
      if (v.y !== undefined) { b.hipsAt(V(0, v.y, z)); return b.steps(v.feet); }
      b.hipsAt(V(0, 0.03 + Math.sqrt(Math.max(0.04, 0.338 + 0.337 * Math.cos(rad(v.knee)) - (z - v.feet.r.z) ** 2)), z)); // чтобы ноги доставали до стоп ещё до точного расчёта
      return sink(b, { feet: v.feet, knee: v.knee, z, lean: v.lean });
    };
    if (v.z !== undefined) { this.hz = v.z; return set(v.z); }
    const goal = (v.mid ?? this.mid(v.feet)) + (v.over ?? 0);
    let z = this.hz, z0 = z, e0 = 0, k = 0.9, legs;
    for (let i = 0; i < 14; i++) { // шаг ограничен: далеко от стоп ноги не достают, и поиск мог бы улететь
      legs = set(z);
      const e = v.rail === undefined ? b.com([[this.share, load()]]).z - goal : load().z - v.rail;
      if (Math.abs(e) < 2e-6) break;
      if (i) { const d = (e - e0) / (z - z0); if (d > 0.2 && d < 3) k = d; }
      z0 = z; e0 = e;
      z -= Math.min(0.1, Math.max(-0.1, e / k));
    }
    this.hz = z0;
    return legs;
  }

  /** Высота таза, когда колени согнуты на knee °, корпус наклонён на lean °, а гриф лежит на плечах (или где скажет load). */
  height(knee, lean, feet = this.feet, { girdle = [22, 12], over = 0.005, load = () => this.C().add(V(0, 0.03, 0.07)) } = {}) {
    const f = feet.r ? feet : { r: feet, l: feet };
    this.put({ lean, neck: 0, knee, girdle, over, feet: { r: planted('r', f.r), l: planted('l', f.l) } }, load);
    return this.b.hips().y;
  }

  // ---------- гриф на прямых руках у ног ----------
  /**
   * keys — позы по пути вверх (или вниз): { s — доля пути, knee, lean, heel, shrug — плечи вверх, fwd — лопатки вперёд, neck, over, line — позади какого места (от середины стоп) гриф не уходит }.
   * Чего у позы нет, то остаётся от прошлой. from — высота оси грифа в первой позе: сгиб колен подбирается под неё. to — другой путь: конец этого точно совпадает с его началом, after — начало совпадает с концом того. rail — гриф машины Смита: он ходит отвесно в этом z, а к ногам не подгоняется.
   * Возвращает { keys, rows, y0, y1, at(y) → s, pose(s) → место грифа, state(s) }.
   */
  hang(name, keys, { from = null, to = null, after = null, feet = this.feet, N = 36, pole = V(-0.6, 0, -0.8), straight = 6, rail = null } = {}) {
    const { b, log, half } = this, names = ['knee', 'lean', 'heel', 'shrug', 'fwd', 'neck', 'over', 'line'], usual = { heel: 0, shrug: -4, fwd: 8, neck: 0, over: 0, line: 0.045 }, own = [...(after ? [{ ...after.keys.at(-1), s: 0 }] : []), ...keys, ...(to ? [{ ...to.keys[0], s: 1 }] : [])].map((k) => ({ ...k }));
    own.forEach((k, i) => names.forEach((n) => { k[n] ??= own[i - 1]?.[n] ?? usual[n]; }));
    // на краях поза меняется с той же скоростью, что рядом: иначе у быстрого конца тяги доля пути рвалась бы к бесконечности
    const row = (k) => names.map((n) => k[n]), slope = (p, q) => names.map((n) => (q[n] - p[n]) / (q.s - p.s)), last = own.length - 1;
    const build = () => ride(own.map((k, i) => [k.s, row(k), ...(i === 0 ? [slope(own[0], own[1])] : i === last ? [slope(own[last - 1], own[last])] : [])])), mid = this.mid({ r: planted('r', feet.r), l: planted('l', feet.l) });
    let K = build(), L = 0.585;
    const values = (s) => { const v = K(s), o = Object.fromEntries(names.map((n, i) => [n, v[i]])); return { ...o, mid, girdle: [o.fwd, o.shrug], feet: { r: planted('r', feet.r, 0, o.heel), l: planted('l', feet.l, 0, o.heel) } }; };
    const height = (c, z, long = L) => c.y - Math.sqrt(Math.max(0.01, long * long - (z - c.z) ** 2));
    const straightArms = (c, z, iters) => {
      const p = V(0, height(c, z), z), q = V(0, 0, 0);
      const r = b.reach('r', (h, [l]) => [at(h.hold, q.copy(p).sub(c).setLength(l).add(c).setX(-half), 2000), along(h.dir, OVER), elbowTo(h, pole, 120), (h.a.elbow - straight) * 3], { extra: [[L, 0.4, 0.75]], iters, lim: { hand: [-40, 40] } });
      b.mirror('r', ['arm']);
      L = r.extra[0];
      return r.error;
    };
    // гриф вплотную к ногам (или на prev позади, но не ближе line): тело при этом уравновешивает гриф, поэтому место грифа — корень, а не просто касание
    const solve = (s, z = null, rounds = 3) => {
      const v = values(s);
      let bz = z ?? mid + v.line, touch = bz, c, legs, error;
      for (let i = 0; i < rounds; i++) {
        for (let k = 0; k < (z === null ? 6 : 1); k++) {
          legs = this.put(v, () => V(0, height(this.C(), bz), bz));
          c = this.C();
          touch = this.touch(b.surface(this.legs), height(c, bz), bz);
          if (z !== null) break;
          const to = above(touch, mid + v.line), d = (to - bz) / (1 + this.share);
          bz += d;
          if (Math.abs(d) < 1e-4) break;
        }
        legs = this.put(v, () => V(0, height(this.C(), bz), bz)); c = this.C();
        error = straightArms(c, bz, i ? 40 : 80);
      }
      return { s, v, hz: this.hz, z: bz, y: height(c, bz), touch, L, legs, error, arm: copy(b.arm.r), hy: b.hips().y };
    };
    const S = Array.from({ length: N + 1 }, (_, i) => i / N);
    this.hold(0);
    if (!this.begun) { // руки находят гриф один раз — стоя, чуть согнутыми: от прямых подбор уводит в запястье
      this.put({ ...values(1), lean: 3, heel: 0, knee: 10 }, () => V(0, 0.8, 0.1));
      b.aimAt('r', this.C().add(V(-half, -0.48, 0.02)), pole, -90); b.mirror('r', ['arm']);
      for (let i = 0; i < 4; i++) straightArms(this.C(), this.C().z + 0.08, 200);
      this.begun = copy(b.arm.r);
    }
    b.arm.r = copy(this.begun);
    for (let i = N; i > 0; i -= 4) solve(S[i], rail, 1);
    if (from !== null) { own[0].knee = root((k) => { own[0].knee = k; K = build(); return solve(0, rail, 2).y - from; }, own[0].knee, own[0].knee + 2, 3e-5, 9); K = build(); }
    // сначала гриф вплотную к ногам, потом его путь сглаживается, и всё пересчитывается
    let rows = S.map((s) => solve(s, rail)), z = rows.map((r) => r.z);
    if (to) z[N] = to.rows[0].z;
    if (after) z[0] = after.rows.at(-1).z;
    for (let pass = 0; pass < 3; pass++) {
      const floor = rows.map((r) => r.touch);
      if (rail === null) for (let k = 0; k < 6; k++) z = soft(z, pass ? 1 : 3).map((v, i) => Math.max(v, floor[i]));
      b.arm.r = copy(rows[0].arm);
      if (from !== null) { own[0].knee = root((k) => { own[0].knee = k; K = build(); return solve(0, z[0], 2).y - from; }, own[0].knee, own[0].knee + 0.5, 3e-5, 9); K = build(); }
      rows = S.map((s, i) => solve(s, z[i], 2));
    }
    if (to) rows[N] = { ...to.rows[0], s: 1 };
    if (after) rows[0] = { ...after.rows.at(-1), s: 0 };
    const [Y, Z, H, Len] = ['y', 'z', 'hz', 'L'].map((k) => smooth(S, rows.map((r) => r[k]))), up = rows[N].y > rows[0].y ? 1 : -1, fine = Array.from({ length: 401 }, (_, i) => [i / 400, Y(i / 400)]);
    const back = fine.findIndex((f, i) => i && (f[1] - fine[i - 1][1]) * up < 0);
    if (back > 0) log(`${name}: гриф идёт назад на доле ${fine[back][0].toFixed(2)}`);
    const path = {
      name, keys: own, y0: rows[0].y, y1: rows[N].y, rows,
      at: (y) => { if ((y - fine[0][1]) * up <= 0) return 0; const i = fine.findIndex((f) => (f[1] - y) * up >= 0); if (i < 0) return 1; const [s0, a] = fine[i - 1], [s1, c] = fine[i]; return lerp(s0, s1, (y - a) / (c - a || 1)); },
      pose: (s, iters = 40) => {
        const v = values(s), z = Z(s);
        this.hold(0);
        b.arm.r = copy(rows[Math.round(s * N)].arm); b.mirror('r', ['arm']);
        const legs = this.put({ ...v, z: H(s) }), c = this.C(), bar = V(0, height(c, z, Len(s)), z), q = bar.clone().setX(-half);
        const r = b.reach('r', (h) => [at(h.hold, q, 2000), along(h.dir, OVER), elbowTo(h, pole, 120)], { iters, lim: { hand: [-40, 40] } });
        b.mirror('r', ['arm']);
        return { bar, legs, error: r.error, v };
      },
      /** Что у тела в этом месте пути: для стыка с соседним отрезком. */
      state: (s) => { const { bar, v } = path.pose(s), c = this.C(), h = b.hand('r'); return { y: b.hips().y, z: b.hips().z, lean: v.lean, neck: v.neck, heel: v.heel, over: v.over, girdle: v.girdle, bar: bar.clone(), off: bar.clone().sub(c), E: h.elbow.clone().sub(h.shoulder).normalize(), arm: copy(b.arm.r) }; },
    };
    for (const i of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((k) => Math.round(k * N))) {
      const r = rows[i], { legs, bar, error } = path.pose(S[i], 80), c = this.C(), K1 = b.joint('shin_r'), H1 = b.hips();
      log(`${name} ${S[i].toFixed(2)}: колено ${legs[0].knee.toFixed(0)}°, корпус ${b.pitch.toFixed(0)}°, гриф ${cm(bar.y)} ${cm(bar.z)} (от ног ${cm(r.z - r.touch + CLEAR)}), плечи ${cm(c.y)} ${cm(c.z)}, таз ${cm(H1.y)} ${cm(H1.z)}, колено ${cm(K1.x)} ${cm(K1.y)} ${cm(K1.z)}, ошибка ${error.toFixed(1)}, ${b.text()}${legs.some((l) => l.miss > 0.5) ? `, НОГА НЕ ДОСТАЁТ ${legs[0].miss.toFixed(0)}` : ''}`);
    }
    return path;
  }

  // ---------- гриф идёт вдоль тела, лежит на плечах или над головой ----------
  /** Где гриф: off(p) от середины плеч; turn(p) — насколько это место поворачивается вместе с корпусом (на плечах — целиком). До доли path.guard гриф отодвигается от живота и груди, если тело ему мешает. */
  spot(path, p) {
    const q = path.off(p).applyAxisAngle(X, rad(this.b.pitch * path.turn(p))).add(this.C()), w = path.guard ? 1 - step(path.guard - 0.15, path.guard, p) : 0;
    if (path.tune) { const [y, z] = path.tune(p, this.b.pitch); q.y += y; q.z += z; }
    if (w > 0) q.z += (above(q.z, this.touch(this.b.surface(this.front), q.y, q.z), 0.006) - q.z) * w;
    return q;
  }
  /** Поставить руки на гриф в доле p пути. */
  arms(path, p, { iters = 40, from = path.armAt(p), long = false } = {}) {
    const { b, half } = this, g = path.girdle(p), q = this.spot(path, p).setX(-half), a = rad(b.pitch * path.turn(p) * (1 - path.proud(p))), E = path.E(p).applyAxisAngle(X, a), k = path.tight(p), w = V(0, 0, 0);
    b.arm.r = { ...copy(from), protraction: g[0], elevation: g[1] };
    const errors = (h, y) => [at(h.hold, y === undefined ? q : w.copy(q).setY(q.y + y), 6000), along(h.dir, OVER, path.level), elbowTo(h, E, path.swivel(p)), k ? at(h.elbow, w.copy(E).multiplyScalar(0.2708).add(h.shoulder), k) : 0, y === undefined ? 0 : (h.a.elbow - path.bend) * 3];
    const r = b.reach('r', (h, [y]) => errors(h, y), { wrist: path.wrist(p), stiff: path.stiff(p), iters, extra: long ? [[0, -0.3, 0.3]] : [], lim: { hand: [-96, 40], deviation: [-32, 34] } });
    b.mirror('r', ['arm']);
    if (long) q.y += r.extra[0];
    return { bar: q.setX(0), error: r.error };
  }
  /**
   * Путь грифа. rows — [p, вверх, вперёд от середины плеч (м), куда смотрит плечо [x, y, z], наклон кисти, лопатки [вперёд, вверх], хват раскрыт 0…1, поворот вместе с корпусом 0…1];
   * start — рука, с которой путь начинается (в rows[0]); end — рука в конце: тогда путь ищется с двух сторон и сходится в доле meet. lean(p) — примерный наклон корпуса в этом месте, tune(p, наклон) — на сколько сдвинуть гриф [вверх, вперёд], если корпус наклонён. tight(p) — насколько твёрдо локоть стоит, где просили, stiff(p) — насколько твёрдо кисть держит заданный наклон. proud(p) — какую долю наклона корпуса локти не повторяют: в глубоком подседе они остаются поднятыми.
   */
  path(name, rows, { start, end = null, meet = 0.8, guard = 0, lean = () => 0, tune = null, level = 40, stiff = () => 1, bend = 6, tight = () => 0, swivel = () => 160, proud = () => 0, rolling = false, N = 60, loud = true }) {
    const { b, log } = this, knots = rows.map(([p, dy, dz, e, w, g, k, t]) => { const u = V(...e).normalize(); return [p, [dy, dz, u.x, u.y, u.z, w, g[0], g[1], k, t]]; });
    if (rolling) knots[0].push(knots[1][1].map((v, i) => (v - knots[0][1][i]) / (knots[1][0] - knots[0][0])));
    const R = ride(knots);
    const path = {
      name, level, stiff, bend, tight, swivel, proud, guard, tune, arms: [],
      off: (p) => { const v = R(p); return V(0, v[0], v[1]); }, E: (p) => { const v = R(p); return V(v[2], v[3], v[4]).normalize(); }, wrist: (p) => R(p)[5], girdle: (p) => R(p).slice(6, 8), open: (p) => clamp(R(p)[8]), turn: (p) => clamp(R(p)[9]),
      armAt: (p) => { const x = clamp(p) * N, i = Math.min(N - 1, Math.floor(x)); return mixArm(path.arms[i], path.arms[i + 1], x - i); },
    };
    const feet = { r: planted('r', this.feet.r), l: planted('l', this.feet.l) };
    let worst = 0, where = 0;
    const solve = (i, from, iters = 80) => {
      const p = i / N;
      this.hold(path.open(p));
      b.arm.r = copy(from);
      this.put({ lean: lean(p), neck: 0, knee: 14, girdle: path.girdle(p), feet }, () => this.spot(path, p));
      const { error } = this.arms(path, p, { iters, from });
      if (error > worst) { worst = error; where = p; }
      return { arm: copy(b.arm.r), error };
    };
    const say = (i, { arm, error }) => { if (!loud || i % (N / 10)) return; solve(i, arm, 5); const p = i / N, h = b.hand('r'), d = (v) => v.clone().sub(h.shoulder).toArray().map(cm).join(' '); log(`  ${name} ${p.toFixed(1)}: гриф от плеч ${cm(path.off(p).y)} ${cm(path.off(p).z)}, локоть от плеча ${d(h.elbow)}, запястье ${d(h.wrist)}, ошибка ${error.toFixed(1)}, ${b.text()}`); };
    const M = end ? Math.round(N * meet) : N;
    let last = start, other = null;
    for (let i = 0; i <= M; i++) { const r = solve(i, last, i ? 80 : 200); path.arms[i] = last = r.arm; say(i, r); }
    if (end) {
      other = end;
      for (let i = N; i >= M; i--) { const r = solve(i, other, i < N ? 80 : 200); other = r.arm; if (i > M) { path.arms[i] = other; say(i, r); } }
      const q = other.quat, a = 2 * Math.acos(Math.min(1, Math.abs(q.dot(last.quat)))) * 180 / Math.PI;
      log(`${name}: на стыке ${meet} плечо расходится на ${a.toFixed(1)}°, предплечье на ${(other.supination - last.supination).toFixed(1)}°, кисть на ${(other.hand - last.hand).toFixed(1)}/${(other.deviation - last.deviation).toFixed(1)}°`);
    }
    log(`${name}: самая большая ошибка подбора ${worst.toFixed(1)} (${where.toFixed(2)})`);
    return path;
  }
  /** Поза у плеч: гриф лежит на передних дельтах, а их форма зависит от рук, поэтому полка и руки ищутся по очереди. e — куда смотрит плечо, fore — гриф впереди плечевых суставов, open — насколько раскрыта кисть. */
  rack({ fore = 0.068, e = [0.05, -0.35, 0.94], wrist = -80, girdle = [22, 12], knee = 10, open = 1, sinkIn } = {}) {
    const { b, half } = this, dir = V(...e).normalize(), feet = { r: planted('r', this.feet.r), l: planted('l', this.feet.l) };
    this.hold(open);
    this.hz = -0.03;
    this.put({ lean: 0, neck: 0, knee, girdle, feet }, () => this.C().add(V(0, 0.03, fore)));
    let best = null;
    for (const twist of [-85, -60, -30, 0]) {
      b.aimAt('r', b.joint('upper_arm_r').add(V(-0.1, -0.01, 0.16)), V(-0.1, -0.45, 1), twist);
      Object.assign(b.arm.r, { hand: -60, deviation: 0 }); b.mirror('r', ['arm']);
      let r, off;
      for (let i = 0; i < 4; i++) {
        off = this.shelf(fore, sinkIn);
        const q = this.C().add(off).setX(-half), E = b.joint('upper_arm_r').addScaledVector(dir, 0.2708);
        r = b.reach('r', (h) => [at(h.hold, q, 2000), along(h.dir, OVER), at(h.elbow, E, 150)], { wrist, stiff: 0.3, iters: 150, lim: { hand: [-96, -20], deviation: [-32, 34] } });
        b.mirror('r', ['arm']);
      }
      if (!best || r.error < best.error) best = { error: r.error, off, arm: copy(b.arm.r), twist };
    }
    b.arm.r = copy(best.arm); b.mirror('r', ['arm']);
    const h = b.hand('r'), rel = (v) => v.clone().sub(h.shoulder), E = rel(h.elbow).normalize();
    this.log(`на плечах: гриф от плеч ${cm(best.off.y)} ${cm(best.off.z)}, плечо к полу ${(-Math.asin(E.y) * 180 / Math.PI).toFixed(0)}°, локоть от плеча ${rel(h.elbow).toArray().map(cm).join(' ')}, запястье ${rel(h.wrist).toArray().map(cm).join(' ')}, ошибка ${best.error.toFixed(1)} (разворот ${best.twist}), ${b.text()}`);
    return { ...best, E: E.toArray(), girdle, wrist, open };
  }
  /** Насколько гриф выше плеч и впереди них в конце пути, когда руки почти выпрямлены: тело стоит с таким наклоном. */
  top(path, lean = 0, knee = 14) {
    const { b } = this, feet = { r: planted('r', this.feet.r), l: planted('l', this.feet.l) };
    this.hold(path.open(1));
    b.arm.r = copy(path.arms.at(-1)); b.mirror('r', ['arm']);
    let bar;
    for (let i = 0; i < 3; i++) { this.put({ lean, neck: 0, knee, girdle: path.girdle(1), feet }, () => this.spot(path, 1)); ({ bar } = this.arms(path, 1, { iters: 200, from: b.arm.r, long: true })); }
    return bar.clone().sub(this.C());
  }
  /** Место грифа на передних дельтах, на fore впереди плечевых суставов: сверху вниз до касания (от середины плеч). Корпус стоит прямо. */
  shelf(fore, sinkIn = 0.002) {
    const c = this.C(), P = this.b.surface(this.delts), q = V(0, c.y + 0.13, c.z + fore);
    for (let i = 0; i < 80; i++) { const g = toLine(P, V(-0.24, q.y, q.z), V(0.24, q.y, q.z)).gap - SHAFT + sinkIn; if (g < 1e-4) break; q.y -= g * 0.8; }
    return q.sub(c);
  }

  // ---------- время ----------
  /** Стык с позой, в которой гриф висит неподвижно (начало пути hang). */
  still(hang) { const a = hang.state(0); return Object.assign(Object.fromEntries(['y', 'z', 'lean', 'neck', 'heel', 'over'].map((k) => [k, [a[k], 0]])), { bar: a.bar, off: a.off, E: a.E, arm: a.arm, girdle: a.girdle, speed: 0 }); }
  /** Стык с отрезком, где гриф висит: [значение, скорость] у каждой величины. y(t) — высота грифа, side: −1 — отрезок в t кончается, 1 — начинается. */
  edge(hang, y, t, side) {
    const d = 0.012 * side, a = hang.state(hang.at(y(t))), c = hang.state(hang.at(y(t + d)));
    return Object.assign(Object.fromEntries(['y', 'z', 'lean', 'neck', 'heel', 'over'].map((k) => [k, [a[k], (c[k] - a[k]) / d]])), { bar: a.bar, off: a.off, E: a.E, arm: a.arm, girdle: a.girdle, speed: (y(t + d) - y(t)) / d });
  }
  /**
   * Когда гриф в каком месте пути: high(t) — его высота, body(t, p) — тело в этот миг (уже поставлено), от from. До доли pm место пути находится по высоте, дальше p плавно доходит до 1.
   * Возвращает { to — когда дошёл, p(t) }.
   */
  flight(path, { from, high, body, pm = 0.7, tail = 1.9 }) {
    const dt = 1 / 120, list = [[from, 0]], grid = Array.from({ length: 201 }, (_, i) => i / 200);
    let p = 0, t = from;
    while (p < pm && t < from + 1.5) {
      t += dt;
      for (let i = 0; i < 3; i++) {
        body(t, p);
        const want = high(t) - this.C().y, a = this.b.pitch, y = (x) => path.off(x).applyAxisAngle(X, rad(a * path.turn(x))).y;
        let j = grid.findIndex((x) => x >= p - 0.05 && y(x) >= want);
        if (j < 0) j = 200;
        const x1 = grid[j], x0 = grid[Math.max(0, j - 1)], y0 = y(x0), y1 = y(x1);
        p = Math.max(list.at(-1)[1], j ? lerp(x0, x1, clamp((want - y0) / (y1 - y0 || 1))) : 0);
      }
      list.push([t, p]);
    }
    const n = list.length - 1, slope = (list[n][1] - list[n - 6][1]) / (list[n][0] - list[n - 6][0]), tm = list[n][0], left = 1 - list[n][1], to = tm + tail * left / slope, end = curve([[tm, list[n][1], slope, 0], [to, 1, 0, 0]]);
    const table = smooth(list.map((e) => e[0]), soft(list.map((e) => e[1]), 2));
    return { to: Math.round(to * 1e4) / 1e4, p: (x) => (x <= from ? 0 : x >= to ? 1 : x > tm ? end(x) : table(x)) };
  }

  /**
   * Весь повтор. segs — отрезки по порядку: { from, to, hang, y(t) } или { from, to, path, p(t) }; body(t) → { y | knee, z | over, lean, neck, feet } для отрезков второго вида;
   * phases — [id, до какого времени]; first — с какого мига начинается показ.
   */
  perform({ total, segs, body, phases, first = 0, levels, gear = [{ kind: 'barbell', plates: [20] }], fit = [], marks = [], tracks = {} }) {
    const { b, log, half } = this;
    let worst = 0;
    const pose = (t, iters = 40) => {
      const x = ((t % total) + total) % total, g = segs.find((e) => x < e.to) ?? segs.at(-1);
      if (g.hang) { const r = g.hang.pose(g.hang.at(g.y(x)), iters); worst = Math.max(worst, r.error); return { ...r, g }; }
      const p = g.p(x), v = body(x), { path } = g;
      this.hold(path.open(p));
      b.arm.r = copy(path.armAt(p)); b.mirror('r', ['arm']);
      let legs, r;
      for (let i = 0; i < 2; i++) { legs = this.put({ ...v, girdle: path.girdle(p), rail: path.rail }, () => this.spot(path, p)); r = this.arms(path, p, { iters, from: i ? b.arm.r : path.armAt(p), long: path.long }); }
      worst = Math.max(worst, r.error);
      if (seams) heal(x);
      return { ...r, legs, g, p, v };
    };
    // На стыке двух путей рука решена дважды, и предплечье бывает повёрнуто чуть по-разному: разница расходится на SEAM с в обе стороны, а не за один кадр.
    let seams = null;
    const heal = (x) => {
      for (const { t, d } of seams) {
        const u = Math.abs(x - t) / SEAM; if (u >= 1) continue;
        const k = 0.5 * (1 - u) ** 2 * (1 + 2 * u) * (x < t ? 1 : -1), arm = b.arm.r, q = new THREE.Quaternion().slerp(d.quat, Math.abs(k));
        arm.quat = (k < 0 ? q.invert() : q).multiply(arm.quat);
        for (const n of TURNS) arm[n] += d[n] * k;
      }
      b.mirror('r', ['arm']);
    };
    const ends = segs.slice(0, -1).flatMap((g, i) => {
      if (g.hang || segs[i + 1].hang) return [];
      const at = (t) => { pose(t, 80); return copy(b.arm.r); }, A = at(g.to - 1e-4), B = at(g.to + 1e-4), quat = B.quat.clone().multiply(A.quat.clone().invert());
      if (quat.w < 0) quat.set(-quat.x, -quat.y, -quat.z, -quat.w);
      const d = { quat, ...Object.fromEntries(TURNS.map((n) => [n, B[n] - A[n]])) }, far = Math.max(2 * Math.acos(Math.min(1, quat.w)) * 180 / Math.PI, ...TURNS.map((n) => Math.abs(d[n])));
      if (far > 1) log(`стык на ${g.to.toFixed(2)} с: рука расходится на ${far.toFixed(1)}° — сглажено`);
      return far > 1 ? [{ t: g.to, d }] : [];
    });
    seams = ends;
    let from = 0;
    const base = { total, u: () => 0, phases: phases.map(([id, to]) => { const e = { id, from: round(from), to: round(to) }; from = to; return e; }) }, rhythm = first ? shifted(base, first) : base;
    for (const t of marks) { const { bar, legs, error, p } = pose(t, 80), d = 1 / 60, v = (pose(t + d).bar.y - pose(t - d).bar.y) / (2 * d); pose(t, 80); const c = this.C(), H = b.hips(), h = b.hand('r'); log(`${t.toFixed(2)} с: гриф ${cm(bar.y)} ${cm(bar.z)} (${v.toFixed(2)} м/с, от плеч ${cm(bar.y - c.y)} ${cm(bar.z - c.z)}${p === undefined ? '' : `, p ${p.toFixed(2)}`}), таз ${cm(H.y)} ${cm(H.z)}, корпус ${b.pitch.toFixed(0)}°, колени ${legs.map((l) => l.knee.toFixed(0)).join('/')}, локоть ${h.elbow.toArray().map(cm).join(' ')} (${b.arm.r.elbow.toFixed(0)}°), кисть ${b.arm.r.hand.toFixed(0)}/${b.arm.r.deviation.toFixed(0)}, тяжесть ${cm(b.com([[this.share, bar]]).z)}, ошибка ${error.toFixed(1)}${legs.some((l) => l.miss > 0.5) ? `, НОГА НЕ ДОСТАЁТ ${legs.map((l) => l.miss.toFixed(0)).join('/')}` : ''}`); }
    worst = 0;
    let short = 0, when = 0;
    const res = fast(b, log, {
      rhythm, levels, gear: () => gear, fps: FPS,
      pose: (_, t) => { const x = (t + first) % total, r = pose(x), { bar } = r, m = Math.max(...r.legs.map((l) => l.miss)); if (m > short) { short = m; when = x; } return { at: { r: bar.clone().setX(-half) }, tracks: { bar: [round(bar.y), round(bar.z)], ...Object.fromEntries(Object.entries(tracks).map(([k, f]) => [k, f(r, x)])) } }; },
    });
    log(`руки: ошибка не больше ${worst.toFixed(1)}; ${short > 0.5 ? `НОГА НЕ ДОСТАЁТ ${short.toFixed(1)} мм (${when.toFixed(2)} с)` : 'ноги везде достают'}`);
    res.extra.hull = hull(this.fig, res.frames, 2);
    if (fit.length) res.extra.fit = fit.map((t) => round(((t - first) % total + total) % total, 100));
    this.check(res, first, total);
    return res;
  }

  /** Просветы за весь повтор: гриф до ног, туловища и головы, рука до бедра; и как ровно идёт гриф. */
  check({ frames, extra }, first, total) {
    const { b, log } = this, time = (i) => ((i / FPS + first) % total).toFixed(2), parts = { ног: /^(pelvis|thigh|shin|foot)/, туловища: /^(spine|scapula|clavicle|upper_arm)/, головы: /^(neck|head)/ };
    for (const [name, re] of Object.entries(parts)) {
      const part = thin(b.patch('all ' + name, re), 6), gaps = frames.map((f, i) => { const [y, z] = extra.bar[i]; return toLine(b.surface(part, f.world), V(-0.3, y, z), V(0.3, y, z)).gap - SHAFT; }), low = Math.min(...gaps);
      log(`гриф до ${name}: ${cm(low)} см (${time(gaps.indexOf(low))} с)`);
    }
    const arm = thin(b.patch('limb', /^(forearm|radius|hand|upper_arm).*_r$/), 12), leg = thin(b.patch('lap', /^(thigh|shin).*_r$/), 8);
    let near = Infinity, w = 0;
    frames.forEach((f, i) => { if (i % 2) return; const A = b.surface(arm, f.world), P = b.surface(leg, f.world); for (let k = 0; k < A.length; k += 3) for (let j = 0; j < P.length; j += 3) { const d = (A[k] - P[j]) ** 2 + (A[k + 1] - P[j + 1]) ** 2 + (A[k + 2] - P[j + 2]) ** 2; if (d < near) { near = d; w = i; } } });
    log(`рука до бедра: ${cm(Math.sqrt(near))} см (${time(w)} с)`);
    const n = extra.bar.length, v = extra.bar.map(([y], i) => (extra.bar[(i + 1) % n][0] - y) * FPS), a = v.map((x, i) => (x - v[(i + n - 1) % n]) * FPS), top = Math.max(...v), hard = a.reduce((p, x, i) => (Math.abs(x) > Math.abs(a[p]) ? i : p), 0);
    log(`гриф: быстрее всего ${top.toFixed(2)} м/с (${time(v.indexOf(top))} с), самое резкое ускорение ${a[hard].toFixed(0)} м/с² (${time(hard)} с)`);
  }
}

// ---------- тело по времени ----------
/** Стопы по времени: start — { r, l } из foot(); moves — [{ s: 'r' | 'l' | 'rl', from, to, at — новое место, up — на сколько поднимается }]; heel — { r(t), l(t) } — пятки, °. */
export function walk(start, moves, heel) {
  return (t) => Object.fromEntries(SIDES.map((s) => {
    let f = start[s], y = 0;
    for (const m of moves.filter((e) => e.s.includes(s))) {
      if (t <= m.from) break;
      const k = clamp((t - m.from) / (m.to - m.from)), e = k * k * k * (k * (6 * k - 15) + 10), g = m.at;
      y = k < 1 ? (m.up ?? 0.03) * 16 * (k * (1 - k)) ** 2 : 0;
      f = { x: lerp(f.x, g.x, e), z: lerp(f.z, g.z, e), yaw: lerp(f.yaw, g.yaw, e), knee: lerp(f.knee, g.knee, e) };
    }
    return [s, planted(s, f, y, Math.max(0, heel[s](t)))];
  }));
}
/**
 * Тело между двумя отрезками, где гриф висит. from и to — [время, стык из edge()], rows — узлы между ними: y — высота таза, lean, neck, over — как в put(),
 * heel — пятки (одинаково или { r, l }); каждый узел [время, значение, скорость]. feet, moves — как в walk(). mid — от какого места вдоль считается over (обычно середина стоп в стойке):
 * так тело остаётся на месте, пока стопы переступают.
 */
export function flow({ from = null, to = null, rows, feet, moves = [], mid }) {
  const one = (k, list) => curve([...(from ? [[from[0], ...from[1][k]]] : []), ...list, ...(to ? [[to[0], ...to[1][k]]] : [])]), C = Object.fromEntries(['y', 'lean', 'neck', 'over'].map((k) => [k, one(k, rows[k])]));
  const both = rows.heel ?? [], heel = both.r ? { r: one('heel', both.r), l: one('heel', both.l) } : ((h) => ({ r: h, l: h }))(one('heel', both)), at = walk(feet, moves, heel);
  return (t) => ({ y: C.y(t), lean: C.lean(t), neck: C.neck(t), over: C.over(t), feet: at(t), mid });
}
export { planted };
