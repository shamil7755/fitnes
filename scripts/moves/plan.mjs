// Что сделано и что осталось: node scripts/moves/plan.mjs [раздел …] [--left]
// В каждом разделе сначала популярные (src/data/popular.ts), потом ещё по 20 — отобраны по распространённости из остального каталога.
// --left — перечислить упражнения без анимации.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

/** Ещё по 20 в каждый раздел, где популярные уже сделаны. Одно упражнение может стоять в двух разделах. */
export const MORE = {
  chest: [705, 712, 195, 198, 343, 223, 433, 1433, 348, 203, 984, 566, 423, 861, 1251, 340, 1372, 817, 755, 813],
  triceps: [833, 597, 1352, 122, 465, 447, 782, 236, 783, 337, 1117, 567, 819, 365, 277, 226, 1348, 708, 854, 1257],
  biceps: [346, 114, 183, 733, 878, 1719, 224, 324, 463, 514, 1159, 219, 867, 178, 780, 1339, 123, 592, 238, 1094],
  lats: [1438, 1439, 857, 35, 357, 841, 848, 865, 516, 596, 993, 84, 228, 706, 985, 653, 424, 459, 1046, 1053],
  shoulders: [58, 761, 1084, 657, 776, 1416, 896, 594, 124, 298, 294, 289, 1060, 570, 749, 965, 266, 118, 39, 747],
  abs: [693, 1101, 1674, 1363, 1687, 1019, 1281, 192, 1118, 956, 197, 261, 182, 2, 757, 531, 246, 546, 917, 650],
  glutes: [51, 1412, 691, 1565, 1399, 302, 1500, 1517, 1353, 1116, 1106, 1104, 963, 564, 1277, 1411, 1345, 326, 1109, 1362],
  quads: [94, 247, 303, 54, 931, 240, 1507, 522, 721, 930, 283, 528, 101, 877, 868, 687, 976, 1361, 827, 65],
  hams: [1414, 797, 380, 774, 34, 301, 598, 880, 1256, 1119, 1398, 1143, 610, 719, 36, 547, 1237, 995, 1065, 1432],
  calves: [1133, 1061, 1403, 57, 910, 135, 717, 243, 1182, 760, 607, 138, 1208, 1207, 1732, 1667, 1205, 1224, 1206, 1525],
  traps: [621, 387, 765, 720, 846, 845, 704, 134, 132, 166, 60, 726, 581, 206, 724, 163, 100605, 241, 1673, 1165],
  lowerback: [333, 852, 645, 206, 581, 193, 305, 36, 1560, 1176, 1250, 100365, 100366, 100525, 1093, 1335, 1498, 598, 1256, 880],
  forearm: [874, 638, 533, 534, 651, 133, 659, 536, 786, 535, 652, 271, 779, 545, 948, 920, 1165, 1489, 592, 591],
  adductors: [100482, 100493, 1394, 1277, 115, 673, 100519, 100486, 100289, 1184, 1517, 1500, 548, 100522, 100439, 100204, 1353, 62, 325, 674],
  neck: [100213, 161, 100613, 100651, 675, 100146, 100147, 100148, 100222, 100775, 100769, 100774, 1132, 1129, 1131, 1125, 1126, 1676, 1124, 1123],
  yoga: [90000, 90002, 90008, 90010, 90011, 90013, 90014, 90015, 90017, 90018, 90019, 90021, 90022, 90023, 90024, 90025, 90026, 90032, 90036, 90037],
  pilates: [90046, 90048, 90049, 90052, 90054, 90056, 90057, 90058, 90059, 90060, 90061, 90062, 90068, 100250, 100251, 100245, 100247, 100249, 100241, 100246],
  stretch: [790, 820, 402, 487, 789, 734, 393, 330, 313, 159, 675, 872, 100145, 100166, 100164, 100154, 100174, 773, 293, 843],
  cardio: [1157, 583, 268, 1105, 1230, 1358, 661, 1147, 1258, 1303, 1360, 563, 1359, 918, 695, 1596, 1386, 1638, 1610, 1013],
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith('--')), left = args.includes('--left');
  const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
  const [{ MOVES }, { SAME }, { POPULAR }, { GROUPS }, { EXTRA }] = await Promise.all(['body/moves/index', 'body/moves/same', 'data/popular', 'data/catalog', 'data/extra'].map((f) => server.ssrLoadModule(`/src/${f}.ts`)));
  await server.close();
  const names = new Map([...JSON.parse(fs.readFileSync('src/data/exercises.json', 'utf8')).map((r) => [String(r[0]), r[1]]), ...EXTRA.map((r, i) => [String(90000 + i), r[0]])]);
  const all = { popular: new Set(), more: new Set() }, had = (k) => k in MOVES || SAME[k] in MOVES;
  for (const { id, name } of GROUPS) {
    if (only.length && !only.includes(id)) continue;
    const parts = { popular: (POPULAR[id] ?? []).map(String), more: (MORE[id] ?? []).map(String) };
    for (const k in parts) for (const e of parts[k]) all[k].add(e);
    const say = (list) => `${list.filter(had).length} из ${list.length}`;
    console.log(`${parts.popular.length && parts.popular.every(had) ? '✓' : ' '} ${name}: популярные ${say(parts.popular)}${parts.more.length ? `, ещё ${say(parts.more)}` : ''}`);
    if (left) for (const k in parts) { const rest = parts[k].filter((e) => !had(e)); if (rest.length) console.log(`     ${k === 'more' ? 'ещё' : 'популярные'}: ${rest.map((e) => `${e} ${names.get(e) ?? ''}`).join('; ')}`); }
  }
  const pop = [...all.popular], more = [...all.more].filter((e) => !all.popular.has(e));
  console.log(`\nВсего без повторов: популярные ${pop.filter(had).length} из ${pop.length}, ещё ${more.filter(had).length} из ${more.length}; повторов под другими названиями с анимацией: ${Object.keys(SAME).filter(had).length}`);
}
