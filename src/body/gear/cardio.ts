import { bike, type Bike } from './cardio-bike';
import { rower, type Rower } from './cardio-rower';

// Снаряды: кардиотренажёры. Каждый — в своём файле cardio-….ts.

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type CardioGear = Bike | Rower;
export const CARDIO = { bike, rower };
