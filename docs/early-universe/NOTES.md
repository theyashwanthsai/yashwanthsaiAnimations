# Production notes: "The oldest part of you"

A log of what QA found and what changed. Every check is reported as a number.

## Pipeline as run

All tools are in [`skills/explainer-studio/scripts/`](../../skills/explainer-studio/scripts). This film's own inputs are in this folder.

1. **Script.** [`script.json`](script.json) has 17 lines in 13 scenes. Spoken forms (`say`) are used where the caption differs, for example "13.8" is spoken as "thirteen point eight".
2. **Voice.** `voiceover.py` runs Kokoro-82M with `af_heart` at speed 1.05, on CPU, in about 21 s. The take is 66.86 s.
   - Kokoro returns no word timings, so the 56 caption phrases are timed from their phoneme counts and snapped to the quietest 10 ms within ±0.16 s.
3. **Timeline.** `build-timeline.mjs` reads the film's beats from [`beats.mjs`](beats.mjs) and turns the voice timings into 2006 frames, 13 scenes, 39 cues and 84 SFX hits. Each SFX hit lands one frame after its picture event.
4. **Build.** There are 9 scene files and 3 continuous layers. The proton, the quark soup and the fog keep living across cuts. One 3D scene uses `@remotion/three`.
5. **Stills QA.** `stills.mjs` rendered 41 stills in about 25 s, then a second targeted round of 16 stills.
6. **Sound.** `synth_audio.py` plays the film's own arrangement from [`score.py`](score.py) and the SFX from the timeline in about 18 s, then mixes and masters them.
7. **Render.** The render takes about 1 min 40 s at 8× concurrency with `--gl=angle`. ffmpeg then lays the mastered mix onto the picture and converts it to yuv420p BT.709.
8. **Motion QA.** `qa.mjs` checks freezes, motion per scene and per cut, and loudness on the final AAC.

When the tools moved from this repo's `scripts/` into the skill, the voice, the phrase timings, the timeline, the grain tiles and the mix all came out byte-identical to the versions made before the move.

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

## Review round: a separate reviewer

A fresh agent that hadn't built the film reviewed the render and tried to break each shot. It found no high-severity problems and ten smaller ones. Each was confirmed on extracted frames before it was fixed, and each fix was checked on stills at the exact moment (36 stills).

| Found | Fix |
|---|---|
| "The fog cleared": the photon web stayed busy as the fog lifted, so the moment light goes free didn't read. | The scattering trails fade over 0.2 s at the clearing, and the freed photons fly straight on from where they were. The light scene's median motion fell from 1.79 to 1.33. |
| The LIGHT pointer crossed the hero, and the Electron pointer ran across half the frame. | The labelled photon travels in the left column. The Electron pill points at the electron nearest to it. |
| Galaxies were on screen while the clock already read minutes and seconds. | The rewind clock counts linearly from 13.8 billion years to the galaxy era (400 million years), then logarithmically. The galaxies melt into gas as "hotter and hotter" begins, at 65 million years. |
| A galaxy, warp streaks and a quark drew over the time stamp. | A shared zones module (`src/lib/zones.ts`) fades any particle, streak or galaxy as it nears the stamp box or the caption band. |
| Photon and warp streaks crossed the caption band. | Each streak fades by its worst clearance along its whole length. |
| Inflation showed a lone "×1", and the full number didn't hold long enough to read. | The zeros arrive in groups locked to the ticks, with the rest of the number shown as faint placeholders. The full number holds for about a second. |
| The stamp jumped from "today" back to "100 million years". | The stamp steps aside during the CMB scene, which is seen from today's Earth, and returns at the first stars reading "100 million years". |
| The hero's face ghosted over Earth in the CMB cutaway. | The hero fades out 0.25 s before the cut instead of across it. |
| The hero wore its electron ring in the molecule shot but not in the callout. | Ringless in both. |
| A two-line caption: "fusing protons and / neutrons". | Every phrase fits on one line. The size shrinks to fit 880 px, from estimated Inter 800 glyph widths, with no layout measuring at render time. |
| (sound, found by `qa.mjs`) After the rebuild, the AAC encode lifted the true peak to −1.7 dBTP, over the −2 limit. | The limiter's ceiling moved from −2.6 to −3.3 dBFS: −2.5 dBTP after AAC, still −14.1 LUFS. |

Accepted as is: at 9.7 s the stamp is mid-way through its ink change (grey on orange) for a few frames, as it was before.

## Final QA (out/early-universe.mp4)

`node skills/explainer-studio/scripts/qa.mjs out/early-universe.mp4`:

| Check | Result |
|---|---|
| Format | H.264 High, yuv420p, TV range, BT.709, 30 fps, 2006 frames, 66.87 s. AAC LC, 48 kHz, 259 kbps. faststart. 53.4 MB. |
| Freezes ≥ 0.4 s | none |
| Loudness after AAC | −14.1 LUFS integrated, LRA 1.8 LU, true peak −2.5 dBTP |
| Hook → rewind seam | max change 2.9 (12.6 before the dive fix, 3.7 before the review round) |
| Other seams | all 6.6 or less, except the planned flash into inflation |
| Planned spikes | the rewind flash, 21.5 at 10.10 s. The zoom into the atom, the pull-back and the star ignitions show as bumps of 3.7–6.6. |

The motion column is the mean change in luma between frames, on a scale of 0 to 255.

| Scene | Median | Quietest second | Note |
|---|---|---|---|
| hook | 0.20 | 0.14 | twinkle and a slow push |
| rewind | 1.82 | 0.94 | |
| inflation | 0.31 | 0.24 | the frame is bright, so its changes are small in luma |
| quarks | 1.27 | 1.16 | |
| proton | 1.22 | 0.98 | |
| reactor | 0.74 | 0.63 | |
| fog | 0.69 | 0.47 | |
| atom | 0.82 | 0.76 | |
| light | 1.33 | 1.10 | calmer on purpose: 1.79 before the review round |
| cmb | 0.87 | 0.60 | |
| stars | 0.54 | 0.14 | 0.06 before the drift fix |
| payoff | 1.09 | 0.23 | |
| end | 0.19 | 0.14 | twinkle, push, the wink |

## Known limits

- **The score is synthesized** from additive pads, plucks and noise in numpy. It is license-clean and stays in sync, but it is simple. For a production release, swap in a licensed track and keep the ducking and mastering steps.
- **Caption timing is estimated,** because Kokoro gives no timestamps. It is close at the phrase level, but it is not word-accurate. A forced aligner such as whisper would tighten it.
- **The three.js "THREE.Clock is deprecated" warning** comes from @react-three/fiber and is harmless.
- **`reel-edit` was not used.** It is for beat-synced music edits, and this is a narrated explainer.
