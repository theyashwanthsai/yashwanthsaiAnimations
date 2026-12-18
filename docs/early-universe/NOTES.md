# Production notes: "The oldest part of you"

A log of what QA found and what changed. Every check is reported as a number.

## Pipeline as run

All tools are in [`skills/explainer-studio/scripts/`](../../skills/explainer-studio/scripts). This film's own inputs are in this folder.

1. **Script.** [`script.json`](script.json) has 21 lines in 13 scenes: 17 for the narrator and 4 for the proton. Spoken forms (`say`) are used where the caption differs, for example "13.8" is spoken as "thirteen point eight".
2. **Voice.** `voiceover.py` runs Kokoro-82M on CPU. The narrator is `bm_george` (`en-gb`) at speed 1.12, which reads 168 words a minute. The proton is `af_heart` at speed 1.1, pitched up 3 semitones, and its lines carry mouth curves. The take is 78.60 s.
   - Kokoro returns no word timings, so the 62 phrases (56 captions for the narrator and 6 for the proton's bubbles) are timed from their phoneme counts and snapped to the quietest 10 ms within ±0.16 s.
3. **Timeline.** `build-timeline.mjs` reads the film's beats from [`beats.mjs`](beats.mjs) and turns the voice timings into 2358 frames, 13 scenes, 45 cues and 87 SFX hits. Each SFX hit lands one frame after its picture event.
4. **Build.** There are 9 scene files and 3 continuous layers. The proton, the quark soup and the fog keep living across cuts. One 3D scene uses `@remotion/three`.
5. **Stills QA.** `stills.mjs` renders a spread of about 40 stills across the scenes, then targeted rounds at whatever changed: in the voice round, 16 stills around the proton's lines and 6 around the near-misses.
6. **Sound.** `synth_audio.py` plays the film's own arrangement from [`score.py`](score.py) and the SFX from the timeline in about 18 s, then mixes and masters them.
7. **Render.** The render takes about 2 minutes at 8× concurrency with `--gl=angle`. ffmpeg then lays the mastered mix onto the picture and converts it to yuv420p BT.709.
8. **Motion QA.** `qa.mjs` checks freezes, motion per scene and per cut, and loudness on the final AAC.

When the tools moved from this repo's `scripts/` into the skill, the voice, the phrase timings, the timeline, the grain tiles and the mix all came out byte-identical to the versions made before the move. The voice round extended `voiceover.py` the same way: run on the v1.0.0 script, it still writes a byte-identical `vo.wav` and `vo.json`.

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

## Voice round (v1.1.0): a new narrator, and the proton talks

The narrator is now a British male voice, and the proton speaks four lines of its own: "Hello, universe!" when it is born, "Nope! Nope! Nope!" as it dodges, "Finally!" when it catches its electron, and "Hello, you!" from inside the drop of water. Its lines appear in speech bubbles, and its mouth opens with its voice. Captions skip the proton's lines, because the bubble is the caption.

| Found | Fix |
|---|---|
| At speed 1.0, `bm_george` reads 154 words a minute, against 168 for `af_heart`. The film grew from 66.9 s to 83.6 s. | Speed 1.12: 168 words a minute, and 78.6 s with the proton's lines. |
| The three dodges ran on fixed offsets (0, 0.45 and 0.9 s) from one cue, so they couldn't follow a line. | Each dodge starts on one "Nope!" (cues `reactor.dodge`, `dodge2` and `dodge3`), at least 0.26 s apart. |
| The near-miss nuclei flew sideways at the hero's height. A sideways dodge can't avoid that, so they passed straight behind the hero. | Each nucleus falls from the top through the spot the hero just left, 45 px beyond it, and reaches the hero's height 4 frames after its "Nope!". It clears the hero by 33–158 px. |
| The finale's callout opened at the start of the last line, too late for "Hello, you!". | It opens 0.3 s before the proton's line, and the bubble points at it. |

Measured on test lines, `af_heart` at +3 semitones came out 1.17 and 1.21 times its unshifted pitch (the target is 1.19), and 5–10 % shorter than the unshifted line.

## Final QA (out/early-universe.mp4)

`node skills/explainer-studio/scripts/qa.mjs out/early-universe.mp4 --timeline src/data/timeline.json`:

| Check | Result |
|---|---|
| Format | H.264 High, yuv420p, TV range, BT.709, 30 fps, 2358 frames, 78.60 s. AAC LC, 48 kHz, 258 kbps. faststart. 62.2 MB. |
| Freezes ≥ 0.4 s | none |
| Loudness after AAC | −14.0 LUFS integrated, LRA 1.7 LU, true peak −3.1 dBTP |
| Voice sync | the voice's loudness envelope against the final AAC: r = 0.985 at 0 ms lag |
| Hook → rewind seam | max change 3.0 (12.6 before the dive fix) |
| Other seams | all 6.5 or less, except the planned flash into inflation |
| Planned spikes | the rewind flash, 23.8 at 11.17 s. The zoom into the atom, the pull-back and the star ignitions show as bumps of 3.7–6.5. |

The motion column is the mean change in luma between frames, on a scale of 0 to 255.

| Scene | Median | Quietest second | Note |
|---|---|---|---|
| hook | 0.19 | 0.14 | twinkle and a slow push |
| rewind | 1.75 | 0.78 | |
| inflation | 0.28 | 0.23 | the frame is bright, so its changes are small in luma |
| quarks | 1.29 | 1.14 | |
| proton | 1.17 | 0.75 | |
| reactor | 0.72 | 0.52 | the dodges and falling nuclei |
| fog | 0.66 | 0.45 | |
| atom | 0.78 | 0.65 | |
| light | 1.22 | 1.05 | calmer on purpose: 1.79 before the review round |
| cmb | 0.84 | 0.48 | |
| stars | 0.49 | 0.14 | 0.06 before the drift fix |
| payoff | 0.78 | 0.22 | calmer than v1.0.0 (1.09): it now holds on the callout for "Hello, you!" |
| end | 0.18 | 0.13 | twinkle, push, the wink |

## Known limits

- **The score is synthesized** from additive pads, plucks and noise in numpy. It is license-clean and stays in sync, but it is simple. For a production release, swap in a licensed track and keep the ducking and mastering steps.
- **The voices are stock Kokoro voices.** To try another narrator, change `voice`, `lang` and `speed` in `script.json` and run the four pipeline steps again: every scene, cue and sound retimes itself.
- **Caption timing is estimated,** because Kokoro gives no timestamps. It is close at the phrase level, but it is not word-accurate. A forced aligner such as whisper would tighten it.
- **The three.js "THREE.Clock is deprecated" warning** comes from @react-three/fiber and is harmless.
- **`reel-edit` was not used.** It is for beat-synced music edits, and this is a narrated explainer.
