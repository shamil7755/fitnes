# Part four: every exercise that still has no animation

(Памятка помощникам на четвёртую часть: анимации всем оставшимся упражнениям, пачками по 10–20. На английском, чтобы читалось короче.)

Read `GUIDE.md` first; everything there holds except what is said here. The owner approved the look of the finished 587 animations and wants the rest **exactly as good**.

## Your lane and files

- You work in the worktree and on the branch named in your task (`D:\Fitnes\.claude\worktrees\laneN`, branch `laneN`). First command: `git merge --ff-only search`. Never leave the worktree, never push, never use `git stash`, `npx`, `npm install`, `FITNES_NOW`.
- `node scripts/moves/task.mjs <pack>` prints your exercises: number, name, gear, catalogue text, working muscles, similar finished moves with the file of their solver, and whether a still pose exists. `--done` prints only what is missing.
- Move ids are **`n<catalogue number>`** (`n1625`): solver key, `id:` in the texts, json and pictures. Files: `scripts/moves/<pack>.mjs`, `scripts/moves/lib/<pack>*.mjs`, `src/body/moves/<pack>.ts`, `src/body/gear/<pack>.ts` (already registered, empty). Gear kinds must have unique names: prefix new ones with something specific and check `grep -rn "kind: '" src/body/gear | grep <name>`.

## Work in batches — the computer is the bottleneck, not you

1. Read the task, group the exercises into 3–5 families, read only the solvers you will reuse. Most exercises are variants of finished ones: import the finished solver, change grip, angle, stance, load, tempo. If a solver has no parameter you need, wrap it in your own lib file; do not edit shared files.
2. Write the solvers of the whole pack as small parametric functions, then bake **all ids in one command**. Read the numbers.
3. `node scripts/moves/review.mjs .shots/r <ids or pack>` → sheets with four exercises each: three views, both extreme poses. Look at them critically, fix, bake and render again **only the ids you changed**.
4. Close-ups for every contact that is not inherited unchanged from a finished exercise: hands, feet, knees, pads, straps, chains. Collect them for the whole family in **one** `close.mjs` command (many ids, times and views → one captioned sheet, see its header); `shoot.mjs` is only for a single extra look.
5. **Judge the motion, not only the ends:** `node scripts/moves/strip.mjs .shots/strip <ids or pack> --name=<pack>` prints ten moments of the whole loop per exercise, one line each (18 moves take 8 seconds). Look for jerks, detours of the hands or the bar, lost contact, limbs that pass through each other.
6. `node scripts/moves/frame.mjs <ids or pack>` tells whether gear or body leaves the frame at any moment (the frame is fitted to the body and to the gear during `up`). Cure: `fit: [seconds]` in `extra`, next to `levels`. `ready.mjs` runs it too.
   `node scripts/moves/twitch.mjs <ids or pack>` finds single-frame jumps that neither sheets nor strips show: a joint that moves or turns much more in one frame than in the frames before and after it (a knee, a heel or a hand that snaps over when the side or the support changes). `ready.mjs` prints the same list as a hint. `bake.mjs` now removes most of them itself: it spreads the jump over the neighbouring frames and keeps hands and feet exactly where they were («сглажены рывки: …»; `--raw` switches this off). What it could not cure it prints as «РЫВКИ ОСТАЛИСЬ: …»: there the hand or the foot itself jumps, so the solver has to be fixed. Blows, jumps and throws may have a fast frame for a reason; anything else, make it smooth. Moves baked before this tool came: `node scripts/moves/heal.mjs <ids or pack>` cures the finished files without solving again.
   A gear `kind` must be unique in the whole project: before you name a new one, `grep -rn "kind: '<name>'" src/body/gear`.
7. Texts for the whole pack; `pictures.mjs`, `clash.mjs`, `ready.mjs` with all ids in one command each. Commit after each family, not only at the end.
   `clash.mjs` now looks at the whole loop (every second frame), not only at seven moments: a contact that lasts a moment on the way, a dumbbell brushing a thigh or a bar passing through a knee, is listed too, with its frame. It compares only the body with the gear. For free weights that come near each other, a bench or a rack, also run `node scripts/moves/gear.mjs n<id>…`: it finds one piece of gear inside another. Ignore its lines about cables, bands, chains, and plates on guide rods: those touch by design.
   `node scripts/moves/support.mjs <ids or pack>` checks the opposite mistake, which no other program sees: a still foot or knee that nearly touches the floor, the mat or a step but hangs over it, and a part of the body that is more than 1 cm below the floor. It cannot tell a foot that is lifted on purpose: skip such a line, cure the others.
   `node scripts/moves/bandturn.mjs <ids or pack>` finds the frames where a band (`kind: 'band'`) turns over, comes out of the other end of the fist or goes round a leg on the other side within one frame; neither sheets nor strips show it. `bake.mjs` prevents most of this itself («лента перескакивала … и закреплена: …»). What it could not cure it prints as «ЛЕНТА ПЕРЕСКАКИВАЕТ: …»: there the fist rolls round the band, or the band pulls now across a leg, now along it, so the solver has to be changed (a band tied round both ankles: `tiedBand` in `lib/legmach-curls.mjs`).
   `node scripts/moves/self.mjs <id …|pack> --look` finds a part of the body passing through another one (elbow through elbow, hand through thigh), which `clash.mjs` does not see. Run it once
   per family and once for the whole pack. It prints the depth, the moment and a ready `close.mjs` command. Soft contact in deep folds and thighs pressed together (20–50 mm) is normal when it
   cannot be seen from outside; a part that visibly comes out of another one is a mistake. For a free hand or elbow give the elbow direction explicitly through the whole path.

One heavy command at a time. A pack normally takes 40–70 of your steps.

## Quality bar

- The movement matches the catalogue text **and** standard technique. When they disagree, follow safe technique and say so in the report. A variant must show what makes it a variant (grip, pause, chains, angle, one arm …) — in the pose, in `alt` and in the first tip.
- Gear is complete and believable, stands on the floor, never cuts through the body; plates, chains, bands and cables move with the load. Hands close around handles with natural fingers; feet stand flat unless the exercise says otherwise; nothing floats.
- One-sided exercises work with the right side (x < 0) unless the technique needs alternation. Alternating exercises show both sides in one loop.
- Holds and stretches: a slow way in, a visible hold, a way out (GUIDE section 4). Breathing or isometric exercises: small but visible movement.
- Breath in the beats: strength work: exhale on the effort, inhale on the return. Stretches, forward bends, side bends and twists: exhale into them, inhale out. Backbends and chest openings: inhale into them. Holds: «дышите ровно». A breath the catalogue text names wins.
- Olympic lifts, throws, jumps: the real phases in the right order, natural speed (a pull lasts under a second), the bar close to the body, a stable finish; then a calm way back to the start.
- `levels` agree with the muscles printed by `task.mjs`: main groups 0.8–1, helpers 0.4–0.6, nothing else above 0.35.
- Partner, dog-eared or exotic gear (tyre, stone, sled, rope …): build it simply but recognisably. If a partner is needed, show only what touches the person (hands or a towel), not a second figure.
- If an exercise is really the same as a finished one (same movement, gear, grip, body position), do not make a copy: put it in the report as `same: <number> → <id>`.

## Definition of done

`ready.mjs <all ids>` ends with «ГОТОВО»; you have looked at the final review sheets and at the close-ups; `node scripts/moves/review.mjs .shots/final <pack> --name=<pack>` has been run last, so that the sheets show the final state; `node scripts/moves/task.mjs <pack> --done` prints nothing except the `same` ones; everything is committed, no `_*` files left.

Final message, short: `pack — done N of M`; `same:` list; what is imperfect or doubtful, honestly, with ids; new gear and lib functions that others can reuse. No table of numbers.
