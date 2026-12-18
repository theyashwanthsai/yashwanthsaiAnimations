# Brief: one story, eight looks

Eight 29-second vertical samples that tell the same short story with the same voice, one per style skill, so the looks can be compared side by side. Like the sample film, they are made only with code: Remotion, SVG and three.js, plus d3-geo, roughjs and KaTeX for the map, whiteboard and math looks.

| | |
|---|---|
| Format | 1080 × 1920, 30 fps, 28.7 s each, H.264 + AAC, −14 LUFS |
| Viewer | curious scroller on Shorts, Reels or TikTok; no physics background |
| One idea | Most atoms in your body are hydrogen, and every hydrogen nucleus is a proton made in the first second of the universe. So part of you is 13.8 billion years old. |
| Hook | bold claim, then "Let me explain." |
| Voice | one take for all eight: Kokoro `bm_george` (`en-gb`) at speed 1.12, 28.72 s, from [`script.json`](script.json) |
| Clock | one set of story cues, [`cues.mjs`](cues.mjs). Each look adds its own beats and sound effects in `beats-<look>.mjs` and its own score in `score-<look>.py`. |
| Done means | every fact sourced; one focal point per shot; nothing static; captions readable on every background and clear of graphics; stills QA and motion QA pass; −14 LUFS with true peak ≤ −2 dBTP measured after AAC |

## The eight looks

| Composition | Skill | The look | Captions | Music |
|---|---|---|---|---|
| `SampleFlatCosmos` | `flat-cosmos-explainer` | Flat vector shapes on soft gradients, and color is temperature: warm in the first second, rose in the fog, indigo once it clears. A proton mascot with a face, pill labels, and glow only on light sources. | white Inter 800 with a dark stroke; numbers and key words in yellow | warm pads that follow the temperature, plucks on the action |
| `SampleEditorial` | `editorial-explainer` | Newsprint paper, ink and a yellow highlighter. Serif numbers count up, every fact carries a source chip, and photo cards, dashed circles and a "time since the Big Bang" ruler place each moment. | ink boxes from "Let me explain" to the end card, because the hook and the end card already set the words in type | a calm news-desk pulse |
| `Sample3D` | `story-short-3d` | A stylized 3D toy world under a three-point light: a person on a floating island, a cutaway into the body, a dive into one atom. A new shot every 2–4 s on hard cuts, and the last shot ends on the first, so it loops. | white Inter 800 with a dark stroke, one key word in yellow | almost none: a low drone 22 LU under the voice; the sound effects carry the action |
| `SampleMap` | `map-explainer` | A vintage paper map. It opens on a YOU pin on a real world map (d3-geo, Natural Earth 110m), then pulls out to an "Atlas of Time" chart with one region per era. One continuous camera follows a red marker route with taped paper tags and a measuring line that counts 380,000 years, and ends on a full pull-back. | ink boxes | a warm documentary bed: low pads that move with the camera, a slow pluck pulse, a lift on the final pull-back |
| `SampleWhiteboard` | `whiteboard-explainer` | One big board in six patches. Marker strokes (roughjs, fixed seeds) draw in time with the voice behind a felt-tip marker, red is the only accent, and the camera glides between patches and pulls back to the whole board at the end. | handwritten ink captions, until the end card | soft plucks over thin pads, with a quiet marker squeak under every stroke |
| `SampleKinetic` | `kinetic-type` | The narration is the picture: big Anton type, a new layout every phrase, words that slam, slide, drop and count on estimated word times. The background flips between ink and paper on each section turn. | none: the type is the caption | a 111 bpm kick with plucks and pads |
| `SampleMath` | `math-explainer` | A dark board with color-coded symbols that keep their color all film: a 62-of-100 hydrogen grid, u+u+d → p⁺, a log time axis, a cooling curve through 3,000 K at 380,000 yr, p⁺ + e⁻ → H and 2H + O → H₂O, built with KaTeX. | captions in the symbols' colors | calm, dull pads that change when an idea lands, a sub on the two transforms |
| `SampleStickFigure` | `stick-figure-explainer` | A stick figure with a glass of water reacts to the claim, and a small proton character tells the story in speech bubbles ("Ta-da!", "Are we there yet?", "Gotcha!"), with reaction cuts on the joke beats. | white Inter 800 with a dark stroke | light, bouncy plucks, a beat of silence before the reaction cut |

## Rules all eight share

- No branding, characters or footage from the channels that made these formats popular.
- One focal point per shot. Labels point at things. Graphics stay out of the caption band (y 1440–1580).
- A sound lands one frame after its picture event.
- The timelines are built, never edited by hand.

## Sources

| Fact | Source |
|---|---|
| The universe is 13.8 billion years old (13.787 ± 0.020) | Planck Collaboration 2018 results VI, *A&A* 641, A6 (2020) |
| About 62% of the atoms in the body are hydrogen, by count | R. A. Freitas Jr., *Nanomedicine* Vol. I (1999) |
| The quark soup became protons about a microsecond (10⁻⁶ s) in | Particle Data Group, *Big-Bang Cosmology* review |
| The universe stayed an opaque fog until about 380,000 years, when it had cooled to about 3,000 K | Planck 2018 (z* ≈ 1090); standard rounding |

These are the film's own sources: see [`../early-universe/BRIEF.md`](../early-universe/BRIEF.md).

## Rebuild

From the repo root, with the explainer-studio tools:

1. Voice: `python skills/explainer-studio/scripts/voiceover.py docs/style-samples/script.json --audio public/audio/samples/vo.wav --json src/data/samples/vo.json`
2. Timelines, once per look (`flat`, `editorial`, `story3d`, `map`, `whiteboard`, `kinetic`, `math`, `stick`): `node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-<look>.mjs --out src/data/samples/<look>.json`
3. Sound: the command at the top of each `score-<look>.py`. The 3D score adds `--music-under 22`.
4. Picture: `npx remotion render <Composition> out/sample-<look>-render.mp4 --crf=18 --jpeg-quality=95`, adding `--gl=angle` for `Sample3D`. Then mux and QA as in the explainer-studio skill, section 8.
