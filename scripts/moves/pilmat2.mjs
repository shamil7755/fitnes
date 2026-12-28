// Пилатес на коврике, вторая часть: на боку, на коленях, на животе и стоя.
import { lerp, tempo } from './lib/kit.mjs';
import { Body, cm, xyz } from './lib/body.mjs';
import { cycle } from './lib/cycle.mjs';
import { bothWays } from './lib/breath-circles.mjs';
import { pace } from './lib/pilates2-mat.mjs';
import { floorText, legAlong, legDown, lieOnArm, matGear, palmAhead, ray } from './lib/sidelying.mjs';
import { around, bisect, feetApart, legsApart, pageArm, sweep, together, waistText } from './lib/pilmat2-side.mjs';
import { sideKneel } from './lib/pilmat2-kneel.mjs';
import { hipText, threadPlank, wristOf } from './lib/pilmat2-twist.mjs';
import { rockingBow, swanDive } from './lib/pilmat2-belly.mjs';
import { heelsSquat, wallRoll } from './lib/pilmat2-stand.mjs';
import { tell } from './lib/squat-body.mjs';

const RAD = Math.PI / 180;

export const moves = {
  // ---------- лёжа на боку ----------
  // Прямые ноги сомкнуты и вместе приподнимаются над ковриком; внизу до него не доходят, таз и корпус стоят
  'n100243': (fig, log) => {
    const b = new Body(fig), legs = together(b);
    lieOnArm(b, { legs: () => legs(0), reach: 10, bend: 16 }, log);
    const put = palmAhead(b, {}, log), foot = b.patch('нижняя нога целиком', /^(shin(_ease\d)?|foot|toes)_l$/), gap = () => { const P = b.surface(foot); let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m - 0.012; };
    const low = bisect((a) => { legs(a); return gap() - 0.028; }, -4, 6), high = low + 15.5;
    for (const u of [0, 0.5, 1]) { const less = legs(lerp(low, high, u)); log(`${u}: нижняя нога под ${lerp(low, high, u).toFixed(1)}°, верхняя на ${less.toFixed(1)}° ниже, над ковриком ${cm(gap())} см, голеностопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}, между стопами ${feetApart(b)} мм, просвет под талией ${waistText(b)} мм; ${floorText(b)}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.7 }, { id: 'down', dur: 2 }, { id: 'touch', dur: 0.3 }, { id: 'up', dur: 1.6 }]),
      levels: { 'external_oblique@r': 1, 'internal_oblique@r': 1, rectus_abdominis: 0.8, 'external_oblique@l': 0.6, 'internal_oblique@l': 0.6, 'adductor_magnus@l': 1, 'adductor_longus@l': 1, 'adductor_brevis@l': 1, 'gracilis@l': 1, 'adductor_magnus@r': 0.8, 'adductor_longus@r': 0.8, 'gracilis@r': 0.8, 'gluteus_medius@r': 0.6, 'gluteus_minimus@r': 0.6, 'quadratus_lumborum@r': 0.35 },
      pose: (u) => { legs(lerp(low, high, u)); put(); }, gear: () => [matGear(0.1, 2.02)],
    });
  },

  // Верхняя нога на высоте таза рисует стопой небольшие круги: два вперёд, два обратно; таз не качается
  'n100252': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 2, bend: 2, foot: -14 }), SIZE = 7.2, MID = { ahead: 2, up: 7 };
    // a: 0 — нога впереди, 90 — выше всего, 180 — позади, 270 — ниже всего
    const circle = (a) => { const x = MID.ahead + SIZE * Math.cos(a * RAD); return legAlong(b, 'r', { dir: ray(x, MID.up + SIZE * Math.sin(a * RAD)), bend: 3, foot: -34, turn: 6, pole: ray(x + 90) }); };
    lieOnArm(b, { legs: () => { low(); circle(90); } }, log);
    const put = palmAhead(b, {}, log), { rhythm, angle } = bothWays({ turns: 2, each: 1.75, rest: 0.3, ramp: 0.16 });
    for (const a of [90, 180, 270, 0]) { circle(a); log(`${a}°: стопа ${xyz(b.joint('foot_r'))}, до нижней ноги ${legsApart(b)} мм; ${floorText(b)}`); }
    log(`просвет под талией ${waistText(b)} мм`);
    return cycle(b, log, {
      rhythm, levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.8, 'tensor_fasciae_latae@r': 0.5, 'piriformis@r': 0.5, 'deep_hip_rotators@r': 0.5, 'obliques@l': 0.25 },
      pose: (_, t) => { circle(90 + angle(t)); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Верхняя нога «крутит педаль» на высоте таза: прямая вперёд, согнулась, согнутая ушла назад, выпрямилась позади
  'n100253': (fig, log) => {
    const b = new Body(fig), low = () => legDown(b, { ahead: 8, bend: 3, foot: -16 });
    const P = [{ id: 'down', dur: 1.7 }, { id: 'touch', dur: 0.95 }, { id: 'up', dur: 1.8 }, { id: 'hold', dur: 0.95 }], rhythm = pace(P), T = rhythm.total, [t1, t2, t3] = rhythm.phases.slice(1).map((p) => p.from);
    // t = 0 — колено согнуто впереди; дальше бедро уходит назад, пятка идёт к ягодице, нога выпрямляется и прямой возвращается вперёд
    const hip = around([[0, 73], [t1, -10], [t2, -15], [t3, 66]], T), knee = around([[0, 92], [t1 * 0.75, 116], [t2, 3], [t3 - 0.15, 3]], T), foot = around([[0, -26], [t1, -40], [t2, -44], [t3 - 0.4, -8]], T);
    const pedal = (t) => sweep(b, { ahead: hip(t), knee: knee(t), up: 1.5, foot: foot(t) });
    lieOnArm(b, { legs: () => { low(); pedal(0); } }, log);
    const put = palmAhead(b, {}, log);
    for (let i = 0; i < 9; i++) { const t = (i * T) / 9; pedal(t); log(`${t.toFixed(2)} с: бедро ${hip(t).toFixed(0)}°, колено ${knee(t).toFixed(0)}° ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, до нижней ноги ${legsApart(b)} мм`); }
    log(`просвет под талией ${waistText(b)} мм`);
    return cycle(b, log, {
      rhythm, levels: { 'gluteus_maximus@r': 1, 'gluteus_medius@r': 1, 'gluteus_minimus@r': 0.8, 'hamstring@r': 0.35, 'iliacus@r': 0.35, 'psoas_major@r': 0.35, 'rectus_femoris@r': 0.35, 'obliques@l': 0.25 },
      pose: (_, t) => { pedal(t); put(); }, gear: () => [matGear(0.12, 2)],
    });
  },

  // Колени согнуты и лежат на месте; верхняя рука, как страница, раскрывается в другую сторону, грудь и взгляд идут за ней
  'n100269': (fig, log) => {
    const b = new Body(fig), P = pageArm(b, {}, log);
    return cycle(b, log, {
      rhythm: tempo([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 2.7 }, { id: 'touch', dur: 0.5 }, { id: 'up', dur: 2.7 }]),
      levels: { chest: 1, rhomboids: 0.6, trapezius_middle: 0.6, external_oblique: 0.5, 'deltoid_posterior@r': 0.5 },
      pose: (u) => void P.pose(u), gear: () => [{ ...matGear(0.05, 1.75), width: 1.2 }, P.pillow],
    });
  },

  // ---------- боком на колене и на прямой руке ----------
  // Левое колено и левая ладонь стоят, прямая правая нога на высоте таза ходит вперёд и назад; корпус неподвижен
  'n100255': (fig, log) => {
    const b = new Body(fig), B = sideKneel(b, {}, log), HALF = 1.7, AHEAD = 56, BACK = -18;
    const swing = (t) => (AHEAD + BACK) / 2 + ((AHEAD - BACK) / 2) * Math.cos((Math.PI * t) / HALF);
    const pose = (t) => { const a = swing(t), k = (a - BACK) / (AHEAD - BACK); B.kick(a, lerp(-42, -6, k)); B.put(); };
    for (const t of [0, HALF / 2, HALF]) { pose(t); log(`${t}: нога ${swing(t).toFixed(0)}°, колено ${xyz(b.joint('shin_r'))}, стопа ${xyz(b.joint('foot_r'))}, таз ${xyz(b.joint('thigh_r'))}, колено согнуто на ${b.leg.r.shin.flexion.toFixed(1)}°`); }
    return cycle(b, log, {
      rhythm: { total: 2 * HALF, u: () => 1, phases: [{ id: 'top', from: 0, to: HALF }, { id: 'hold', from: HALF, to: 2 * HALF }] },
      levels: { 'gluteus_medius@r': 1, 'gluteus_minimus@r': 1, 'gluteus_maximus@r': 0.8, obliques: 0.6, rectus_abdominis: 0.5, 'iliacus@r': 0.35, 'rectus_femoris@r': 0.35, 'deltoid_lateral@l': 0.3 },
      pose: (_, t) => { pose(t); }, gear: () => [{ kind: 'mat', width: 1.75, length: 0.78, thick: 0.012, z: -0.21 }],
    });
  },

  // Из боковой планки на прямой руке свободная рука уходит под корпус, таз поднимается и поворачивается к полу; ладонь и стопы стоят на месте
  'n100256': (fig, log) => {
    const T = threadPlank(fig, {}, log), { b } = T;
    for (const u of [0, 0.25, 0.5, 0.75, 1]) { const r = T.place(u, 5); log(`${u}: наклон ${T.state().map((v) => v.toFixed(1)).join(' / ')}, ошибка ${r.e.toFixed(2)}; колени ${r.k.map((k) => `${k.knee.toFixed(0)}° мимо ${k.miss.toFixed(1)}`).join(', ')}, бёдра ${hipText(b, 'r')} и ${hipText(b, 'l')}; рука опоры ${r.l.bend.toFixed(0)}° мимо ${r.l.miss.toFixed(1)}, запястье ${wristOf(b, 'l').map((v) => v.toFixed(0)).join('/')}, супинация ${r.l.supination.toFixed(0)}; свободная ${xyz(b.joint('hand_r'))} супинация ${r.r.supination.toFixed(0)}, запястье ${wristOf(b, 'r').map((v) => v.toFixed(0)).join('/')}; таз ${xyz(b.joint('thigh_l'))} | ${xyz(b.joint('thigh_r'))}, плечи ${xyz(b.joint('upper_arm_l'))} | ${xyz(b.joint('upper_arm_r'))}, стопы ${xyz(b.joint('foot_l'))} | ${xyz(b.joint('foot_r'))}`); }
    const { phases, ...rhythm } = pace([{ id: 'top', dur: 0.4 }, { id: 'down', dur: 3 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 3 }], (k) => (1 - Math.cos(Math.PI * k)) / 2), names = { top: 'low', down: 'open', touch: 'hold', up: 'under' };
    return cycle(b, log, {
      rhythm: { ...rhythm, phases: phases.map((p) => ({ ...p, id: names[p.id] })) },
      levels: { external_oblique: 1, internal_oblique: 1, rectus_abdominis: 0.8, 'deltoid_lateral@l': 0.6, 'deltoid_anterior@l': 0.6, serratus_anterior: 0.5, 'gluteus_medius@l': 0.5, 'triceps@l': 0.35 },
      pose: (u) => { T.place(u); }, gear: () => [matGear(-0.5, 1.9)],
    });
  },

  // ---------- на животе ----------
  // «Лебедь» на прямых руках; ладони отпускают коврик, тело перекатывается вперёд по животу, прямые ноги взлетают — и обратно на ладони
  'n100341': (fig, log) => {
    const S = swanDive(fig, {}, log), BACK = 1.9, SWAN = 1, DIVE = 1.9, T = BACK + SWAN + DIVE, ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
    const at = (t) => (t < BACK ? [1 - ease(t / BACK), 1 - ease((t / BACK - 0.04) / 0.64)] : t < BACK + SWAN ? [0, 0] : [ease((t - BACK - SWAN) / DIVE), ease(((t - BACK - SWAN) / DIVE - 0.28) / 0.66)]);
    for (let i = 0; i < 13; i++) { const t = (i * T) / 13, [k, free] = at(t); log(`${t.toFixed(2)} с, ${k.toFixed(2)}, руки ${free.toFixed(2)}: ${S.text(k, free)}`); }
    return cycle(S.b, log, {
      rhythm: { total: T, u: () => 1, phases: [{ id: 'back', from: 0, to: BACK }, { id: 'hold', from: BACK, to: BACK + SWAN }, { id: 'dive', from: BACK + SWAN, to: T }] }, warm: false,
      levels: { lower_back: 1, gluteus_maximus: 0.9, hamstring: 0.6, trapezius_lower: 0.25, triceps: 0.25 },
      pose: (_, t) => { S.pose(...at(t)); }, gear: () => [matGear(0.05, 2.1)],
    });
  },

  // Лук: ладони держат ноги, тело целиком качается по животу вперёд и назад
  'n100258': (fig, log) => {
    const R = rockingBow(fig, {}, log), HALF = 1.4;
    return cycle(R.b, log, {
      rhythm: { total: 2 * HALF, u: () => 1, phases: [{ id: 'hold', from: 0, to: HALF }, { id: 'top', from: HALF, to: 2 * HALF }] }, warm: false,
      levels: { lower_back: 1, gluteus_maximus: 0.9, hamstring: 0.6, quadriceps: 0.4 },
      pose: (_, t) => { R.set((1 - Math.cos((Math.PI * t) / HALF)) / 2); }, gear: () => [matGear(0, 1.6)],
    });
  },
  // ---------- стоя ----------
  // Спина у стены: подбородок к груди, позвонки отлепляются по одному сверху вниз, ягодицы остаются на стене; обратно — снизу вверх
  'n90063': (fig, log) => {
    const W = wallRoll(fig, {}, log), { b } = W;
    for (const u of [0, 0.2, 0.4, 0.6, 0.8, 1]) log(`${u}: ${W.text(u)}`);
    const { phases, ...rhythm } = pace([{ id: 'top', dur: 0.8 }, { id: 'down', dur: 3.7 }, { id: 'touch', dur: 0.6 }, { id: 'up', dur: 3.7 }]), names = { top: 'hang', down: 'stack', touch: 'hold', up: 'peel' };
    return cycle(b, log, {
      rhythm: { ...rhythm, phases: phases.map((p) => ({ ...p, id: names[p.id] })) },
      levels: { lower_back: 1, rectus_abdominis: 0.8, hamstring: 0.4, trapezius: 0.3 },
      pose: (u) => { W.pose(u); }, gear: () => [W.wall],
    });
  },

  // Пятки вместе, носки врозь: колени расходятся по линии носков, корпус почти прямой, руки поднимаются вперёд для равновесия
  'n100342': (fig, log) => {
    const S = heelsSquat(fig, {}, log), { b } = S;
    for (const u of [1, 0.75, 0.5, 0.25, 0]) { const l = S.pose(u); tell(b, log, `u ${u}`, S.feet(u)); log(`  не достаёт ${l.map((v) => v.miss.toFixed(1)).join(' и ')} мм, бёдра ${hipText(b, 'r')}, кисть ${xyz(b.joint('hand_r'))}, плечо ${xyz(b.joint('upper_arm_r'))}`); }
    return cycle(b, log, {
      rhythm: tempo([{ id: 'touch', dur: 0.4 }, { id: 'up', dur: 1.8 }, { id: 'top', dur: 0.4 }, { id: 'down', dur: 2.2 }]),
      levels: { quadriceps: 1, gluteus_maximus: 0.9, adductor_magnus: 0.6, adductor_longus: 0.6, adductor_brevis: 0.6, gracilis: 0.6, gluteus_medius: 0.35, soleus: 0.3 },
      pose: (u) => { S.pose(u); }, gear: () => [{ ...matGear(0.02, 1.2), width: 0.75 }],
    });
  },
};
