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
