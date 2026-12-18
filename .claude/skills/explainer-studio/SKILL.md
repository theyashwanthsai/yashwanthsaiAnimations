---
name: explainer-studio
description: The shared pipeline for coded explainer videos (Remotion or three.js, no AI video models). Use it first for any explainer, science short, documentary-style reel or "one prompt, one film" request, before the style skills flat-cosmos-explainer, editorial-explainer or story-short-3d. Covers the brief, the hook, timing-first builds, numbers-instead-of-adjectives, spring and easing values, local voiceover, a synthesized score, motion QA and export.
---

# Explainer studio

One repeatable loop. Every film in this repo goes through it:

**brief → script → voice → timeline → style frames → build → QA → master → export**

Pick one look from the style skills and use it for the whole film:

| Skill | Look | Best for |
|---|---|---|
| `flat-cosmos-explainer` | flat vector, deep indigo, glowing light sources, a mascot | science, space, biology, "what if" |
| `editorial-explainer` | maps, photo cards, highlighted words, big sourced numbers | news, economics, history, geopolitics |
| `story-short-3d` | vertical 3D story with a narrator, cutaways, phrase captions | "this man did X", "what happens if", how-it-works shorts |

Devices from other skills are allowed when they help someone understand, such as a sourced big number inside a flat-cosmos film. Keep one palette and one type system.

## 1. Brief (write it before any code)

`docs/<film>/BRIEF.md` holds:

- **Audience, platform, length, aspect.** Example: curious 16–30, Reels/Shorts, 60–75 s, 1080×1920 at 30 fps.
- **Studio rules.** Exact hex palette, two fonts (one sans, one serif), motion values, and a **Bans** line that names the defaults you don't want, for example "no glowing text, no HUD grids, no lens flares, no purple-gradient filler". Saying "avoid an AI look" only swaps one default for another, so name each banned style.
- **Scene table.** `Scene | Time | What the viewer sees | Motion | Easing | Sound`. The times must add up to the total.
- **Fact sheet.** Every number that will be on screen or in the voiceover, with its source. If you can't source it, don't use it.

## 2. Script rules

- **The first spoken line is the hook.** Use a bold, true claim and then "Let me explain." Never open with background.
- **One idea per scene.** A scene ends when its idea lands.
- **Give the film a protagonist,** even in science: one proton, one coin, one cell. A character makes facts feel like a story.
- **Pay off the hook at the end.** The last line answers the first.
- **Aim for about 155 spoken words a minute** with a local voice at speed 1.0. A 70 s short is about 170 words.

## 3. Timing first: the voice is the clock

1. Write `docs/<film>/script.json`: one entry per line, each with its scene id and its caption phrases.
2. Generate the voice locally with `python scripts/voiceover.py docs/<film>/script.json`. It uses Kokoro-82M (Apache-2.0) and writes `public/audio/vo.wav` plus `src/data/vo.json` with per-line and per-phrase start and end times. Kokoro returns no word timings, so phrase times are estimated from phoneme counts and snapped to the nearest pause.
3. Build `src/data/timeline.json` from those times with `node scripts/build-timeline.mjs`. Scenes, captions, labels, SFX hits and music cues **all read from this one file**. Don't time anything by hand.
4. Picture events are frame numbers. Put each sound hit **1 frame after** its picture event: you see the impact, then hear it.

If a beat feels late, change the timeline and let everything move together. Don't nudge a single layer.

## 4. Numbers, not adjectives

The model can't act on "premium" or "smooth". It can act on numbers.

| Instead of | Write |
|---|---|
| smooth entrance | `Easing.bezier(0.16, 1, 0.3, 1)`, 18–24 frames at 30 fps |
| snappy exit | `Easing.bezier(0.7, 0, 0.84, 0)`, 40–50 % shorter than the entrance |
| poppy label | `Easing.bezier(0.34, 1.56, 0.64, 1)` |
| bouncy | spring damping ratio **0.5** (two bounces), for characters and comedy |
| subtle bounce | damping ratio **0.8** (one small bounce), for cards, labels and logos |
| no bounce | damping ratio **1.0**, for text people must read |
| fast cuts | a new shot every 2–4 s, cut on a VO phrase boundary |
| readable | text holds at least 0.3 s per word + 0.5 s |
| stagger | words 2–4 frames apart, list items 1–3 frames apart |
| overlap | the next move starts at 30–50 % of the previous one |
| squash and stretch | crouch 1.2×0.75, take-off 0.85×1.28, landing 1.25×0.75, volume kept |

The damping ratio is ζ = c / (2√(k·m)). Remotion's default `spring()` (mass 1, stiffness 100, damping 10) is ζ = 0.5. Damping 16 gives ζ = 0.8, and damping 20 gives ζ = 1.0.

**Determinism.** Every pose is a pure function of the frame. Use no `Math.random()`, no accumulated state and no CSS transitions. Use seeded random (`random('seed')` in Remotion) and closed-form springs. Then frame 300 renders the same whether you seek to it cold or play into it.

## 5. Camera and layout

- **One focal point per scene.** Decide what the eye lands on first.
- **Size the hero.** The main character is at least 170 px wide at 1080 px in every main shot.
- **Get energy from cuts and motivated moves, not fake zooms.** A beautiful angle holds for a full phrase.
- **Text is fully in frame or fully out,** never cut at an edge.
- **Vertical safe zones (1080×1920).** Keep 90 px clear at the sides, the top 200 px and the bottom 320 px. Captions live in the band at y ≈ 1440–1580. Keep scene graphics out of that band.
- **No static beats.** Every scene has something moving for its whole length: a slow push, a drift, a count-up or particles.

## 6. Sound

- **Voice.** Kokoro on CPU or GPU. Good explainer voices are `bm_george`, `bm_fable` and `am_michael`. Leave about 0.25 s between lines and 0.6 s at scene breaks.
- **Score.** Synthesize it in code with `scripts/synth_audio.py`, using no samples or licenses. A pad follows the story's temperature or mood, and a filter opens on reveals. Plucks give character beats, a sub drop marks big moments, filtered-noise whooshes carry transitions, and high partials make shimmer.
- **Mix.** Measure, don't guess. Set the music about 15 LU under the voice by measured loudness, then duck it another 6 dB under speech. Normalize every SFX hit to the same peak and then apply its own gain, about 7 dB under the voice. Sustained tones such as glides and pads sound far louder than clicks at the same peak, so give them half the gain.
- **Master.** Compress the voice gently (3:1 above −12 dBFS), then use a look-ahead limiter and adjust gain until the mix reads −14 LUFS integrated with a true peak of −2 dBTP or lower. **Measure on the final AAC file**, because encoding raises peaks. `scripts/synth_audio.py` does all of this.
- **Mux.** Don't trust the renderer's audio pass. Put the mastered WAV onto the rendered picture with ffmpeg (see the README).

## 7. QA: stills lie, so measure motion

Before you call a film done:

1. **Do one fix round on stills before any full render.** `node scripts/stills.mjs` renders stills across every scene with one bundle and one browser, about 0.6 s a still, and tiles them into contact sheets. First stills usually come out too wide or too empty. Fix framing there, because stills cost seconds and renders cost minutes.
2. **Make a contact sheet** every 0.5 s, and check pose, spacing, text in bounds and the caption band.
3. **Run `node scripts/qa.mjs out/<film>.mp4`.** It reports four checks, each as a number:
   - Format.
   - Freezes of 0.4 s or more. Any freeze you didn't plan is a bug.
   - A motion graph for each scene: median change, the quietest second, and the biggest spike. Every planned move should show up as a bump. A scene whose quietest second is near 0 is a static beat.
   - Loudness of the final AAC.
4. **Check the seams.** Pull frames on both sides of every cut. A zoom-through that drags big blurred shapes across the next scene needs its extra layers faded first.
5. **Use a separate reviewer.** The reviewer should not be the builder: a fresh agent or a second pass that tries to break each shot. Report every check with its number, not "looks good".
6. **Then press play and watch it** with sound, all the way through.

## 8. Export

H.264 High, yuv420p, BT.709, TV range, 30 or 60 fps, AAC at 256 kbps, `-movflags +faststart`. Remotion's JPEG frames come out as full-range `yuvj420p` with a BT.601 matrix, so convert them with `scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709` and tag the color. For a loop, render frames 0 to N−1, never frame N.

## Done means

The full-length MP4 renders, every QA check passes and is reported with its number, and `docs/<film>/NOTES.md` lists what changed. Treat a failed render, a missing font or a timeout as an ordinary obstacle: fix it and keep going.

## Respect the source formats

These skills learn from formats that famous channels made popular. Don't copy their characters, logos, music, intros or exact designs. Build your own mascot and visual identity, and never pass a film off as theirs.
