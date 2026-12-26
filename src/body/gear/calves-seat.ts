import * as THREE from 'three';
import { SIDES, type Kit } from './kit';
import { loaded, PLATES } from './free';
import { stepBase } from './calves-step';

/**
 * Тренажёр для подъёма на носки сидя: рычаг с блинами лежит валиками на бёдрах у коленей.
 * seat — [верх сиденья, z его середины], step — [верх подставки, где кончается её ровная часть, z], pivot — ось рычага на передней стойке [высота, z];
 * дальше — от этой оси, когда рычаг стоит ровно: pad — ось валиков [y, z], hand — ось рукояти [y, z] и её радиус r, load — z втулок с блинами. Угол рычага — lever, плюс — валики вверх.
 */
export interface CalfSeat { kind: 'calfseat'; seat: [number, number]; step: [number, number]; pivot: [number, number]; pad: [number, number]; hand: [number, number]; r: number; load: number; plates: number[] }

const POST = 0.07;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function calfseat(k: Kit, g: CalfSeat) {
  const { group, box, bar, beam, handle, knob, feet, mat } = k, F = mat('frame'), S = mat('steel'), R = mat('rubber');
  k.veil.min = 1; // блины сбоку человека не закрывают: таять им незачем
  const [top, zs] = g.seat, [ya, za] = g.pivot, back = zs - 0.13, th = 0.075;
  // сиденье: труба в трубе, высоту держит фиксатор
  box(group, mat('pad'), 0.36, th, 0.28, 0, top - th / 2, zs, 0.028);
  box(group, F, 0.27, 0.012, 0.2, 0, top - th - 0.006, zs, 0.004);
  box(group, F, 0.075, 0.24, 0.075, 0, 0.17, zs - 0.02);
  box(group, S, 0.055, top - 0.34, 0.055, 0, (top + 0.18) / 2, zs - 0.02, 0.006);
  box(group, R, 0.081, 0.018, 0.081, 0, 0.292, zs - 0.02, 0.006);
  knob(group, [-0.036, 0.25, zs - 0.02], [-0.075, 0.25, zs - 0.02], 0.024);
  // рама на полу и подставка под носки
  const front = za + 0.03;
  box(group, F, POST, 0.05, front - back, 0, 0.034, (front + back) / 2);
  for (const [z, w] of [[back, 0.52], [front, 0.62]] as const) { box(group, F, w, 0.055, 0.07, 0, 0.034, z); feet(group, [[-w / 2 + 0.005, 0, z], [w / 2 - 0.005, 0, z]], 0.05, 0.082); }
  stepBase(k, { y: g.step[0], z: g.step[1], width: 0.46, deep: 0.2, wide: 0.56 });
  // передняя стойка с вилкой: в ней ось рычага
  box(group, F, POST, ya - 0.07, POST, 0, (ya - 0.07) / 2 + 0.02, za);
  beam(group, F, [0, 0.055, za - 0.2], [0, 0.32, za - 0.02], 0.04, 0.045);
  for (const s of SIDES) box(group, F, 0.012, 0.16, 0.075, s * 0.045, ya - 0.045, za, 0.004);
  bar(group, S, [-0.062, ya, za], [0.062, ya, za], 0.0125, 20);
  // упор, на который рычаг опускают между подходами
  beam(group, F, [0, ya - 0.24, za - 0.02], [0, ya - 0.15, za - 0.13], 0.04, 0.035);
  bar(group, R, [0, ya - 0.16, za - 0.13], [0, ya - 0.115, za - 0.13], 0.022, 24);

  // ---------- рычаг ----------
  const o = new THREE.Group(), [yp, zp] = g.pad, [yh, zh] = g.hand;
  o.position.set(0, ya, za);
  o.userData.moving = true;
  group.add(o);
  bar(o, F, [-0.036, 0, 0], [0.036, 0, 0], 0.034, 30);
  box(o, F, 0.06, 0.06, -zp - 0.02, 0, 0, (zp - 0.02) / 2, 0.008);
  // валики: стойка в гильзе, её высоту подгоняют под бёдра
  box(o, F, POST, 0.13, POST, 0, -0.005, zp, 0.008);
  box(o, S, 0.05, 0.06 - yp + 0.05, 0.05, 0, (yp + 0.11) / 2 - 0.01, zp, 0.006);
  knob(o, [0, 0.03, zp - 0.034], [0, 0.03, zp - 0.07], 0.022);
  for (let i = 0; i < 2; i++) bar(o, R, [0, 0.074 + i * 0.016, zp - 0.0255], [0, 0.074 + i * 0.016, zp - 0.0245], 0.0045, 12);
  bar(o, S, [-0.24, yp, zp], [0.24, yp, zp], 0.013, 24);
  for (const s of SIDES) { bar(o, mat('pad'), [s * 0.045, yp, zp], [s * 0.225, yp, zp], 0.05, 40); for (const e of [0.042, 0.228]) bar(o, R, [s * (e - 0.003), yp, zp], [s * (e + 0.003), yp, zp], 0.053, 40); }
  // рукоять поперёк рычага
  beam(o, F, [0, 0.01, zh], [0, yh, zh], 0.034, 0.034);
  bar(o, S, [-0.262, yh, zh], [0.262, yh, zh], g.r * 0.8, 22);
  for (const s of SIDES) handle(o, [s * 0.12, yh, zh], [s * 0.256, yh, zh], g.r);
  // втулки с блинами
  const w = new THREE.Group();
  w.position.z = g.load;
  o.add(w);
  k.rod(w, F, 0.032, 0.11, 0);
  loaded(k, w, g.plates, 0.045, 0.15);
  const put = (a: number) => { o.rotation.x = a; }, edge = PLATES[g.plates[0]][0];
  put(0);
  k.poses.push(({ lever = 0 }) => put(lever));
  k.reach.push(({ lever: a = 0 }) => {
    const c = Math.cos(a), n = Math.sin(a), at = (x: number, y: number, z: number) => V(x, ya + y * c - z * n, za + y * n + z * c);
    return SIDES.flatMap((s) => [at(s * 0.23, yp, zp), at(s * 0.265, yh, zh), ...[0, 1, 2, 3].map((i) => at(s * 0.22, edge * Math.sin(i * Math.PI / 2), g.load + edge * Math.cos(i * Math.PI / 2)))]);
  });
}
