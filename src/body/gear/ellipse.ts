// Снаряды: эллипс и степпер. Каждый — в своём файле, общие детали — в ellipse-parts.ts.
import { elliptical, type Elliptical } from './ellipse-cross';
import { stepper, type Stepper } from './ellipse-step';

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type EllipseGear = Elliptical | Stepper;
export const ELLIPSE = { elliptical, stepper };
