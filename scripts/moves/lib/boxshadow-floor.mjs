// Удары лёжа: скручивание и руки — lib/crunches.mjs, коврик и стопы на нём — как у остальных скручиваний.
import { V } from './kit.mjs';
import { SIDES } from './body.mjs';
import { liftsText as lifts, matGear } from './supine.mjs';
import { floorReport } from './pilates-supine.mjs';
import { F } from './situps-floor.mjs';
import { armShape, armState, between, curling, lean, swingArm } from './crunches.mjs';

/** Стопы целиком на коврике: возвращает функцию, которая ставит ноги. */
export const onMat = (b, foot) => () => SIDES.map((s) => b.step(s, { y: F, yaw: 8, ...foot, pole: V(s === 'r' ? -0.1 : 0.1, 1, 0) }));
export const report = (b, res, log) => { floorReport(b, res.frames.filter((_, i) => i % 6 === 0), F, log); return res; };
export const liftsText = (b) => lifts(b, F);
export { armShape, armState, curling, lean, matGear, swingArm };
/** Рука между двумя положениями, доля k. */
export const armBetween = (b, s, A, B, k) => { between(b, s, A, B, k); return armState(b, s); };
