# Brief: "The oldest part of you"

A 79-second vertical explainer about the early universe, made only with code: Remotion, SVG and three.js. It uses no image or video models. It is the sample film for the first five skills in [`skills/`](../../skills).

| | |
|---|---|
| Format | 1080 × 1920, 30 fps, 78.6 s, H.264 + AAC, −14 LUFS |
| Viewer | curious scroller on Shorts, Reels or TikTok; no physics background |
| One idea | Most atoms in your body are hydrogen. Every hydrogen nucleus is a proton made in the first second of the universe. So part of you is about 13.8 billion years old. |
| Hook | bold claim, then "Let me explain." |
| Hero | one original proton mascot that we follow from its birth to the inside of a person |
| Voices | a British narrator (Kokoro `bm_george`), and the proton itself: four short lines in a voice pitched up 3 semitones, shown in speech bubbles |
| Done means | every fact sourced below; one focal point per scene; nothing static; captions readable on every background; stills QA and motion QA pass; −14 LUFS with true peak ≤ −2 dBTP measured after AAC |

## Skills used

| Skill | What it gave this film |
|---|---|
| `explainer-studio` | the pipeline: brief, hook, voice-first timing (`timeline.json` is the only clock), springs and easing as numbers, local Kokoro voice, synthesized score, stills QA, mastering |
| `voiceover` (the same tool that `explainer-studio` bundles) | two voices: the narrator and the proton; the proton's mouth curves and the timing of its speech bubbles |
| `flat-cosmos-explainer` | the look: indigo space, color equals temperature, the mascot and its speech bubbles, pill labels, glow only on light sources, grain |
| `editorial-explainer` | the numbers: source chips, the count-up "13.8 billion", the highlight box, the ×10²⁶ type-out, the 75 / 25 bar, the dashed circle, the callout bubble |
| `story-short-3d` | the story spine (one hero, one strange premise), phrase-by-phrase captions, and the 3D cutaway of the cosmic microwave background |

## Studio rules (bans are specific)

- No HUD grids, scanlines, lens flares or glowing text. The inflation grid is the one grid, and it stands for space itself.
- Only light sources glow: stars, photons, the white-hot early universe.
- One focal point per scene. Labels point at things. Graphics stay out of the caption band (y 1440–1580).
- Color is temperature: indigo → white-hot → orange plasma → rose fog → dark → starlight → indigo.
- Motion is cause and effect: a sound lands one frame after its picture. Characters use springs with ζ 0.5, cards ζ 0.8, text ζ 1.0.
- No branding, characters or footage from the channels that inspired the formats.

## Scenes

| Scene | Time (s) | Voice | Picture |
|---|---|---|---|
| hook | 0.0–6.5 | Most of the atoms in your body are 13.8 billion years old. Let me explain. | A person made of atoms; the hydrogen lights up teal; a sourced count-up; dive into one atom |
| rewind | 6.5–11.4 | Rewind the universe… hotter and hotter. | Galaxies rush inward; the sky heats to white; flash |
| inflation | 11.4–17.1 | …space itself stretched a hundred trillion trillion times. | Grid of space stretches; ×10²⁶ with the zeros typed out |
| quarks | 17.1–22.0 | …a boiling soup of quarks. | Quark soup with a pill label |
| proton | 22.0–27.9 | They snapped together in threes… a proton. **Proton:** "Hello, universe!" | Three quarks spring together; the hero is born and says hello in a speech bubble |
| reactor | 27.9–39.0 | For a few minutes… a nuclear reactor… Our proton dodged every collision. **Proton:** "Nope! Nope! Nope!" | Fusion flashes leave helium behind; 75 / 25 by-mass bar; three nuclei fall at the hero, and it sidesteps one on each "Nope!" |
| fog | 39.0–46.8 | Then came 380,000 years of fog. Light couldn't travel… | Opaque plasma; photons zigzag between electrons |
| atom | 46.8–52.6 | Until things cooled enough… become an atom. **Proton:** "Finally!" | The hero catches an electron |
| light | 52.6–56.0 | The fog cleared, and light finally broke free. | The fog clears outward; photons fly free |
| cmb | 56.0–60.8 | That light still fills the sky today, stretched into faint microwaves. | 3D cutaway shell of the oldest light with Earth at the center; the wave stretches |
| stars | 60.8–65.6 | About 100 million dark years later, gravity lit the first stars. | Gas falls inward and heats; six stars ignite on their sounds |
| payoff | 65.6–73.8 | And our proton? 13.8 billion years later, it's in a drop of water, inside you. **Proton:** "Hello, you!" | The hero travels through time, joins a water molecule, then the camera pulls out of the same atom the hook dived into; a callout opens on the hero, which says hello |
| end | 73.8–78.6 | So part of you is almost as old as time. | Hydrogen glows across the person; the hero in the callout winks; title card |

## Fact sheet

| Claim on screen | Value used | Source |
|---|---|---|
| Age of the universe | 13.8 billion years (13.787 ± 0.020) | Planck Collaboration 2018 results VI, *A&A* 641, A6 (2020) |
| Most atoms in a body are hydrogen | ~62% of atoms by count | "Composition of the human body", Wikipedia, citing R. A. Freitas Jr., *Nanomedicine* Vol. I (1999) |
| Inflation | space grew by at least ~10²⁶ in ~10⁻³² s | standard inflationary cosmology (Guth 1981; ~60 e-folds ≈ 10²⁶); labeled "leading theory" on screen |
| Quark soup to protons | ~10⁻⁶ s (one microsecond) | Particle Data Group, *Big-Bang Cosmology* review |
| Fusion lasts a few minutes | ~3 minutes; ~75% hydrogen and ~25% helium by mass | Particle Data Group, *Big-Bang Nucleosynthesis* review (Yₚ ≈ 0.245) |
| Universe opaque until recombination | ~380,000 years, ~3,000 K | Planck 2018 (z* ≈ 1090); standard rounding |
| The oldest light today | 2.7 K (−270 °C), microwaves | Fixsen 2009, *ApJ* 707, 916 (T = 2.7255 K) |
| Stretched from ~1 µm to ~1 mm | Wien peak: 2.898 mm·K / T, at 3,000 K and at 2.725 K | Wien's displacement law |
| First stars | ~100–200 million years | Bromm 2013, *Rep. Prog. Phys.* 76, 112901 (review) |
| Your hydrogen came from the Big Bang | its proton was made in the first second | follows from the rows above |

The script says "atoms" where strictly it means their nuclei. A hydrogen atom's proton dates from the first second. The atom itself, a proton plus an electron, first formed at recombination, about 380,000 years later. The film shows exactly this: the hero catches its electron in the fog. Saying "atoms" in the hook is a deliberate simplification for a 60-second format.
