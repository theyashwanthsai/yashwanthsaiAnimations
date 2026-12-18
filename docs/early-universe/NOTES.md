# Production notes: "The oldest part of you"

A log of what QA found and what changed. Every check is reported as a number.

## Pipeline as run

1. **Script.** `script.json` has 17 lines in 13 scenes. Spoken forms (`say`) are used where the caption differs, for example "13.8" is spoken as "thirteen point eight".
2. **Voice.** `voiceover.py` runs Kokoro-82M with `af_heart` at speed 1.05, on CPU, in about 21 s. The take is 66.86 s.
   - Kokoro returns no word timings, so the 56 caption phrases are timed from their phoneme counts and snapped to the quietest 10 ms within ±0.16 s.
3. **Timeline.** `build-timeline.mjs` turns those times into 2006 frames, 13 scenes, 38 cues and 84 SFX hits. Each SFX hit lands one frame after its picture event.
4. **Build.** There are 9 scene files and 3 continuous layers. The proton, the quark soup and the fog keep living across cuts. One 3D scene uses `@remotion/three`.
5. **Stills QA.** `stills.mjs` rendered 41 stills in about 25 s, then a second targeted round of 16 stills.
6. **Sound.** `synth_audio.py` synthesizes the score and SFX from the timeline in about 18 s, then mixes and masters them.
7. **Render.** The render takes about 1 min 40 s at 8× concurrency with `--gl=angle`. ffmpeg then lays the mastered mix onto the picture and converts it to yuv420p BT.709.
8. **Motion QA.** `qa.mjs` checks freezes, motion per scene and loudness on the final AAC.

## Stills round 1: what was wrong, and the fix

| Found | Fix |
|---|---|
| Pill and chip labels popped 8 frames early. `useCurrentFrame()` inside a padded scene `Sequence` counts from the pad, not the scene start. | Labels read `useSceneFrame()`. |
| The time stamp blended to a muddy grey on coral backgrounds. A luminance-driven cream→ink mix sat halfway for seconds. | Switch the stamp color only at cuts: ink from the white-hot flash to the end of the reactor, cream everywhere else. |
| Unit chips read "1 µM" and "1 MM". The forced uppercase turned millimeters into megameters. | Added a `caps={false}` chip option for units. |
| Earth was a 34 px speck in the cutaway. | Radius ×1.4. |
| The gas clouds looked like soap bubbles. Each translucent lump stacked its opacity. | Group opacity, so the lumps merge into one flat silhouette, plus a hotter inner core. |
| Nucleons and electrons drifted over the time stamp. | Particle fields start at y ≥ 400 and fade above 390. |
| The circle on the water drop was solid. | 18 dashes that draw on, then rotate slowly. This is the editorial device. |

## Render round 1: what QA found

| Found | Fix |
|---|---|
| The seam out of the hook: during the ×14 dive, every other atom ballooned into big teal blobs over the rewind scene. | During the dive, the other atoms, the stars and the body fade within 12 frames. Only the target atom swells. |
| The opening of the dark ages: its quietest second scored 0.06 mean luma change, which is effectively a static beat. | Clouds drift (11 px) and turn (0.32 rad/s), and the infalling gas circles faster and brighter. |
| ESLint flagged `@remotion/no-background-image`: the renderer doesn't wait for CSS backgrounds, so grain could be missing on some frames. | The grain is tiled with Remotion `<Img>`. |
| Sustained SFX ("cool", "stretch") rendered as solid blocks in the waveform: same peak as a click, much louder. | Gains 0.5 → 0.28 and 0.6 → 0.32. |
| Remotion wrote full-range `yuvj420p` tagged BT.601. | ffmpeg converts it to TV-range yuv420p BT.709 and tags it. |

## Final QA (out/early-universe.mp4)

`node scripts/qa.mjs out/early-universe.mp4`:

| Check | Result |
|---|---|
| Format | H.264 High, yuv420p, TV range, BT.709, 30 fps, 2006 frames, 66.87 s. AAC LC, 48 kHz, 258 kbps. faststart. 54.6 MB. |
| Freezes ≥ 0.4 s | none |
| Loudness after AAC | −14.1 LUFS integrated, LRA 1.8 LU, true peak −2.1 dBTP |
| Hook → rewind seam | max change 3.7 (was 12.6 before the dive fix) |
| Planned spikes | the rewind flash, 21.4 at 10.10 s. The zoom into the atom, the pull-back and the star ignitions show as bumps of 3.7–6.4. |

The motion column is the mean change in luma between frames, on a scale of 0 to 255.

| Scene | Median | Quietest second | Note |
|---|---|---|---|
| hook | 0.20 | 0.14 | twinkle and a slow push |
| rewind | 1.78 | 1.18 | |
| inflation | 0.31 | 0.24 | the frame is bright, so its changes are small in luma |
| quarks | 1.29 | 1.18 | |
| proton | 1.23 | 0.99 | |
| reactor | 0.74 | 0.63 | |
| fog | 0.70 | 0.47 | |
| atom | 0.82 | 0.76 | |
| light | 1.79 | 1.63 | |
| cmb | 0.86 | 0.60 | |
| stars | 0.54 | 0.14 | was 0.06 before the drift fix |
| payoff | 1.15 | 0.23 | |
| end | 0.20 | 0.15 | twinkle, push, the wink |

## Known limits

- **The score is synthesized** from additive pads, plucks and noise in numpy. It is license-clean and stays in sync, but it is simple. For a production release, swap in a licensed track and keep the ducking and mastering steps.
- **Caption timing is estimated,** because Kokoro gives no timestamps. It is close at the phrase level, but it is not word-accurate. A forced aligner such as whisper would tighten it.
- **The three.js "THREE.Clock is deprecated" warning** comes from @react-three/fiber and is harmless.
- **`reel-edit` was not used.** It is for beat-synced music edits, and this is a narrated explainer.
