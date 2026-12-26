// Снаряды: велосипед, коньки, лыжи, плавание.
import { citybike, type CityBike } from './outdoor-bike';
import { boots, type Boots } from './outdoor-boots';
import { field, type Field } from './outdoor-ground';
import { skipoles, skis, type SkiPoles, type Skis } from './outdoor-skis';
import { water, type Water } from './outdoor-water';

/** Всё, что собирает этот файл: вид снаряда → сборка. */
export type OutdoorGear = CityBike | Boots | Field | Skis | SkiPoles | Water;
export const OUTDOOR = { citybike, boots, field, skis, skipoles, water };
