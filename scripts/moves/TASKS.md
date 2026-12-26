# Packages of the third part

(Задания помощникам на третью часть: ещё по 20 упражнений в каждый раздел и популярные в остальных разделах. На английском, чтобы читалось короче.)

Read `GUIDE.md` first. Each package below owns its files `scripts/moves/<pack>.mjs`, `scripts/moves/lib/<pack>*.mjs`, `src/body/gear/<pack>.ts`,
`src/body/moves/<pack>.ts` (empty files are already registered). Format: catalogue number → slug — what to show. Names and descriptions:
`src/data/exercises.json` (index 1 and 4), numbers 90000–90999 in `src/data/extra.ts` (row = number − 90000).

Rules for this part
- Most exercises are variants of finished ones: import the finished solver (they live in the pack files and in `lib/`), change grip, angle, load, support. Do not
  copy-paste big blocks and do not rebuild gear that exists: `grep -n "kind:" src/body/gear/*.ts` lists all kinds.
- A variant must look different from its relative where it really differs (grip width, bench angle, knees, load): the tips and `alt` say what is different.
- If two exercises in your list turn out to be exactly the same movement with the same gear, make one and report the other as «same as».
- The first view and t = 0 must make the difference readable in the 80 px list picture.

## pushups — push-ups
348 incline-push-up — hands on a bench edge, straight body · 203 decline-push-up — feet on a bench · 984 diamond-push-up — hands together, thumbs and forefingers form a diamond ·
566 wide-push-up — hands about 1.5 shoulder widths · 567 close-grip-push-up — hands under the chest at shoulder width or a little narrower, elbows along the body · 1372 clap-push-up — explosive, hands leave the
floor and clap, soft landing (flight is short; the feet stay) · 90091 knee-push-up — knees on the mat, straight line knees–head, shins up or lying · 100792 knuckle-push-up — on fists, straight wrists · 1117 floor-dips — sitting, hands behind the
hips, feet flat, pelvis off the floor, elbows bend back · 90059 pilates-push-up-prep — see the text in extra.ts.
Reuse `push-up.mjs` (hands planted, straight body), `bench` gear for the raised versions. Watch wrists (never beyond the skeleton limits), shoulder blades, the lowest point: chest a few centimetres above the floor.

## presses — bench and floor presses
195 decline-bench-press — barbell, bench tilted head-down ≈ 15°, legs hooked behind rollers · 198 decline-dumbbell-press · 861 wide-grip-bench-press — clearly wider grip than `bench-press` · 223 neutral-dumbbell-press — palms face each other ·
1251 hex-press — two dumbbells pressed together the whole time · 343 incline-dumbbell-fly — 30° bench · 277 floor-press — lying on the floor, bent knees, elbows touch the floor softly, barbell from low supports · 226 dumbbell-floor-press ·
365 jm-press — see the text · 819 tate-press — dumbbells, elbows out, dumbbell ends lowered to the chest.
Reuse `lib/lying.mjs`, `bench-press.mjs`, `dumbbell-press.mjs`, `dumbbell-fly.mjs`, `lib/elbow.mjs`; new gear: decline bench with leg rollers (keep it general, situps on it are made in `absgear`).

## cablefly — cables and machines for chest and shoulders
433 low-cable-fly — pulleys at the bottom, hands go up and together to chest/face height · 1433 cable-fly — pulleys at shoulder height · 340 incline-cable-fly — on an incline bench between two low pulleys · 755 cable-chest-press — standing, split stance,
handles pressed forward · 817 svend-press — standing, a plate squeezed between the palms and pressed forward · 423 incline-chest-press-machine — lever machine with an inclined back · 124 cable-rear-delt-fly — crossover, cables crossed, arms open backwards ·
324 high-cable-curl — crossover, arms out at shoulder height, both elbows bend.
Reuse `crossover` gear and `crossover.mjs` (height of the pulleys is a parameter; if it is fixed, add your own kind), `chestpress`/`station` for the machine, `loaded`/`PLATES` for the plate.

## pushdowns — triceps on cables and dips
833 v-bar-pushdown · 597 reverse-grip-pushdown — palms up · 1352 overhead-rope-extension — back to the column, slight lean, elbows beside the head · 122 one-arm-pushdown — underhand single handle · 1348 cable-triceps-kickback — bent over, low pulley, one arm ·
465 triceps-machine — seated, lever arms, elbows on a pad · 854 weighted-bench-dips — two benches or bench + feet on the floor, a plate on the thighs (as in the text) · 1257 assisted-dips — gravitron, knees on the pad.
Reuse `triceps.mjs`, `cable.ts`, `gravitron`, `bench-dips`.

## skulls — overhead and lying triceps, barbell curls
447 lying-dumbbell-extension — two dumbbells, neutral grip · 337 incline-skull-crusher · 782 one-arm-overhead-extension — standing · 236 seated-one-arm-extension · 783 standing-overhead-extension — bar behind the head · 219 drag-curl — the bar slides up along the body, elbows go
back · 867 wide-grip-curl · 178 close-grip-curl.
Reuse `lib/elbow.mjs`, `triceps.mjs`, `biceps.mjs`.

## freecurls — dumbbell curls
346 incline-hammer-curl · 183 cross-body-hammer-curl — the dumbbell goes to the opposite shoulder, alternating · 878 zottman-curl — up with palms up, turn at the top, down with palms down · 1719 seated-dumbbell-curl — back supported · 224 dumbbell-curl — standing, both arms together ·
238 prone-incline-curl — chest on an incline bench, arms hang straight down · 733 spider-curl — barbell/EZ, chest on the steep side of the bench · 514 one-arm-preacher-curl.
Reuse `biceps.mjs`, `lib/elbow.mjs`, `incline`, `preacher`.

## cablecurls — cable and machine curls
114 rope-hammer-curl · 1159 cable-concentration-curl · 780 one-arm-cable-curl · 1339 bayesian-curl — back to the low pulley, arm behind the body · 592 reverse-cable-curl — overhand grip · 123 cable-preacher-curl — preacher bench in front of a low pulley · 463 preacher-curl-machine — seat,
arm pad, lever with handles, weight stack · 591 reverse-preacher-curl — EZ bar, overhand.
Reuse `biceps.mjs` (`cable-curl`, `preacher-curl`), `cable.ts`, `station`.

## trx — suspension straps and inverted rows
813 trx-push-up · 1094 trx-curl · 1053 trx-row · 357 inverted-row — body straight under a fixed bar at waist height, heels on the floor · 100728 wide-inverted-row — wide overhand grip.
New general gear `straps`: two straps from one anchor (door/ceiling frame visible in full), handles in the hands, taut at every frame; other packages reuse it. `hang.mjs` ideas for the rows (straight body line, chest to the bar).

## hangs — pull-up bar
1438 wide-pull-up · 1439 neutral-pull-up · 857 weighted-pull-up — belt with a chain and a plate · 35 band-pull-up — loop band from the bar under the feet/knee, stretches · 920 dead-hang · 621 scapular-pull-up — straight arms, only the shoulder blades · 100657 chest-to-bar-pull-up · 1101 hanging-knee-raise ·
1363 toes-to-bar · 1476 hanging-windshield-wiper — only if time allows.
Reuse `lib/hang.mjs`, `pullup` gear, `hanging-leg-raise` from `core.mjs`.

## muscleup — strength skills on bars
100661 bar-muscle-up · 100663 dip-bar-muscle-up — see the text · 100670 tuck-front-lever · 100683 l-sit — on parallel bars · 1674 captains-chair-knee-raise — forearms on pads, back supported.
Reuse `hang.mjs`, `dips.mjs`, `dipbars`, `pullup`. The transition of the muscle-up: solve hands fixed on the bar, elbows go from under to above the bar smoothly.

## pulldowns — cable back
841 reverse-pulldown · 848 v-bar-pulldown · 865 behind-neck-pulldown — head slightly forward, bar to the upper neck/ears level, no forced range · 516 one-arm-pulldown · 1046 rope-straight-arm-pulldown · 985 wide-cable-row — wide bar on the low row · 653 one-arm-cable-row · 424 lever-row — plate-loaded
machine with a chest pad and independent handles.
Reuse `back.mjs`, `latpull`, `rowbench`, `column`, `station`.

## rows — free-weight rows
596 reverse-barbell-row · 993 pendlay-row — trunk parallel to the floor, bar from the floor every time · 84 dumbbell-bent-row — two dumbbells · 228 incline-dumbbell-row — chest on the bench · 459 lying-t-bar-row — chest-supported machine · 1673 kelso-shrug — chest-supported, only the shoulder blades move ·
1060 dumbbell-upright-row · 387 kettlebell-sumo-high-pull.
Reuse `lib/row.mjs`, `back.mjs`, `traps.mjs`.

## smith — Smith machine
705 smith-bench-press · 712 smith-incline-press · 708 smith-close-grip-press · 1084 smith-shoulder-press — seated · 706 smith-row · 720 smith-upright-row · 704 smith-shrug-behind · 721 smith-split-squat — rear foot on a bench · 719 smith-stiff-deadlift · 717 smith-reverse-calf-raise — see the text.
Reuse the `smith` gear from `squat.ts` (vertical rails, hooks, plates) and the free-bar solvers; the bar moves strictly vertically (or along the rails), the body is placed accordingly.

## overhead — presses above the head
58 seated-barbell-press · 761 standing-dumbbell-press — palms forward or neutral as in the text · 747 alternate-dumbbell-press · 749 behind-neck-press · 965 landmine-press — bar end fixed at the floor, one arm · 570 push-press — short knee dip, drive, lockout · 294 plate-front-raise · 298 double-front-raise — dumbbells, both arms.
Reuse `delts.mjs`, `lib/delts-press.mjs`; landmine: `tbar` gear has the hinge at the floor.

## raises — side and rear delts
657 seated-lateral-raise · 896 bent-over-raise — standing bent over · 594 incline-rear-delt-raise — chest on a bench · 241 scaption — 30° in front of the side plane, thumbs up · 776 cable-lateral-raise · 289 cable-front-raise · 1416 lateral-raise-machine — seat, two lever pads on the forearms/elbows, stack · 100605 prone-t-raise — lying
face down on the mat · 1165 dumbbell-farmers-walk — reuse `farmers-walk`.
Reuse `delts.mjs`, `cable.ts`, `station`.

## rotators — small shoulder and trap work
266 cable-external-rotation — elbow at the side, 90° · 118 cable-internal-rotation · 39 band-pull-apart · 132 cable-shrug · 845 cable-upright-row · 846 band-upright-row — standing on the band · 134 calf-machine-shrug · 60 barbell-shrug-behind · 166 clean-shrug — hang position, explosive shrug (see the text) · 726 snatch-grip-shrug.
Reuse `traps.mjs`, `column`, `band` (bands.ts), the standing calf machine (calves.ts).

## situps — abs on the mat
693 sit-up — full sit-up, feet flat · 1687 v-up · 1019 scissors-abs — lying, legs straight, crossing or up and down as in the text · 1281 heel-touches — side to side · 956 hollow-hold · 182 cross-crunch · 917 legs-up-crunch · 650 seated-knee-tuck · 546 plate-twist · 100370 mcgill-curl-up — one knee bent,
hands under the lower back, only the shoulders lift · 100609 open-book — lying on the side, knees bent, the upper arm opens · 100610 pelvic-tilt — lying, small tilt of the pelvis.
Reuse `absfloor.mjs`, `lib/supine.mjs`.

## deadbug — core control on the mat
192 dead-bug — opposite arm and leg · 100348 dead-bug-heel-tap · 1093 bird-dog · 100352 bird-dog-crunch — elbow meets knee · 473 mountain-climber · 100396 cross-body-mountain-climber · 1118 high-plank · 100408 knee-side-plank · 100394 plank-arm-leg-raise — opposite arm and leg ·
90024 yoga-side-plank — on a straight arm.
Reuse `core.mjs`, `lib/prone.mjs`, `push-up.mjs`, `lib/supine.mjs`.

## absgear — abs with gear
197 decline-crunch — bench head-down, feet behind rollers · 261 ball-crunch — on a fitness ball (new general gear `ball`, radius ≈ 0.325, pressed a little under the back) · 2 crunch-machine — seat, handles by the head or chest pad, stack · 757 cable-woodchop — from high to low across the body · 531 pallof-press — sideways to
the column, handle pressed straight forward · 246 dumbbell-side-bend · 34 ball-leg-curl — lying, heels on the ball, hips up · 852 ball-back-extension — see the text · 100525 ball-reverse-hyper.
Keep `ball` general: other packages reuse it.

## bridges — hip thrusts and bridges
51 hip-thrust — shoulder blades on the bench edge, barbell with a pad over the hips, shins vertical at the top · 1412 dumbbell-hip-thrust · 1565 single-leg-hip-thrust · 691 single-leg-glute-bridge · 1345 frog-pump — soles together, dumbbell on the hips · 1362 glute-drive-machine · 100426 bridge-march · 100289 bridge-ball-squeeze — small ball
between the knees · 90015 yoga-bridge — hands clasped or flat, feet hip-width, chest to the chin.
Reuse `posterior.mjs` (`barbell-glute-bridge`, `glute-bridge`).

## quadruped — on hands and knees
302 donkey-kick · 1399 band-donkey-kick · 90073 fire-hydrant · 325 quadruped-hip-circles · 100145 thread-the-needle · 100439 hip-switches — sitting, both knees turn from side to side (90/90) · 100522 prone-frog — see the text · 326 band-standing-kickback — standing, band around the ankles or to a post as in the text · 582 quadruped-leg-swing.
Reuse the kneeling base from `yoga.mjs` (`cat-cow`), `band` (bands.ts).

## sidelying — lying on the side
1500 clamshell · 1517 band-clamshell · 1184 side-leg-raise · 100482 side-lying-adduction — the lower leg works · 90054 pilates-side-kick · 1394 copenhagen-plank — upper leg on a bench · 674 side-groin-stretch · 487 side-quad-stretch — lying on the side, hand holds the foot · 773 standing-side-stretch.
Build a small `lib/side.mjs` base: body on its side, lower arm under the head, stable pelvis; other packages reuse it.

## lunges2 — lunges with own weight and dumbbells
1106 lunge · 1116 reverse-lunge · 1104 step-up-bodyweight · 931 walking-dumbbell-lunge — over `walkway` · 240 dumbbell-reverse-lunge · 930 dumbbell-split-squat · 1109 bodyweight-split-squat — rear foot on a bench · 90079 curtsy-lunge · 1277 cossack-squat · 623 split-jump — jumping change of legs.
Reuse `lunge.mjs`, `lib/lunge-kit.mjs`, jump solver from `jumps`.

## lunges3 — barbell lunges and squats
54 barbell-lunge · 1507 barbell-reverse-lunge · 522 barbell-bulgarian-squat · 65 barbell-step-up · 62 barbell-side-lunge · 868 wide-stance-squat · 101 box-squat — sits softly on a box · 877 zercher-squat — bar in the elbow creases.
Reuse `lib/squat-body.mjs` (bar on the back), `lunge.mjs`.

## squats2 — squats without a barbell
94 air-squat · 247 dumbbell-squat · 303 kettlebell-goblet-squat — new general gear `kettlebell` if nobody made it yet (check `swings.ts`) · 1411 dumbbell-front-squat · 283 jump-squat · 548 plie-dumbbell-squat · 1065 wall-sit — `wall` gear · 995 pistol-squat · 100519 band-sumo-squat · 100486 ball-squeeze-squat.
Reuse `squat.mjs`, `lib/squat-body.mjs`, `band`, `wall`.

## deads2 — dumbbell and kettlebell hinges
1414 dumbbell-romanian-deadlift · 797 dumbbell-stiff-leg-deadlift · 1256 dumbbell-deadlift · 1119 kettlebell-deadlift · 1398 kettlebell-sumo-deadlift · 1143 dumbbell-sumo-deadlift · 380 single-leg-kettlebell-deadlift · 1432 b-stance-deadlift — see the text.
Reuse `hinge.mjs`, `lib/hinge-*.mjs`, `posterior.mjs`.

## deads3 — barbell hinges
610 deficit-romanian-deadlift · 206 deficit-deadlift — standing on a low platform · 581 rack-pull — bar from supports at knee height · 724 snatch-grip-deadlift · 193 band-deadlift — bands from the bar to the floor · 305 pin-good-morning — see the text · 36 band-good-morning · 645 seated-good-morning · 827 trap-bar-deadlift — hexagonal bar, neutral
handles.
Reuse `hinge.mjs`, `lib/hinge-*.mjs`, `rack`, `band`.

## swings — explosive hinges
963 kettlebell-swing — two hands, to chest height; build the general gear `kettlebell` (bell, handle; one or two hands) here · 564 cable-pull-through — rope between the legs, back to the column · 163 clean — barbell from the floor to the shoulders (see the text) · 528 overhead-squat · 1429 dumbbell-thruster.
Key: the arms are ropes in the swing, the hips drive; the clean needs a keyframe system (`lib/flow-*.mjs` or `lib/jumps-*.mjs`).

## legs2 — leg machines, part two
687 one-leg-extension · 976 wide-leg-press · 774 standing-leg-curl-machine · 1237 single-leg-curl · 1361 pendulum-squat · 910 hack-calf-raise · 135 seated-calf-press — horizontal press, balls of the feet on the plate · 301 glute-ham-raise — GHR bench.
Reuse `legs.ts`, `curls.ts`, `calves.mjs`.

## posterior2 — lower back without a barbell
333 bench-back-extension — on a flat bench, see the text · 1560 superman-hands-behind-head · 1335 back-extension-yw — roman chair, arms to Y and W · 1250 prone-back-extension · 100365 arch-hold · 100366 arch-rock · 598 reverse-hyper — machine · 1176 back-extension-machine — seated, back pad on a lever, stack · 547 slider-leg-curl — lying, heels
slide · 1498 sphinx.
Reuse `posterior.mjs` (roman chair, superman), `station`.

## calves2 — calf raises and feet
1133 calf-raise · 1061 single-leg-calf-raise · 1403 seated-dumbbell-calf-raise · 57 seated-barbell-calf-raise · 243 seated-single-calf-raise · 1182 tibialis-raise — back against a wall · 760 dumbbell-block-calf-raise · 607 barbell-calf-and-heel-raise — see the text · 138 band-calf-raise — see the text · 1208 band-plantarflexion — sitting, band around the
ball of the foot · 1207 band-dorsiflexion · 1732 pogo-jumps.
Reuse `calves.mjs`, `lib/calves-*.mjs`, `band`, `wall`, `bench`.

## wrists2 — forearms, part two
638 dumbbell-wrist-extension · 533 bench-dumbbell-wrist-extension — forearms on the bench, kneeling · 534 bench-barbell-wrist-extension · 535 bench-barbell-wrist-curl · 536 bench-dumbbell-wrist-curl · 651 one-arm-wrist-extension · 652 one-arm-wrist-curl · 133 cable-wrist-curl · 659 seated-cable-wrist-curl · 786 behind-back-wrist-curl.
Reuse `wrists.mjs`.

## grips — grip strength
874 wrist-roller — a rod with a cord and a plate, the cord winds up · 271 barbell-finger-curl · 779 plate-finger-curl · 545 plate-pinch · 948 hand-gripper — the picture zooms on the forearm (camera distance via the view) · 1489 suitcase-carry — one-sided farmer's walk · 508 suitcase-deadlift — one arm, barbell at the side · 100174 prayer-wrist-stretch ·
100792 is in `pushups`.
Reuse `wrists.mjs`, `traps.mjs` (`farmers-walk`), `walkway`.

## neck2 — neck, moving
1132 neck-side-tilt · 1123 neck-rotation · 1129 neck-circles · 1131 neck-half-circles · 100651 neck-turns-nods · 1676 weighted-neck-flexion — see the text, `neck.ts` gear · 100213 chin-tuck · 100769 front-bridge — wrestler bridge, forehead on the mat · 100774 quadruped-neck-bridge.
## neck3 — neck, stretching
161 chin-to-chest-stretch — hands behind the head · 100613 neck-side-press · 675 neck-side-stretch · 100146 scalene-stretch · 100147 scm-stretch · 100148 diagonal-neck-stretch · 100222 trap-stretch-hand-behind · 1125 back-neck-stretch · 1126 front-neck-stretch · 1124 neck-isometric-tilt · 100775 towel-neck-isometric — see the text.
Both reuse `neck.mjs`: hands really touch the head, the skin of the neck stays clean; standing or sitting on a bench.

## yoga2 — standing poses
90000 mountain-pose · 90008 warrior-three · 90010 side-angle-pose · 90011 chair-pose · 90013 standing-forward-bend · 90031 half-moon-pose · 90032 low-lunge · 90033 garland-pose · 100011 palm-pose.
## yoga3 — on the mat, backbends and arms
90002 upward-dog · 90017 bow-pose · 90018 locust-pose · 90019 camel-pose · 90022 same as `high-plank` if the picture fits, else yoga-plank · 90023 chaturanga · 90025 crow-pose · 90021 boat-pose.
## yoga4 — sitting and lying
90014 seated-forward-bend · 90026 seated-twist · 90036 happy-baby · 90037 supine-twist · 90029 plow-pose · 90030 shoulder-stand · 90027 butterfly-pose · 90028 wide-seated-bend.
All three reuse `yoga.mjs`, `asana.mjs`, `lib/asana-*.mjs`, `flow`.

## pilates3 — lying and sitting
90046 pilates-double-leg-stretch · 90048 pilates-criss-cross · 90049 pilates-spine-stretch · 90057 pilates-corkscrew · 90058 pilates-seal · 100245 pilates-spine-twist · 100247 pilates-neck-pull · 100241 pilates-rollover · 100246 pilates-jackknife · 90056 pilates-shoulder-bridge.
## pilates4 — prone, side and support
90052 pilates-single-leg-kick · 100249 pilates-double-leg-kick · 100250 pilates-leg-pull-front · 100251 pilates-leg-pull-back · 90068 pilates-side-bend.
Reuse `pilates.mjs`, `pilates2.mjs`, `lib/side.mjs`.

## stretch3 — legs
790 standing-toe-touch · 820 wide-seated-fold · 402 low-lunge-stretch · 789 soleus-stretch — at a wall · 1667 step-calf-stretch · 1205 standing-calf-stretch · 1224 seated-calf-stretch — towel or hand on the toes · 1206 soleus-stretch-standing · 293 leg-swings-front · 673 leg-swings-side · 100166 deep-sumo-squat-stretch · 100164 side-lunge-stretch.
## stretch4 — trunk and arms
734 seated-spinal-twist · 393 lying-knee-cross-stretch · 330 knees-to-chest · 313 strap-hamstring-stretch — new gear strap from the foot to the hands · 872 worlds-greatest-stretch — the flow from the text · 100154 clasped-hands-chest-stretch · 843 upper-back-stretch · 100637 deep-squat-rocking.
Reuse `stretch.mjs`, `stretch2.mjs`, `wall`.

## rollers — foam roller
1525 roll-calves · 100599 thoracic-roller-extension · 100597 roll-glutes · 100576 roll-lats · 100575 roll-upper-back.
New gear `roller` (≈ 0.9 × 0.15 m, soft): it really rolls under the body while the body moves over it.

## walks — walking and running variants
1157 walking · 1638 treadmill-backward-walk · 1386 march-in-place · 1105 high-knees · 1230 butt-kicks · 100855 a-skip · 100820 sprint · 100825 fast-run — tempo run, longer stride than `running` · 100871 nordic-walking — poles · 270 power-skipping · 101002 incline-treadmill-walk.
Reuse `lib/gait.mjs`, `treadmill`, the ground strip from `cardio2.ts`.

## cardio3 — cardio machines, part two
583 recumbent-bike · 268 air-bike — fan wheel, moving levers · 1303 stair-mill — revolving stairs · 1360 ski-erg — two handles from above · 563 sled-push — short loop over `walkway` · 1358 battle-ropes — alternating waves run along the ropes to the anchor.
Reuse `cardio.ts`, `ellipse.ts`.

## boxing — martial arts
661 shadow-boxing — free combination from the text · 100729 jab-cross · 100730 jab-cross-hook · 1147 heavy-bag — hanging bag with chains, swings a little when hit · 100755 focus-mitts — two mitts held by a simple stand-in (only the mitts and forearms of the partner, or the bag if that looks better; say which) · 100739 boxer-rope-skip · 100777 shrimp · 100767 sprawl.
Stance, guard, hips and shoulders turning with every punch, wrists straight, fists closed. Gloves: optional simple gear if it looks good.

## outdoor — cycling, skating, skiing, swimming
918 cycling — road or city bike, wheels turn over a ground strip · 695 rollerblading · 100998 ice-skating · 100972 classic-skiing · 100973 skate-skiing — skis and poles · 1610 crawl-swimming · 100957 breaststroke · 100958 backstroke — a calm translucent water surface that does not hide the body.

## balls — games
100902 football-juggling · 100901 football-wall-pass · 100899 football-dribble · 100918 basketball-layup · 100911 basketball-dribble · 100920 volleyball-set · 100921 volleyball-bump · 100874 agility-ladder · 100889 cone-shuttle · 100932 tennis-wall. The ball follows real ballistic arcs and meets hands/feet/wall exactly.

## plyo — box and jump training
1258 box-jump · 775 standing-long-jump · 396 tuck-jump · 1359 medicine-ball-slam · 71 bench-jumps — see the text · 100847 shuttle-run · 1596 step-jack — jumping jack without the jump.
Reuse the jump solver from `jumps`, `box` from `lunge.ts`.

## dance — aerobics, step, barre
100561 step-touch · 100560 grapevine · 100565 box-step · 100548 step-v-step — step platform · 100554 step-knee-lift · 100567 salsa-basic · 100531 barre-demi-plie — barre rail · 100545 barre-chair-pulses.
Soft natural arms, weight really shifts from foot to foot, feet do not slide.

## sidesteps — side steps, cable adduction, assisted skills
1353 lateral-squat-walk — half squat, small steps to the side, two one way and two back, no band · 90081 band-side-steps — the same with a loop band (`band`), see the text · 115 cable-hip-adduction — low pulley, cuff (kick.ts) on the ankle next to the column, the leg moves inward across the standing leg · 90077 — see the text: bodyweight or
dumbbells; report which finished exercise it equals · 100695 assisted-pistol — the hand holds a post or strap · 100702 wall-handstand — chest to the wall, `wall` gear · 90073 is in `quadruped`.
