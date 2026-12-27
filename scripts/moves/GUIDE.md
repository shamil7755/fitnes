# Guide for helpers: 3D exercise animations

(Инструкция для помощников, которые делают анимации упражнений. На английском, чтобы читалась короче.)

The app is a Russian workout diary (React + three.js). Each exercise gets a 3D animation (opened with «?») and a still
picture for the list. The figure is one rigged body; motion is *computed* by our own solver scripts, never drawn by hand.
The owner approved the chest, biceps, triceps and lats sets and wants everything else **exactly in that style**: correct
technique, natural hands and joints, the bench / bar / machine visible in full, smooth motion. The owner zooms in, and has
rejected "claw" fingers and torn-looking joints before.

## 1. Where you work

- You are in your own git worktree (a copy of the project inside `D:\Fitnes\.claude\worktrees\…`). Stay in it: never `cd`
  to `D:\Fitnes` itself and never write there. First command: `git merge --ff-only main` (brings the shared code), then check
  `ls scripts/moves/GUIDE.md`.
- `node_modules` lives in `D:\Fitnes\node_modules`; Node finds it by itself. **Never run `npm install` or `npx`**, never
  create or link `node_modules`. TypeScript: `node D:/Fitnes/node_modules/typescript/bin/tsc --noEmit -p .`
- You own only your package's files (names are in your task): `scripts/moves/<pack>.mjs`, optional `scripts/moves/lib/<pack>*.mjs`,
  `src/body/gear/<pack>.ts`, `src/body/moves/<pack>.ts`, plus generated `src/body/moves/<id>.json` and `public/moves/<id>-*.webp`.
  `gear/index.ts` and `moves/index.ts` already list your (empty) files. Do not edit shared files (lib/body.mjs, kit, other packs,
  app screens). If a tiny *additive* change to a shared file is unavoidable, keep old results byte-identical and name it in the report.
- Commit to your branch after **every finished exercise** (`git add -A src/body public/moves scripts/moves && git commit -m "<pack>: <id>"`,
  end the message with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`). Never push, never touch version numbers, `dist`,
  the preview server or other branches. Stop only processes you started.
- The computer is shared by several helpers and by its owner, who allowed **at most 85 % load**. Heavy scripts queue by themselves («жду очереди»)
  and may wait several minutes before they start: always pass `timeout: 600000` (or run them in the background), never start the same script again
  because it seems slow, never bypass the queue. Batch ids: one `gallery` call for 3 ids is much cheaper than three calls. Do not look at the
  same picture twice, do not render more views than you will really look at. Your own `_*.mjs` probes: keep them short, one at a time.
- Test pictures go to `.shots/` in the worktree (git-ignored). Temporary scripts: `scripts/moves/_*.mjs`, delete them before committing.
- Do not ask questions; pick the sensible option and mention doubts in the report. Do not start other agents.

## 2. Pipeline

1. `scripts/moves/<pack>.mjs`: `export const moves = { '<id>': (fig, log) => … }`. The function returns `{ frames, tempo, extra }`
   (normally whatever `cycle()` returns). `<id>` is a short English slug, unique in `src/body/moves/*.json`.
2. `node scripts/moves/bake.mjs <id …>` → `src/body/moves/<id>.json`; read the log: palms off the handles must be ≤ 0.1 mm, «самый
   резкий сдвиг» (second difference between frames) normally < 20 mm, no «НОГА НЕ ДОСТАЁТ», wrist within ±32°.
3. Texts in `src/body/moves/<pack>.ts` (section 7). Views come from there.
4. `node scripts/moves/gallery.mjs .shots/g <id …> --times=0,1.2,2.4 [--views=35:12,90:6] [--size=330]` → `.shots/g/<id>.png` (rows = views,
   columns = times). **Look at it with Read** (absolute path). Then close-ups of every contact (hands, feet, knees, pads):
   `node scripts/moves/shoot.mjs <id> .shots/c --views=az:el:x:y:z:dist,… --times=0,1.5 --size=520x420` and
   `node scripts/moves/sheet.mjs .shots/c .shots/c.png 3 520`; dist ≈ 1.3–1.6 shows one hand. **Several exercises or views at once: `close.mjs`** —
   `node scripts/moves/close.mjs .shots/hands.png n47+n49@0,1.5=60:15:-0.27:0.85:-0.12:1.5,-50:25 n102@0=90:10` gives one captioned sheet for one queue turn. View: az 0 = from the front, 90 = from the
   person's right (they face right), 180 = from behind; el = height in degrees.
5. `node scripts/moves/pictures.mjs <id …>` → five theme pictures of the first view at t = 0.
6. `node scripts/moves/ready.mjs <id …>` → everything must be «ДА» and end with «ГОТОВО». It runs tsc, collisions (`clash.mjs`), texts, pictures,
   loop closure. Collisions with metal must be ≤ 3 mm; soft pads may be pressed up to ~20 mm.

Work order: finish one exercise completely, look at it critically, then reuse its approach for the rest. Typical effort: two to four looks per
exercise; do not polish what cannot be seen.

## 3. World and skeleton

Metres, y up, floor y = 0, the person faces +z, **right side is x < 0**. Angles in degrees. Everything is solved for the right side; left = mirror
(`b.mirror('r', ['arm','leg'])`) unless the move is one-sided.

- Upper arm 0.2708, forearm 0.2476, wrist → handle ≈ 0.08, thigh 0.4223, shin 0.3995, hip → shoulder ≈ 0.50, shoulder joint x ±0.161
  (±0.19 with arms hanging) at 1.38 m standing, hip joint x ±0.087 at ≈ 0.875, head top 0.33 above the shoulder, chin ≈ +0.10, head half-width 0.084,
  knee height sitting ≈ 0.485. Straight arm shoulder → handle ≈ 0.60. `lib/hang.mjs` `span(bend)` = shoulder–wrist distance.
- Signs (+): `pitch`/spine/neck/pelvis `flexion` = bend forward, `side_bend` = tilt to the person's left, `rotation` = turn to the left. A number for
  `spine`/`neck` applies to **each** joint; an array goes bottom → top (spine 5, neck 3). Thigh/upper arm: `flexion` forward, `abduction` outward,
  `rotation` outward. `shin.flexion` = knee bend. `foot.dorsiflexion` + = toes up (pointed foot ≈ −45), `toes.extension` + = toes bend up.
  `hand.flexion` + = palm side, − = back of the hand; `deviation` + = to the little finger. `supination` 0 = palm forward, −90 neutral, −175 palm back.
  Scapula: `protraction` + forward, `elevation` + up.
- Handle direction for the right hand is given **from the thumb to the little finger**: overhand grip on a bar in front = −X (`OVER`), underhand = +X
  (`UNDER`), neutral overhead = +Z, neutral with the arm hanging = −Z, neutral fist in front with the thumb up ≈ (0,−1,−0.1).

## 4. Library (`scripts/moves/lib`)

Read before you start: `body.mjs` (all), `base.mjs`, `cycle.mjs`, first 45 lines of `kit.mjs`, and the finished exercise closest to yours.

- `body.mjs` — `new Body(fig, { grip, offset, slant })`; `b.pitch/yaw/roll/shift/pelvis/spine/neck/arm[s]/leg[s]`; `step/steps` (feet flat, on toes with
  `heel`, on a tilted plate with `tip`), `legTo` (exact two-bone leg: ankle point, foot rotation, knee pole; returns `miss` if too short), `heelOn`, `arch`,
  `com(load)` centre of mass, `hipsAt`, `rest(part, n, d, sink)` push the body until a patch touches a plane, `gap`, `patch(name, regex, filter)`, `lie` (on a bench/pad),
  `setArm`, `aim`, `aimAt`, `reach(s, errors, opts)` (least-squares arm solver, keeps continuity between frames), `plant` (exact hand rotation), `grip`, `upright`,
  `mirror`, `repeat`. Error helpers `at`, `along`, `facing`, `elbowTo`; `taking(phases)` = alternating sides rhythm; `toLine` = skin-to-bar distance.
- `kit.mjs` — `V, rad, deg, lerp, s5, round, tempo(phases)`. (`Man` there is the older class: use `Body`.)
- `base.mjs` — `stand` (feet flat, centre of mass over the feet incl. load), `sit`, `onBench`, `inclineGear`, `kneeling(fig, drop)` (foot rotation when the shin lies on
  a support), `elbowOnly`, `ezAxis/ezBar`, `onThigh` (hand resting on a thigh).
- `cycle.mjs` — `cycle(b, log, { rhythm, pose(u, t), levels, gear(frames, tracks), grips })`: `pose` sets the whole body for phase value u and returns
  `{ at: { r: point }, tracks: { bar, lever, … } }`. One warm-up lap makes the loop close.
- `elbow.mjs` (`elbows`: only the elbow works; `dumbbells(kg)`), `row.mjs` (`row`, `press` = bring a bar to the skin, `trunk`, `axisOf`, `curve`), `hang.mjs` (`pullUp`, `legs`),
  `lying.mjs` (barbell press), `hands.mjs` (`openHand`, `planted`, `cup`, `dress`), `grip.mjs` (`gripFor(fig, radius, slant)` = fingers for any handle thickness), `cable.mjs`
  (`wheelOf`, `shortest`, `barEnd`), `solve.mjs` (`minimize`, `root`).
- Solvers written for later packages; read the comments first (`grep -nE '^(//|/\*\*| \*|export)' scripts/moves/lib/<file>.mjs`):
  `hinge-bar.mjs` (`pull` = bar hanging in front of the legs, from the floor or not; `carry` = bar on the back), `legs-sled.mjs` (carriage on rails, `hold` = hand on a fixed
  handle), `traps-shrug.mjs` (`Girdle` = Body whose scapula also turns up; `shrug`), `traps-walk.mjs` (`gait`, `stroll` = walking on the spot, `wayTrack`), `wrists-lap.mjs`
  (`onLap` = forearms on the thighs, `wristCurl`), `kick-foot.mjs` (`swing` = free leg, `lowest`), `kick-cuff.mjs` (`cuffOn` = ankle cuff for a cable). There may be newer ones: `ls scripts/moves/lib`.
- Good examples: `back.mjs` (`barbell-row`, `dumbbell-row`, `seated-cable-row`, `dumbbell-pullover`), `triceps.mjs` (`bench-dips`, `dumbbell-kickback`), `biceps.mjs`, `push-up.mjs`.

Rhythm: phases `{ id, dur }` with ids `up` = effort, `top` = pause at the end of effort, `down` = return, `touch` = stretched pause, `hold` = static hold; optional `side: 'r'|'l'`.
u = 1 at the end of effort, 0 when stretched. **t = 0 is the list picture**: start the cycle at the most recognizable pose. Usual repetition 3.6–4.5 s: effort 1.2–1.5, pause
0.3–0.4, return 1.8–2.2, pause 0.3. Static poses (planks, yoga, stretching): `hold` 3 s (with barely visible breathing: ±0.3–0.5° in the upper spine) → `down` 1.6–2 s out of the pose →
`touch` 0.4 s → `up` 1.6–2 s back in. Extra moving numbers go to `tracks` (one array per frame; 7 numbers = point + quaternion).

`levels`: 0…1 per muscle or body part, only what works: main 1, helpers 0.4–0.6, stabilizers 0.2–0.35; `name@r` / `name@l` for one side. Parts: abs, obliques, lower_back,
upper_back, chest, trapezius, teres, neck, front_deltoids, back_deltoids, biceps, brachialis, triceps, forearm, gluteal, quadriceps, abductors (= inner thigh adductors), hamstring, calves,
soleus. Muscles: see `src/body/muscles3d.ts` (rectus_abdominis, external_oblique, erector_spinae, trapezius_upper/middle/lower, rhomboids, deltoid_anterior/lateral/posterior, gluteus_maximus/medius/minimus,
rectus_femoris, vastus_*, adductor_*, biceps_femoris_long/short, semitendinosus, semimembranosus, gastrocnemius_medial/lateral, soleus, tibialis_anterior, iliacus, psoas_major …).

## 5. Gear (`src/body/gear`)

Existing kinds (parameters in the interfaces): free.ts — `bench` (alone, at), `incline` (adjust), `rack`, `barbell` (track `bar`: [y, z, spin]), `ezbar`, `dumbbells` (tracks grip/gripL), `dumbbell`
(track `bell`), `dipbars`, `mat`; machines.ts — `pecdeck`, `chestpress`, `crossover`; cable.ts — `column` with hold bar/rope/v; benches.ts — `preacher`; pull.ts — `pullup` (ahead), `latpull`, `rowbench`, `tbar`, `gravitron`; cable.ts `column` also takes `hold: 'cuff'`; kick.ts — `glutekick`, `grabbar` (handrail on the column); legs-press.ts — `legpress`,
`hacksquat`; stations.ts — `reversepec`, `shoulderpress`; traps.ts — `walkway` (moving floor strip), `levershrug`; wrists.ts — `shortbar`. The newest list: `grep -n "kind: '" src/body/gear/*.ts`.

New gear goes to your `gear/<pack>.ts`: an interface with `kind` and a doc comment in Russian, a builder `(k: Kit, g) => void`, then list both at the bottom (`export type XGear = A | B; export const X = { a, b };`).
Build from kit parts (`box, beam, bar, tube, rod, cushion/pad, handle, pulley, cable, stack, feet, knob, badge`) with real dimensions. Reuse `station` (machines.ts: seat, back, weight tower), `tower` (pull.ts),
`loaded` + `PLATES` + `SHAFT` (free.ts: plates on sleeves), `leave`, `clip` (cable.ts). Conventions: 70 mm square posts (`mat('frame')`), pads `mat('pad')` 60–75 mm thick, rubber feet, steel guide rods, visible
weight stack with cable and pulleys, believable frame that would really stand. Everything that moves: push a function to `k.poses` (reads `bar`, `lever`, `grip`, `at.<track>`), set `userData.moving = true` on moving groups
(`userData.live` on cables), and push reach points to `k.reach` so the camera fits them. Side parts that can hide the person: `mat(name, side)`; they fade in side view. Machines must be shown completely and must not hide the working muscles in the first view: choose the view, and put the tower in front of
or behind the person accordingly. Look at `pull.ts` for a full example.

## 6. Lessons already paid for

- Solve position + handle direction + elbow pole; never set wrist angles by hand. Near a straight elbow the solver bends the wrist instead: start from a bent arm and add an unknown shift along the pull plus the
  error `(elbow − straight) * 3` (see `row.mjs`). `slant` 6–16 keeps wrists straight on a bar. The elbow pole should have almost no x part for an underhand grip.
- Step continuously: solve frame after frame from the previous result; if a pose jumps, warm up through intermediate poses, or use distance/elbow share instead of raw u (`byElbow`, `share` in `row.mjs`).
- Standing work: feet flat, centre of mass (with the load) over the mid-foot at every frame. Knees point where the toes point. Heels stay on the floor unless the exercise lifts them.
- Hinge/squat bars: bring the bar to the skin with `press`/`toLine` (gap = bar radius + 3–5 mm), do not guess.
- «Palms 0.00 mm» only says that the handle passes through the palm. It does not notice a hand turned across the bar or a thumb on the wrong side: look at a close-up of every
  grip, and run `clash.mjs <id> --all` once (hands included; fingers sink 7–11 mm into a handle, that is normal).
- Soft contact: sink 15–20 mm on pads, 2–5 mm on the floor. Nothing floats and nothing passes through the floor: check the lowest body point.
- Loose hands: fingers softly curled (small `flexion`), never flat like a board or clawed. Flat palm on the floor: `openHand` + `planted`.
- The free arm/leg also needs a natural pose. Head follows the spine line; the neck never bends sharply.
- For back/glute exercises the best first view is from behind at an angle (az 130–150); for front muscles az 30–50. Lying: az 50–75, el 14–20. Hinges with a bar on the back are also shown from behind. A close-up second view is allowed when only a small part works
  (`view: { az, el, at: [x, y, z], dist }`, dist ≥ 1.6). The picture is square: the whole scene must be recognizable at 80 px.

## 7. Texts (`src/body/moves/<pack>.ts`)

Key = catalogue number, or the exact name for the starter exercises. Fields: `id`; `alt` (what is drawn, one sentence); `views`: exactly three, the first is «Общий вид», others like «Сбоку», «Спереди», «Сзади»; `beats` (use `LIFT`/`LOWER`
from types.ts when they fit; every phase id of the move must appear in some beat; for holds «Удержание — дышите ровно» + «Выход и вход»); `works`: [main muscles, helpers]; `tips`: exactly five short Russian sentences-pairs (≤ 170 characters each) in the
tone of `lats.ts`/`chest.ts`: starting position, the movement, end point, tempo («около двух секунд»), typical mistake or safety. Plain Russian, no jargon, no English, no exclamation marks, «вы»-form, letter ё. The tips must match what the animation shows
(grip, angles, support). Check the technique in your knowledge of standard coaching sources; the catalogue text for the exercise is in `src/data/exercises.json` (index 4 of each row) or `src/data/extra.ts`.

## 8. Definition of done and report

Done = every exercise of the package: `ready.mjs` says «ГОТОВО», you have looked at the gallery sheet and at close-ups of hands/feet/contacts and they look natural, everything is committed. Leave the final sheets in `.shots/final/<id>.png`
(gallery with the real views, 3 times).

Final message (short, it is read by the coordinator, not by the owner): branch and worktree path; table `id — catalogue key — palms mm / collisions / jump`; what new gear and lib files exist; what is imperfect or doubtful, honestly; what you did not check.

**Muscle roles.** Every strength exercise in the catalogue has its main and helping muscle groups in `src/body/roles.json`: sets, weight and percentages per muscle are counted from it (main 1, helping 0.5). For a new exercise write them to a file `{ "number": "chest|shoulders,triceps" }` (`"-"` if it is not a strength exercise) and run `node scripts/moves/roles.mjs file.json`; then `node scripts/load-check.mjs`.
