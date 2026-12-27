// Руки накрест за головой: предплечья скрещены за макушкой, ладонь каждой руки лежит на другой стороне затылка. Вторая рука ложится и на голову, и на первую.
import { V } from './kit.mjs';
import { Body, SIDES, cm, flip, flipQ } from './body.mjs';
import { layPalm, tangent } from './neck-hands.mjs';
import { skull } from './neck-skull.mjs';
import { Skin } from './stretch-touch.mjs';
import { ARM_L, ARM_R, deep, reachTo, say, turnOf, under } from './crunches.mjs';

/** Поверхность головы: файлы шеи и пресса хранят её под одним именем, поэтому чужая запись возвращается на место. */
function headOf(fig) { const was = fig._skull; fig._skull = undefined; const S = (fig._skullMap ??= skull(fig)); fig._skull = was; return S; }

/**
 * first — место правой ладони, second — левой (как для правой, отражается): az — вокруг головы от лица (180 — затылок), y — высота над суставом головы, turn — куда смотрят пальцы (0 — к макушке).
 * poles — куда смотрят локти в осях груди (для правой руки). Кисти едут вместе с головой.
 * Возвращает { under, put() }: under — на сколько мм голова выше коврика, когда лежит на руках.
 */
export function crossedNape(b, { first = { az: 218, y: 0.11, turn: 96 }, second = { az: 205, y: 0.035, turn: 100 }, poles = { r: V(-0.45, 1, 0.2), l: V(-0.6, 1, -0.3) }, girdle = { protraction: 6, elevation: 14 } } = {}, log) {
  const { fig } = b, S = headOf(fig), a = new Body(fig), head = b.id('head');
  a.neck = { flexion: 4 };
  for (const s of SIDES) { Object.assign(b.arm[s], girdle); Object.assign(a.arm[s], girdle); }
  const put = (o, s, h) => { const w = o.world()[head]; return reachTo(o, s, { p: h.p.clone().applyMatrix4(w), q: turnOf(w).multiply(h.q), fingers: h.fingers }, poles[s], 'spine_05'); };
  const own = { r: layPalm(fig, S.sd, { at: S.at(first.az, first.y), dir: tangent(first.az, first.turn), name: 'нижняя' }, log) };
  put(a, 'r', own.r);
  // правая рука в осях головы, отражённая: левая считается как правая
  const w = a.world(), inv = w[head].clone().invert(), { P, N } = fig.surface(w, fig.select(ARM_R)), v = V(0, 0, 0);
  for (let i = 0; i < P.length; i += 3) { flip(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(inv)).toArray(P, i); flip(v.set(N[i], N[i + 1], N[i + 2]).transformDirection(inv)).toArray(N, i); }
  const skin = new Skin({ P, N }), sd = (x, y, z) => Math.min(S.sd(-x, y, z), skin.gap(x, y, z));
  const L = layPalm(fig, sd, { at: S.at(second.az, second.y), dir: tangent(second.az, second.turn), name: 'верхняя', hold: 0.6 }, log);
  own.l = { p: flip(L.p), q: flipQ(L.q), fingers: L.fingers };
  const r = [put(a, 'r', own.r), put(a, 'l', own.l)], lift = under(a);
  log?.(`руки накрест: локти ${say(a.joint('forearm_r'))} | ${say(a.joint('forearm_l'))}, запястья ${say(a.joint('hand_r'))} | ${say(a.joint('hand_l'))}, сгиб ${r.map((x) => x.bend.toFixed(0))}°, скрутка ${r.map((x) => x.supination.toFixed(0))}°, не достаёт ${r.map((x) => cm(x.miss / 1000))} см`);
  log?.(`   мм: рука в руке ${deep(a, ARM_R, ARM_L).toFixed(0)}, в голове ${deep(a, ARM_R, /^(head|neck)/).toFixed(0)} и ${deep(a, ARM_L, /^(head|neck)/).toFixed(0)}, плечи в голове ${deep(a, /^upper_arm(_ease\d)?_r$/, /^(head|neck)/).toFixed(0)}, под затылком ${lift.toFixed(0)}`);
  return { under: lift - 3, put: () => SIDES.map((s) => put(b, s, own[s])) };
}
