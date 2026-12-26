// Пилатес в упоре: тело стоит неподвижно, прямые ноги поднимаются по очереди.
/** Записать ногу поворотами суставов: между двумя такими записями она идёт по дуге. */
export function legState(b, s) {
  const turn = (n) => b.rig.compose(b.id(`${n}_${s}`), b.leg[s][n] ?? {}).clone().normalize();
  return Object.fromEntries(['thigh', 'shin', 'foot', 'toes'].map((n) => [n, turn(n)]));
}
/** Нога между положениями A и B: k — для бедра и колена, point — для стопы (она вытягивается позже, чем оторвалась). */
export function legBetween(b, s, A, B, k, point = k) {
  b.leg[s] = Object.fromEntries(Object.entries(A).map(([n, q]) => [n, { quat: q.clone().slerp(B[n], n === 'thigh' || n === 'shin' ? k : point) }]));
}
/** Задать ногу углами и записать её. */
export function legPose(b, s, angles) { const was = b.leg[s]; b.leg[s] = angles; const r = legState(b, s); b.leg[s] = was; return r; }
/** Самые большие сдвиги точек за повтор, мм: опора не должна скользить. joints — названия суставов. */
export function still(b, frames, joints, log) {
  log('опора сдвигается не больше чем на, мм:', joints.map((n) => { const p = frames.map((f) => b.fig.joint(f.world, n)); return `${n} ${(Math.max(...p.map((v) => v.distanceTo(p[0]))) * 1000).toFixed(2)}`; }).join(', '));
}
