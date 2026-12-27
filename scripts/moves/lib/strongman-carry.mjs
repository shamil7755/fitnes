// Погрузка на платформу: груз с пола — на бёдра, на грудь, несколько быстрых шагов, на платформу и спокойно обратно. Один счёт на камень, кег и мешок.
import { V, lerp, rad } from './kit.mjs';
import { along, at, elbowTo, sign } from './body.mjs';
import { mixFingers } from './balls.mjs';
import { course, haul, paces } from './strongman-load.mjs';

/**
 * far — сколько до платформы, steps — за сколько шагов, pace — секунд на шаг (туда, обратно); home и close — стопы у груза и у платформы { x, yaw }, stride — на ходу.
 * pose — { chest, load, lap, front, floor }: { hip, lean, spine, neck, girdle }; high — где середина груза на платформе [y, z]; chest, front — его высота на груди и у колен; spot — где он стоит на полу по z (без него — у голеней), rest — высота его середины там; over — через какую точку он туда идёт.
 * bed — на сколько груз лежит выше бёдер на коленях (мягкий продавливается меньше); tension — на сколько тело откинуто от груза перед отрывом, dip — подсед перед толчком на платформу, м; dur — длительности; arms(m, total) — руки по меткам времени m.
 */
export function loading(b, log, { far, steps, pace = [0.42, 0.52], home, close, stride = { x: 0.12, yaw: 7 }, pose: P, shape, high, over, chest, front, spot, rest: bottom, share, bed, tension = 0.03, lean = 0, dip = 0.045, tilt = () => [[0, 0, 0]], dur = {}, arms, arch, rise, ...rest }) {
  const d = { start: 0.3, load: 0.9, top: 0.7, take: 1.0, drop: 1.1, lap: 0.25, lower: 1.6, floor: 0.5, lift: 1.7, regrip: 0.4, rise: 1.3, ...dur };
  const m = {};
  let t = 0;
  const mark = (name, by) => { m[name] = [t, (t += by)]; };
  mark('start', d.start); mark('load', d.load); mark('top', d.top); mark('take', d.take); mark('back', steps * pace[1]); mark('drop', d.drop); mark('lap', d.lap); mark('lower', d.lower); mark('floor', d.floor); mark('lift', d.lift); mark('regrip', d.regrip); mark('rise', d.rise); mark('go', steps * pace[0]);
  const total = t, [go] = m.go, stay = [go, total + d.start];
  // шаги: чья стопа, куда; общий центр тяжести идёт над серединой между стопами, а на одной ноге — чуть ближе к ней
  const moves = [], mid = [], sway = [[go, 0]], span = steps > 2 ? steps - 1 : 1, where = (j) => far * Math.min(1, j / span);
  const walk = ([from], by, back) => {
    const spot = { r: 0, l: 0 };
    for (let j = 1; j <= steps; j++) {
      const s = j % 2 ? 'r' : 'l', last = j >= steps - 1, a = from + (j - 1) * by, z = back ? far - where(j) : where(j);
      moves.push([s, a + 0.02, a + by - 0.03, { z, ...(last ? (back ? home : close) : stride) }, { up: back ? 0.045 : 0.06, off: back ? 12 : 24, lead: Math.min(0.14, by * 0.3) }]);
      spot[s] = where(j);
      const c = (spot.r + spot.l) / 2;
      if (j < steps) mid.push([a + by, (back ? far - c : c) + arch]);
      sway.push([a + by / 2, s === 'r' ? 0.02 : -0.02], [a + by, 0]);
    }
  };
  mid.push([m.top[1], m.back[0], far + arch]);
  walk(m.back, pace[1], true);
  mid.push([m.back[1], m.lap[1], arch], [m.floor[0], m.floor[0] + 0.15, arch - tension], [m.lift[0] + d.lift * 0.6, go, arch]);
  sway.push([m.back[1], go, 0]);
  walk(m.go, pace[0], false);
  mid.push([total, total + d.start, far + arch], [m.top[0], m.top[1] - 0.05, far + arch + lean]);
  const order = (list) => list.map((n) => [n[0] % total, ...n.slice(1).map((v, i, a) => (i === a.length - 1 ? v : v - (n[0] >= total ? total : 0)))]).sort((a, b) => a[0] - b[0]);
  const step = paces({ r: { z: far, ...close }, l: { z: far, ...close } }, moves), tip = course([[m.start[1] + 0.2, 0], [m.load[1] - 0.18, rise ?? 13], [m.load[1] + 0.2, m.take[1], 0]], total);
  const feet = (x) => { const f = step(x), h = tip(x); return h > 0.05 ? { r: { ...f.r, heel: h }, l: { ...f.l, heel: h } } : f; };
  const channel = (k) => { const v = (n) => P[n][k], list = [[...stay, v('chest')], [...m.top, v('load')], [m.take[1], m.back[1], v('chest')], [...m.lap, v('lap')], [m.lower[0] + d.lower * 0.55, v('front')], [...m.floor, v('floor')], [m.lift[0] + d.lift * 0.48, v('front')], [...m.regrip, v('lap')]]; if (k === 'hip') list.push([m.load[0] + d.load * 0.3, P.chest.hip - dip], [m.load[1] - 0.2, P.load.hip + 0.018]); return course(order(list), total); };
  const up = course(order([[...stay, share], [m.load[0] + d.load * 0.62, m.take[0] + d.take * 0.4, 0], [m.take[1] - 0.05, m.lower[0] + d.lower * 0.5, share], [m.floor[0], m.floor[0] + 0.1, 0], [m.lift[0] + d.lift * 0.45, go - 0.01, share]]), total);
  const hands = arms(m, total, stay);
  log(`повтор ${total.toFixed(1)} с: ${Object.entries(m).map(([k, [a]]) => `${k} ${a.toFixed(2)}`).join(', ')}`);
  return haul(b, log, {
    phases: [{ id: 'hold', dur: d.start }, { id: 'up', dur: d.load }, { id: 'top', dur: d.top }, { id: 'down', dur: d.take }, { id: 'hold', dur: steps * pace[1] }, { id: 'down', dur: d.drop }, { id: 'touch', dur: d.lap }, { id: 'down', dur: d.lower }, { id: 'touch', dur: d.floor }, { id: 'up', dur: d.lift }, { id: 'touch', dur: d.regrip }, { id: 'up', dur: d.rise }, { id: 'hold', dur: steps * pace[0] }],
    body: { hip: channel('hip'), lean: channel('lean'), spine: channel('spine'), neck: channel('neck'), girdle: channel('girdle'), mid: course(order(mid), total), sway: course(order(sway), total) },
    feet, shape, load: up, arms: hands, angle: tilt(m, stay, total),
    way: [
      { from: 0, to: d.start, on: 'chest', y: chest }, ...(over ? [{ from: m.load[1] - 0.32, on: 'at', at: over, held: 1 }] : []), { from: m.top[0], to: m.top[1], on: 'at', at: high, held: 0 }, ...(over ? [{ from: m.take[0] + 0.32, on: 'at', at: over, held: 1 }] : []),
      { from: m.take[1], to: m.back[1], on: 'chest', y: chest }, { from: m.lap[0], to: m.lap[1], on: 'lap', rise: bed }, { from: m.lower[0] + d.lower * 0.53, on: 'front', y: front, gap: 0.008 }, { from: m.floor[0], to: m.floor[1], on: 'floor', y: bottom, z: spot, gap: 0.012, held: 0 },
      { from: m.lift[0] + d.lift * 0.5, on: 'front', y: front, gap: 0.008 }, { from: m.regrip[0], to: m.regrip[1], on: 'lap', rise: bed }, { from: go, to: total - 1e-3, on: 'chest', y: chest },
    ],
    ...rest,
  });
}

/**
 * Кисти на ободах кега: q и x — радиус обода и где он от середины; closed и loose — пальцы сжатые и раскрытые.
 * Узлы [от, до, { at, turn, off, open, pole }]: at — место на ободе, ° от низа вперёд (180 — сверху), turn — куда смотрит мизинец: 0 — назад (рука висит), 90 — вниз; off — на сколько кисть отведена от обода, м.
 */
export function rims({ q, x, closed, loose, shape }, nodes, total) {
  const f = course(nodes.map((n) => { const k = n.at(-1); return [...n.slice(0, -1), [k.at, k.turn, k.off ?? 0, k.open ?? 0, ...k.pole]]; }), total), p = V();
  return (b, s, o, t, iters) => {
    const v = f(t), k = sign(s), a = rad(v[0]), w = rad(v[1]), goal = V(k * (x + v[2]) + (o.x ?? 0), o.y - q * Math.cos(a), o.z + q * Math.sin(a)), axis = V(0, -Math.sin(w), -Math.cos(w)), pole = V(-k * v[4], v[5], v[6]), c = V(o.x ?? 0, o.y, o.z);
    b.fingers[s] = mixFingers(closed, loose, Math.min(1, Math.max(0, v[3])));
    const far = (A, e, B, r) => Math.min(0, shape.far(p.copy(A).lerp(B, e).sub(c)) - r - 0.004) * 900;
    const r = b.reach(s, (h) => [at(h.hold, goal, 4000), along(h.dir, axis), elbowTo(h, pole, 40), far(h.elbow, 0.05, h.wrist, 0.05), far(h.elbow, 0.3, h.wrist, 0.044), far(h.elbow, 0.62, h.wrist, 0.037), far(h.shoulder, 0.6, h.elbow, 0.058), far(h.shoulder, 0.75, h.elbow, 0.06), far(h.shoulder, 0.9, h.elbow, 0.06)], { iters, stiff: 1.2, lim: { hand: [-45, 40], deviation: [-22, 28] } });
    const h = b.hand(s);
    return { tilt: 0, miss: h.hold.distanceTo(goal) * 1000, deep: 0, cost: r.error };
  };
}
export { lerp };
