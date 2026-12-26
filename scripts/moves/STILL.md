# Still pictures: exercises without an animation

(Инструкция для помощников, которые делают неподвижные картинки. На английском, чтобы читалась короче.)

The owner wants a still picture for the most common exercises that have no animation: **one pose, no motion**, exactly in the style of the
animated ones. It is shown in the exercise list (about 95 px) and large in the «?» window. The two approved samples are numbers 800 and 680
(`scripts/moves/stills.mjs`, `public/stills/`). Quality bar: correct technique, natural hands and joints, gear visible in full, no body part
through gear. The owner zooms in and has rejected claw-like fingers and torn-looking joints.

## Read first
`scripts/moves/GUIDE.md` sections 1, 3, 4, 5, 6 (world, skeleton signs, library, gear, lessons); its pipeline, rhythm and tips rules are for animations and
do not apply here. Then `scripts/moves/lib/still.mjs` and `scripts/moves/stills.mjs`. Your numbers: `scripts/moves/still-packs.json` → your pack.
Names and descriptions: `src/data/exercises.json` (index 1 and 4); numbers 90000–90999 are rows of `src/data/extra.ts` (row = number − 90000).

## Your files only
- `scripts/moves/still-<pack>.mjs` — `export const moves = { 's<number>': (fig, log) => … }`, one per exercise (`s` + catalogue number, with quotes).
- `src/body/stills/<pack>.ts` — `import type { Stills } from '../stills'; export const stills: Stills = { <number>: { alt, view: { az, el } }, … };`
  `alt`: one Russian sentence, 25–200 characters, says what is drawn. A file is picked up automatically, nothing to register.
- `scripts/moves/lib/still-<pack>*.mjs` if you need shared helpers.
- `src/body/gear/stills/<pack>.ts` only for gear that does not exist yet: `export const GEAR = { kind: builder }` (builder `(k: Kit, g) => void` as in the other gear
  files). It is not part of the app, only of the drawing page. Keep it simple but believable.
- generated `public/stills/s<number>-<theme>.webp`.

## Fast way of working
1. **Derive, do not solve anew.** Most exercises are relatives of finished animations: `import { moves as X } from './<pack>.mjs'`, run the finished solver, take one frame with
   `freeze(res, frameAt(res, 'top' | 'low' | 0…1), { gear, levels })`; `mix` takes the left half from another frame; pass other parameters (grip, angle, load, support) to the same
   solver function; or pose a `Body` yourself and return `cycle(b, log, { rhythm: ONE, pose, levels, gear })`. For gear use `grep -n "kind: '" src/body/gear/*.ts`.
2. Choose the **one pose that people recognize** (usually the end or the middle of the effort; for swings, throws and runs the characteristic moment), and a view where the gear, the
   working muscles and the difference from the similar exercises are readable at 95 px. If it is still the same picture as its relative, change phase or view so that it shows what is special.
3. Write several exercises, then `node scripts/moves/still.mjs <n n n …> --look` → one sheet in `.stills/look/`. **Look at it with Read**, fix, repeat only for the bad ones.
4. Hands, feet and contacts: `node scripts/moves/still.mjs <n> --close=az:el:x:y:z:dist,…` (dist ≈ 1.4 = one hand) for new grips; for reused grips one check per type is enough.
   `node scripts/moves/clash.mjs s<n> … --dir=.stills` for poses with gear or touching body parts: metal ≤ 3 mm, soft pads ≤ 20 mm.
5. When a group is good: `node scripts/moves/still.mjs <n n n …>` (five themes), commit. At the end `node scripts/moves/still-ready.mjs <pack>` must say «ГОТОВО».
Target: 2–3 looks per exercise. Batch everything; the drawing program waits in a queue.

Standing poses: centre of mass over the feet unless the body is in flight or moving; feet flat; gaze natural; free limbs relaxed. A partner is never drawn as a second person: choose the
version without a partner, or draw only what is needed (a ball, a pad). Water: use the existing calm water gear if there is one, otherwise a simple translucent surface in your gear file.
Balls, ropes, bands and cables really touch the hands or feet and are taut where they should be.

## Special cases
- The exercise turns out to be **exactly** the same as one that already has an animation (`src/body/moves/*.ts`): do not draw it; report `<number> = <number of the animated one>`.
- Exactly the same pose as another still of yours: report it the same way and draw once.
- It cannot be shown sensibly by one pose: replace it with the next most common exercise from `node scripts/moves/still-list.mjs <group>` that is in no pack of `still-packs.json`, and report
  the replacement (edit only your own pack's line).

## Rules
Work only in your worktree, never `cd` elsewhere. Never use npx, npm install, git stash, git push or FITNES_NOW (the queue keeps the load at 85 %). Always `timeout: 600000` for the scripts. Commit after every 5–8
finished pictures (`git add -A scripts/moves src/body public/stills`; message ends with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`). Stop only processes you started. Do not ask questions, do not start other agents.
Final sheets of the whole pack: `node scripts/moves/still.mjs <pack> --look --baked`, leave them in `.stills/look/`.

Final message, short, for the coordinator: branch and worktree; how many done; replacements and «same as»; what is imperfect or doubtful, honestly; what you did not check; the paths of the final sheets.
