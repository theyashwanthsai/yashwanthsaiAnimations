# Production notes: the style samples

What QA found and what changed, with every check reported as a number. The brief is in [`BRIEF.md`](BRIEF.md).

## Pipeline as run

All tools are in [`skills/explainer-studio/scripts/`](../../skills/explainer-studio/scripts).

1. **Voice.** `voiceover.py` read [`script.json`](script.json), 7 lines and 23 phrases, with Kokoro `bm_george` (`en-gb`) at speed 1.12. The take is 28.72 s. All three looks use this one take.
2. **Timelines.** `build-timeline.mjs` turned the voice timings into one 862-frame timeline per look, all with the same 5 scenes and the 21 story cues from [`cues.mjs`](cues.mjs). On top of those, each look's beats file adds its own SFX: 44 for flat cosmos and 37 for editorial; the 3D story adds 6 shot cues and 36 SFX.
3. **Sound.** `synth_audio.py` gained two options for this: `--vo`, so three mixes can share one voice, and `--music-under`, so the 3D story's score can sit 22 LU under the voice instead of 15. Rerun with neither option, it still writes the film's `mix.wav` byte for byte (md5 `31e32a5d…`).
4. **Build.** Each look is one file in [`src/samples/`](../../src/samples). Shared pieces: `Slot.tsx` places a scene on the clock, with a zoom, slide or hard-cut transition; `Captions.tsx` draws stroke or box captions; `clock.ts` reads a timeline.
5. **Stills QA.** `stills.mjs` renders stills across every scene, or every shot for the 3D story, and then targeted stills at each fix.
6. **Render.** `npx remotion render`, adding `--gl=angle` for the 3D story. ffmpeg then lays each mastered mix onto its picture as TV-range yuv420p BT.709.
7. **Motion QA.** `qa.mjs` checks freezes, motion per scene and at each cut, and loudness on the final AAC.

## Flat cosmos

| Changed | Why |
|---|---|
| The hero proton keeps one size and draws its own quarks from its birth to the last scene, and the catch and the last scene carry on the same bob and electron phase. | The hero is the thread through the story, so it should not jump at the cuts. |
| Nine protons are born instead of five, over warm heat glows that drift and dim once they form. The free quarks jitter harder. | "Made protons" should read as an abundance, and the first second should read as hot and busy. |
| The electron that gets caught trails a short teal comet tail. | Its inward path reads as a catch, not as a dot that blinks into orbit. |

## Editorial

| Found in stills | Fix |
|---|---|
| Photo-card captions were clipped. | The caption type fits its strip, from estimated glyph widths. |
| The PROTON label overlapped the photo card's caption strip. | It sits under the card. |
| The birth source chip appeared only 0.5 s before the scene ended. | It lands on "the newborn universe", with a pop. |
| "Then it cooled" showed an empty frame. | A big "≈ 3,000 kelvin" lockup that cools from red to ink. |
| The ≈ sign fell back to a system font in the serif. | It is set in the sans. |
| The dashed circles cut through labels. | Each circle is sized to the thing it marks: the equation, then the 62% bar. |
| The box captions repeated what the hook and the end card already set in type. | The captions run from "Let me explain." to "So you're carrying". |
| The vignette was hidden under the panels. | It is an overlay above the scenes and under the captions. |
| The end card sat still. | The panel pushes in slowly, and "13.8 billion years" lands in red on its cue. |

The new pop moved the SFX, so the editorial mix was rebuilt: −14.00 LUFS, true peak −3.2 dBTP before AAC.

## 3D story

Shot list (a new shot on every hard cut; the 6 shot cues are in [`beats-story3d.mjs`](beats-story3d.mjs)):

| Shot | Time (s) | Lens | Picture |
|---|---|---|---|
| A | 0.0–2.2 | 35 mm | Wide: a person on a floating island, holding a glass of water |
| B | 2.2–5.1 | 50 mm | Medium, pushing in: a cutaway into the body. On "years old", a wave of light runs up through the hydrogen. Hydrogen label. |
| C | 5.1–6.5 | 50→58 mm | Dive into one hydrogen atom, into a white flash |
| D | 6.5–8.1 | 35 mm | Wide: quarks whizz through a hot soup |
| E | 8.1–10.6 | 50 mm | Three quarks spring together. A proton shell, with a wedge cut away, grows around them. More protons pop in. Proton label. |
| F | 10.6–13.5 | 35 mm | The proton drifts through a glowing fog while light scatters off loose electrons |
| G | 13.5–17.7 | 50 mm | Side track, held across the scene cut: the fog clears, and the light flies free in straight lines |
| H | 17.7–20.1 | 45 mm | One electron spirals in and is caught, with a flash and rays. Hydrogen label. |
| I | 20.1–23.0 | 50 mm | The hydrogen bonds into a water molecule. The camera pulls back to a drop full of them. Water label. |
| J | 23.0–24.0 | 50 mm | Back inside the person, the hydrogen glowing |
| K | 24.0–28.7 | 35 mm | Pull back to shot A's pose, under the title "13.8 BILLION YEARS OLD", so the short loops |

The fog and the catch are one world on the film's absolute frame: the camera, the proton, the light and the electrons carry on across the scene cut, and only the fog clears. Outdoors, the idle motion and the clouds also run on the absolute frame, and the clouds drift on one sine over the whole film, so the last frame matches the first.

| Found in stills | Fix |
|---|---|
| Shot B opened so close that the head was cut off and the cutaway filled the frame. | B opens on a medium shot with the face in frame and pushes in. J does the same. |
| The dive ended in a blur of atoms. | The camera arrives at 80% of the shot and holds on the glowing atom while the flash builds. |
| In the soup, the three quarks that become the proton were lost among the others. | The rest of the soup stays behind them and is smaller and dimmer. The three are bigger and glow until they snap together. |
| They then wandered into the caption band in the close shot. | Their orbit is 22% shorter vertically. |
| The fog read as a flat peach wash with thin light. | 22 photons instead of 14, with smooth trails, and a few darker puffs among the bright ones for depth. |
| The water drop was a pale grey sheet. | A bluer drop, faintly lit from within, with a darker back face that reads as its rim. |

Two shots run past the skill's 2–4 s: G (4.2 s) holds across the cooling so the fog clears in one take, and K (4.7 s) holds under the title.

## Render round 1: what QA found

| Found | Fix |
|---|---|
| 3D, last scene: the water shot held still for a second before the drop appeared (quietest second 0.16), and the last half-second slowed almost to a stop (0.09). | The camera pushes in while the hydrogen bonds, the molecule spins faster and floats, and a ring marks the bond on its "bloop". The opening and closing wides share one slow orbit (4.3° a second) on the film's absolute frame. Their dolly and crane ease to rest at the loop point, but the orbit runs straight through it, so the ending never stops and the loop stays seamless. |
| 3D: the person blinked on the first frame, which is the thumbnail. | The blink cycle is offset by 40 frames. |
| 3D: in the water shot, the hydrogen sat low enough to touch the caption band. | The camera looks 0.32 units lower, so the molecule sits above centre. |
| Flat cosmos, last scene: nothing moved in the hold in the drop before "inside you" (quietest second 0.10). | The drop breathes, six bubbles rise through it, and the molecule rocks once it has bonded. The rock is ramped in with the bond, so the cut from the catch doesn't jump. |

## Render round 2: contact sheets of the final files

One frame a second from each final MP4, 29 frames per sheet.

| Found | Fix |
|---|---|
| Flat cosmos, cut from birth to fog: two protons for half a second. The fog shot's proton started 110 px left of where the birth shot's proton ended. | The fog shot's proton starts where the birth's ends and drifts to where the catch shot picks it up, so the cross-fade shows one proton whose face changes. |
| Flat cosmos, "That hydrogen": the oxygen rose up through the caption band just as the caption appeared. | It pops in where it sits. |
| 3D story and editorial | Nothing new. Two captions caught mid-wipe on the sheets were checked against the frames on either side. |

## Final QA

`node skills/explainer-studio/scripts/qa.mjs out/sample-<look>.mp4 --timeline src/data/samples/<look>.json` on each final file. All three are H.264 High, yuv420p, TV range, BT.709, 30 fps, 862 frames and 28.73 s, with AAC LC at 48 kHz and about 256 kbps.

| Check | Flat cosmos | Editorial | 3D story |
|---|---|---|---|
| Size | 18.9 MB | 12.7 MB | 13.4 MB |
| Freezes ≥ 0.4 s | none | none | none |
| Loudness after AAC | −14.0 LUFS, LRA 1.5 LU, true peak −3.0 dBTP | −14.0 LUFS, LRA 1.5 LU, true peak −3.2 dBTP | −14.0 LUFS, LRA 1.5 LU, true peak −2.8 dBTP |
| Seams (max change within 10 frames of a cut) | 9.6 or less | 6.0 or less | hard cuts by design: 9.9 into the soup out of a white flash, 86.1 into the fog, 4.2 into the catch (one continuous world), 145.8 from night into the water |

Motion is the mean change in luma between frames, on a scale of 0 to 255. Each cell shows the median, then the quietest second in brackets.

| Scene | Flat cosmos | Editorial | 3D story |
|---|---|---|---|
| hook | 0.19 (0.15) | 0.54 (0.28) | 1.41 (0.45) |
| birth | 1.50 (1.07) | 0.97 (0.87) | 1.93 (1.65) |
| fog | 0.67 (0.52) | 0.97 (0.73) | 1.20 (1.01) |
| catch | 0.86 (0.72) | 0.86 (0.73) | 1.91 (0.92) |
| you | 0.30 (0.22) | 0.68 (0.47) | 0.85 (0.22) |

The flat cosmos hook matches the film's hook (0.19, quietest 0.14): small shapes on a dark field move little luma. Before render round 1, the two last scenes' quietest seconds were 0.10 (flat cosmos) and 0.16 (3D story).

A side-by-side cut for comparing the looks, `out/sample-triptych.mp4` (1620 × 960, with the flat cosmos sound), is made from the three finals with ffmpeg `hstack`.

## Map

`SampleMap` (`src/samples/MapExplainer.tsx`), from the `map-explainer` skill. The same story told on one continuous camera with no cuts. It opens tight on a YOU pin on a real paper world map (Natural Earth 110m from `world-atlas`, drawn with `d3-geo` equirectangular, pastel countries with neighbors colored differently, dashed borders, coast water lines). On "Let me explain" the camera pulls out to show that the world map is a card taped to the bottom of a bigger chart, *An Atlas of Time*. The camera then follows one proton down the chart: the Quark Soup, the Great Fog (a dashed measuring line counts 0 → 380,000 years), the Hydrogen Coast (an electron spirals in) and a dotted voyage back to you. On "So you're carrying" it pulls out again for the payoff.

Devices: boiling red marker route (roughjs, re-seeded every 3 frames), marker circles on their words, taped paper tags (Oswald titles, Courier Prime subtitles that type themselves), a "13.8 BILLION / YEARS OLD" rubber stamp, a water-drop prop, Caveat Brush handwriting, and EB Garamond small-caps place labels. Captions use the box look. The camera zooms in log space, and the center moves in proportion to 1/zoom, so big pull-outs keep an even screen speed.

| Found in stills | Fix |
|---|---|
| `ci` threw on a descending input range (the title fade by zoom), and on `out = Infinity` fades | Ranges made ascending; infinite fades skipped |
| Blurred fog banks spilled past the chart's border onto the desk | Fog clipped to the sheet; not drawn when off screen, which also saves render time |
| The hook's ring around YOU stayed on for the rest of the film, as a big ring on the full-chart shots | It fades out on "Let me explain"; the "inside you" ring scales with zoom |
| The fog filled half the frame while the camera was on the Quark Soup | Fog sits at 45–50 % until "For 380,000 years", then thickens to 88 % |
| Place labels were cut at the frame edge ("TODAY" at x 0) | Labels fade out within 220 px of each side |
| "13.8 billion years ago" overlapped the atlas title | The title fades out as the handwriting draws |
| "3,000 K" handwriting crossed the marker route | Moved to the right of the proton |
| The end tag covered the YOU card | Lowered to y 1275, under the card and above the caption band |

QA on `out/videos/style-sample-map.mp4`: H.264 High, yuv420p, BT.709 TV range, 862 frames, AAC 256k. Freezes ≥ 0.4 s: none. Quietest second per scene: hook 0.32, birth 0.68, fog 0.62, catch 0.67, you 0.25 (the slow push on the final chart). Seams: birth 9.5, fog 6.7, catch 9.3, you 5.6 (no cuts; these are camera moves). Loudness −14.1 LUFS, LRA 1.5 LU, true peak −3.2 dBTP after AAC. The mix was built with `--vo public/audio/samples/vo.wav` and the default music level (15 LU under).

## Whiteboard

Composition `SampleWhiteboard` ([`src/samples/Whiteboard.tsx`](../../src/samples/Whiteboard.tsx)), skill `whiteboard-explainer`. Same voice and story cues as the other samples; beats in [`beats-whiteboard.mjs`](beats-whiteboard.mjs), score in [`score-whiteboard.py`](score-whiteboard.py).

The board is one 2400 × 3300 world, six patches in a snake, read as a cycle at the end:

| Patch | Scene | Drawn on | Picture |
|---|---|---|---|
| A | hook | "Most of the atoms" … "years old" | a person, red atoms in the body, "13.8 BILLION YEARS OLD", a "?" on "Let me explain" |
| B | birth | "first second" … "made protons" | a stopwatch, "1st second", a burst of quarks, three of them circled red into a proton |
| C | fog | "380,000 years" … "glowing fog" | "380,000 years", a hatched cloud with glow ticks, a red proton drifting through it |
| D | catch | "cooled" … "hydrogen" | a thermometer and "3,000 K", a red proton, an electron spiralling into orbit, "HYDROGEN" |
| E | you | "That hydrogen" … "inside you" | H₂O in a water drop, then a long arrow up the left margin back into the person |
| F | you | "So you're carrying" … "of time" | the last line handwritten in red; the stopwatch in B gets a red ring |

- **Timing.** Every drawing is a cue pair `draw.<name>` / `draw.<name>.end` in the beats file. The composition draws from them, each stroke getting a slice of the time by its length, and the score puts a marker squeak under each one. Camera glides are `cam.B`…`cam.E` (0.75 s, ease in-out, each with a paper whoosh) and `cam.pull` (1.3 s pull-back, scale eased in log space).
- **Ink.** roughjs with a fixed seed per drawing, single stroke, 6–10 px, round caps. Ink never boils. Accent red `#E0403A` only on the thing that matters in each patch, with a 15 % wash on protons and hydrogen.
- **Marker.** Flat-shape felt-tip at the tip of the live stroke (or at the write-on edge of text), tilted 24°. It hops between drawings up to 18 frames apart and lifts out across longer gaps.
- **Captions.** Kalam 700 ink in the caption band on a 92 % board-coloured backing, key words red. They stop at "So you're carrying", because the board writes the last line itself during the pull-back.

| Found in stills | Fix |
|---|---|
| The final pull-back sat in the top two thirds, with the bottom third empty. | The whole-board camera is lower and bigger (scale 0.41 → 0.424 with a slow push); content spans y ≈ 345–1545. |
| The red ring around the stopwatch crossed "1st second". | The ring is narrower (rx 140). |
| `stills.mjs` never deletes its Remotion bundle, so parallel runs filled the 3.9 GB `/tmp` tmpfs. | This build ran a private copy that removes its bundle; worth fixing in the tool. |

Motion QA on `out/videos/style-sample-whiteboard.mp4` (862 frames, H.264 High yuv420p BT.709 TV range, AAC 256k):

| Scene | Median | Quietest 1 s | Biggest spike |
|---|---|---|---|
| hook | 0.69 | 0.46 | 7.6 @ 6.43 s (glide to B) |
| birth | 0.84 | 0.71 | 8.3 @ 6.53 s |
| fog | 0.90 | 0.58 | 8.8 @ 10.70 s |
| catch | 0.87 | 0.71 | 9.7 @ 15.70 s |
| you | 0.75 | 0.18 | 11.1 @ 23.97 s (the pull-back) |

No freezes of 0.4 s or more. The quietest second in `you` (0.18) is the planned hold on the whole board after the last ring, under a slow 3.5 % push. Seams: 8.3 / 8.8 / 9.7 / 8.1, all camera glides. Loudness after AAC: −14.1 LUFS integrated, LRA 1.5 LU, true peak −3.3 dBTP. The mix was −14.00 LUFS, −3.2 dBTP before AAC.

## Kinetic type (`SampleKinetic`)

The narration is the picture: one phrase on screen at a time, 22 layouts (21 spoken phrases and an end card), and each word lands on its own cue. Ink scheme (`#0E0E10` / `#F4F1EA` / accent `#FFD23F`), Anton for everything and Playfair 900 italic for one word ("explain."). Background and ink flip on every section turn (hook ink, birth paper, fog ink, catch paper, you ink), and the end card flips to the accent with the hook's number: "13.8 BILLION YEARS OLD."

- **Word timing.** Kokoro gives no word times, so [`beats-kinetic.mjs`](beats-kinetic.mjs) shares each phrase's time out over its words by the letters of their spoken form (`say` in `script.json`, so "13.8" weighs as "thirteen point eight"), over the first 92 % of the phrase. These are 65 `kw.<phrase>.<word>` cues in `src/data/samples/kinetic.json`. The composition throws if its layout words differ from the voice's phrases, so the screen says exactly what the voice says.
- **Moves.** Slam (1.35 → 1 in 3 frames, ±6 px shake), pop (0.6 → 1.06 → 1 over 6), slide (70 px over 5), drop and rise (60 px), count (20 frames), punch (1.0 → 1.08 → 1 over 13 frames, on OLD, PROTONS, HYDROGEN, YOU, TIME), flip, and three made for this story: DRIFTED keeps drifting, the fog phrase comes in out of a blur, and COOLED tightens its tracking. Rows stack with a no-overshoot spring that pushes the block up. A phrase drops out over the 4 frames before the next one lands.
- **Sound.** A thump on slams and a whoosh on slides, not on every word (28 SFX). The score is a soft kick at 111 bpm, eighth-note plucks and pads that change chord on each flip; the kick stops under the end card.

| Found in stills | Fix |
|---|---|
| The first 0.35 s, before "Most", was an empty frame. | A type cursor blinks where the first word lands. |
| The comma of "380,000," touched "YEARS," below it. | 16 px between rows. |
| At the punch (1.08×) and the slow push, full-width words came within 54 px of the edge. | 120 px margins for the type. At the peak of a punch on top of the slow push, a full-width word still comes to about 75 px from the edge, for 3 frames. |
| The underline under a boxed accent word read as a drop shadow. | It sits 26 px under the box. |

| Found in motion QA | Fix |
|---|---|
| A 0.40 s freeze at 0.00 s: the small cursor alone didn't register. | The film opens on the accent color, with an ink cursor, and flips to ink on "Most" (with a snap). |
| Fog's quietest second was 0.04, during the hold after "380,000" counts up. | The fog words keep wavering, the slow push is 2.5 %/s (was 1.2 %/s), and a counted number keeps growing up to 8 % while it's held. Quietest second now 0.30. |

Final QA on `style-sample-kinetic-type.mp4` (`qa.mjs`): H.264 High yuv420p BT.709 TV range, 862 frames, AAC 256 kbps. Freezes ≥ 0.4 s: none. Motion, median / quietest second: hook 0.38 / 0.84, birth 0.48 / 1.33, fog 0.75 / 0.30, catch 0.63 / 1.10, you 0.73 / 0.63. The ~160 spikes are the planned background flips on the first word of each section and the end card. Loudness after AAC: −14.0 LUFS, LRA 1.5 LU, true peak −3.3 dBTP.

Stills note: `stills.mjs` always writes to `./out/stills`, so parallel builds overwrote each other's sheets. It was run from its own folder (`--entry` with an absolute path, `node_modules` linked) to keep them apart. `/tmp` (tmpfs) also filled during parallel renders; `TMPDIR` pointed at a folder on disk.

## Math explainer

`SampleMath` (`src/samples/MathExplainer.tsx`), from `beats-math.mjs` and `score-math.py`. It follows the math-explainer skill's Remotion + KaTeX route, because Manim isn't installed. The film is one continuous dark board `#111418`, and its layers are timed by absolute cues instead of scene slots, so that expressions transform instead of cutting.

**Color map, kept for the whole film:** quarks u, d purple `#A77BD0`; p⁺ red `#F0645A`; e⁻ blue `#5DB8E8`; H yellow `#F2D649`; O teal `#55C7B2`; temperature T green `#7CC36A`; chalk `#ECEFF1` for everything else. The captions color the same words the same way.

| Scene | Picture first | Then the formula |
|---|---|---|
| hook | A 10 × 10 grid of atoms, with 62 filling yellow | 62/100 atoms = H; age = 13.8 × 10⁹ yr, circled; then the question "How can an atom be that old?" holds |
| birth | Three quarks wander, then spring into a triangle as a red p⁺ ring draws around them. A log time axis (10⁻⁶ s to 13.8 Gyr) draws, and its rider lands on 10⁻⁶ s | u + u + d → p⁺, built term by term |
| fog | A T(t) curve traces along the same axis. A live readout counts t from 10⁻⁶ s to 380,000 yr. An "opaque" band fills with scattering photons and drifting protons | — |
| catch | A dashed 3,000 K line meets the curve at 380,000 yr, and the band clears. The graph dims, and an electron spirals onto the proton | p⁺ + e⁻ → H |
| you | H glides into place as the atom collapses to an H ball, and a water molecule bonds (104.5°). Then the 62/100 grid returns, the rider runs to 13.8 Gyr, and a brace spans the whole axis | p⁺ + e⁻ → H transforms into 2H + O → H₂O (the H and → glide; the rest writes on); age(H) = 13.8 × 10⁹ yr, circled |

The curve is schematic: a straight line in log-log that crosses 3,000 K at 380,000 yr. Its axis has no other temperature labels, because those values aren't in the sources.

| Found | Fix |
|---|---|
| A Tex label with no exit time passed `Infinity` to `interpolate`, and the stills crashed | The exit fade is skipped when there's no exit time |
| The reaction equation sat on the dimmed graph's T label | The T label leaves when the proton arrives, and the equation and the atom move up 30 px |
| The final boxed number ran to x ≈ 1022, past the 990 px safe edge | The formula is set at 70 px instead of 80 |
| "62% of you is H" said more than the source, which counts atoms | "62% of your atoms are H" |
| The "opaque" label sat on the curve | It sits at the band's bottom-left |
| The terms crowded the "=" sign and their circles | Term padding is 0.14 em instead of 0.09 em |
| The first render froze 5 times, for 0.40–0.63 s: before the grid starts (0.0 s), while the eased rider crawled (11.3 s), with the electron off-screen (17.4 s), and while the molecule held still (21.6 s, 22.3 s) | The grid starts at frame 0; the rider is linear in log time; the electron's spiral starts at r 320 instead of 520; the molecule rocks ±7°; the board drifts 7 × 5 px |

QA on `out/videos/style-sample-math.mp4`: H.264 High, yuv420p, BT.709, TV range, 862 frames, 28.73 s.

- Freezes of 0.4 s or more: none.
- Motion by scene (median / quietest 1 s / biggest spike):
  - hook: 0.19 / 0.11 / 0.9
  - birth: 0.22 / 0.16 / 1.2
  - fog: 0.11 / 0.08 / 1.9
  - catch: 0.12 / 0.10 / 0.8
  - you: 0.18 / 0.13 / 1.0
- Seams: birth 1.2, fog 0.5, catch 0.8, you 0.4.
- Loudness after AAC: −14.0 LUFS integrated, LRA 1.5 LU, true peak −3.3 dBTP. The mix measured −14.00 LUFS and −3.2 dBTP before AAC.

The motion numbers are low because the format is calm: a dark board with thin strokes. Every scene still moves throughout.

## Stick figure (`SampleStickFigure`, `stick-figure-explainer`)

The same story with two characters: "you", a clean stick figure holding a glass of water (one detail: a hair tuft), and the proton, a red blob with stick limbs. Red is the film's one accent, for the proton and what it becomes. Off-white paper for the present, lavender `#E2DEEC` for the young universe. The figures are clean lines, and the props, bubbles, burst and clouds are drawn with roughjs on fixed seeds. Patrick Hand is used for bubbles and labels, and the shared stroke captions run in the band.

Poses are joint-angle data (`stand, hold, shock, wave, shrug, cheer, slump, drink, chest, proud, reach, hug`). Each pose change eases over 8 frames after a 1-frame anticipation. Figures breathe (2.5 px at 0.3 Hz) and blink every 2–4 s. The walk is a 1.6 steps/s cycle.

| Shot | Cue | Picture |
|---|---|---|
| Hook, wide | 0.0 s | You hold the glass. "your atoms" label arrow, then "13.8 BILLION / years old?" lands in red |
| Hook, reaction cut | "years old." | Close-up with a zoom punch (1.0 → 1.15 in 3 frames): shock pose, shock lines, "WHAT?!". The music rests 0.45 s before it |
| Hook, medium | "Let me explain." | The proton pops out of the glass and waves: "Hi! Me again." |
| Birth | "In its first second" | Quarks with faces zip around a hand-drawn burst while a stopwatch sweeps one second. On "made protons", three groups snap into protons: "Ta-da!" |
| Fog | "For 380,000 years" | The proton walks through two parallax layers of clouds while light zigzags scatter and a counter runs to 380,000 |
| Fog, closer | "they drifted" | Slumped and bored, at a slower walk: "Are we there yet?" |
| Catch | "Then it cooled" | The paper clears from lavender, the fog scrolls away and the thermometer drops. The proton shivers: "Brr!". An electron zips in |
| Catch, reaction cut | "caught" | Close-up with a zoom punch: "Gotcha!". The electron orbits on a dashed ellipse. On "hydrogen", a red HYDROGEN label arrow and a cheer |
| You, medium | "That hydrogen" | The hydrogen falls into the glass and splashes. On "every drop", red dots twinkle in the water, with an "in every drop" label |
| You, wide | "inside you" | The drink, and the gulp. "you" label |
| You, medium | "So you're carrying" | Hands on chest: the proton glows in the chest and waves, "Hi again!". The payoff is "13.8 BILLION YEARS OLD" in red with an underline that draws in, and a proud pose |

| Found in stills | Fix |
|---|---|
| In medium shots, the figure's legs ran through the caption band | The world layer fades out from y 1350 to 1425, so graphics stay out of the band |
| The quarks were too small to read their faces | Radius 24 → 34, on a tighter path |
| The hero proton had a pose blend at the snap that looked like four legs | It is born in the cheer pose, then waves |
| The "tired" brows read as angry | Flat and lowered |
| The glass medium shot sat too low, and the "in every drop" arrow crossed the face | The glass is framed higher, and the label moved to the right of the glass |
| The payoff shot read as wide, and the glass hung at the hip | Medium at z 3.0, and the glass is gone after the drink |
| "WHAT?!" sat on top of the raised glass | The bubble moved up and left |
| `stills.mjs` writes to the shared `out/stills/`, and parallel builds overwrote each other | This look ran a copy of it into `out/stills-stick/` |

Sound: −14.00 LUFS and true peak −3.2 dBTP at the master, before AAC. Light plucks change step per scene, slowest in the fog.
| Motion QA: freezes at 0.50 s (1.10 s long) and 17.13 s (0.67 s long), in the hook wide and the catch before the electron | The hook wide pushes from z 1.70 to 1.98 toward the punchline, and gray atoms drift around the figure from "Most of the atoms". The catch camera pushes in 18% as the electron comes in, and the electron is bigger (r 20 → 28) on a wider path |

Motion QA on `out/videos/style-sample-stick-figure.mp4`: no freezes ≥ 0.4 s. Median and quietest second per scene: hook 0.64 / 0.19, birth 2.94 / 1.87, fog 1.14 / 0.68, catch 0.84 / 0.77, you 0.18 / 0.05. The biggest seam is 20.0 at the hook → birth cut, the planned change from paper to lavender. Loudness on the final AAC: −14.0 LUFS, LRA 1.5 LU, true peak −3.3 dBTP.
