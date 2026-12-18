---
name: explainer-studio
description: The shared pipeline for coded explainer videos (Remotion or three.js, no AI video models). Use it for any explainer, science short, documentary-style reel or "one prompt, one film" request, alone or with a style skill such as flat-cosmos-explainer, editorial-explainer or story-short-3d. Covers the brief, the hook, timing-first builds, numbers-instead-of-adjectives, spring and easing values, local voiceover, a synthesized score, motion QA and export, with a bundled tool for each step.
license: MIT
---

# Explainer studio

One repeatable loop for every film:

**brief → script → voice → timeline → style frames → build → QA → master → export**

The tools are in this skill's `scripts/` folder and starter files are in `templates/`. Below, `<skill-dir>` means the folder that holds this SKILL.md (in Claude Code: `${CLAUDE_SKILL_DIR}`). Run every command from the root of the Remotion project. Paths are relative to it, and each tool's `--help` or header comment lists its options.

| Tool | What it does | Needs |
|---|---|---|
| `scripts/voiceover.py` | `script.json` → the voice `public/audio/vo.wav` and phrase timings `src/data/vo.json`, with a voice per line, character voices and mouth curves (`--srt` adds SubRip captions) | Python 3.10+ with `kokoro-onnx`, `soundfile`, `numpy`, and the Kokoro-82M model files |
| `scripts/build-timeline.mjs` | `vo.json` + the film's beats → `src/data/timeline.json`, the master clock | Node 18+ |
| `scripts/synth_audio.py` | the clock → score, SFX, mix and the master `public/audio/mix.wav` (uses `audio_kit.py`) | Python with `numpy`, `soundfile`; ffmpeg |
| `scripts/stills.mjs` | stills across every scene, tiled into contact sheets in `out/stills/` | a Remotion project; ffmpeg |
| `scripts/qa.mjs` | format, freezes, motion per scene and per cut, loudness | ffmpeg and ffprobe |
| `scripts/make-grain.mjs` | 8 seeded film-grain tiles in `public/grain/` | Node 18+ |

Kokoro's model files (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) come from the [kokoro-onnx model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) on GitHub. Put them in `~/tts-models/kokoro/` or point `KOKORO_DIR` at them.

Pick one look and use it for the whole film. Each look is its own skill:

| Skill | Look | Best for |
|---|---|---|
| `flat-cosmos-explainer` | flat vector, deep indigo, glowing light sources, a mascot | science, space, biology, "what if" |
| `editorial-explainer` | maps, photo cards, highlighted words, big sourced numbers | news, economics, history, geopolitics |
| `story-short-3d` | vertical 3D story with a narrator, cutaways, phrase captions | "this man did X", "what happens if", how-it-works shorts |
| `map-explainer` | one continuous camera over a paper map, red marker, taped paper tags | geography, borders, routes, "why is this place like this" |
| `whiteboard-explainer` | black marker drawings that draw themselves, one accent color | ideas, business, psychology, how-it-works |
| `kinetic-type` | the narration as big type that lands word by word | hooks, quotes, opinions, launches, fast lists |
| `math-explainer` | dark board, color-coded symbols, equations that build and transform | math, physics, machine learning, statistics |
| `stick-figure-explainer` | stick figures with poses and speech bubbles, reaction cuts | "what if" stories, life advice, comic explainers |

Devices from other skills are allowed when they help someone understand, such as a sourced big number inside a flat-cosmos film. Keep one palette and one type system.

## 1. Brief (write it before any code)

Keep it in `docs/<film>/BRIEF.md`, starting from `templates/BRIEF.md`:

- **Audience, platform, length, aspect.** Example: curious 16–30, Reels/Shorts, 60–75 s, 1080×1920 at 30 fps.
- **Studio rules.** Exact hex palette, two fonts (one sans, one serif), motion values, and a **Bans** line that names the defaults you don't want, for example "no glowing text, no HUD grids, no lens flares, no purple-gradient filler". Saying "avoid an AI look" only swaps one default for another, so name each banned style.
- **Scene table.** `Scene | Time | What the viewer sees | Motion | Easing | Sound`. The times must add up to the total.
- **Fact sheet.** Every number that will be on screen or in the voiceover, with its source. If you can't source it, don't use it.

## 2. Script rules

- **The first spoken line is the hook.** Use a bold, true claim and then "Let me explain." Never open with background.
- **One idea per scene.** A scene ends when its idea lands.
- **Give the film a protagonist,** even in science: one proton, one coin, one cell. A character makes facts feel like a story.
- **Let the protagonist speak, a little.** Two to four reactions of one to four words, such as "Nope!" or "Finally!", in its own voice. They turn a diagram into a scene and leave the narrator in charge. Show them in speech bubbles, not in the caption band.
- **Pay off the hook at the end.** The last line answers the first.
- **Aim for about 155 spoken words a minute** with a local voice at speed 1.0. A 70 s short is about 170 words.

## 3. Timing first: the voice is the clock

1. Write `docs/<film>/script.json` in the format of `templates/script.json`: one entry per spoken line, each with its scene id and its caption phrases. An optional `say` array gives the spoken form of each phrase, such as "ten to the minus thirty-two" for "10⁻³²".
2. Generate the voice locally:
   `python <skill-dir>/scripts/voiceover.py docs/<film>/script.json`
   It uses Kokoro-82M (Apache-2.0) and writes `public/audio/vo.wav` plus `src/data/vo.json` with per-line and per-phrase start and end times. Kokoro returns no word timings, so phrase times are estimated from phoneme counts and snapped to the nearest pause.
   Any line can change `voice`, `speed`, `lang`, `pitch` (in semitones) or `gain`, or add a `pause` before it. Name characters in a top-level `speakers` map and give their lines a `speaker`. Those lines get a `mouth` curve in `vo.json`: one value per video frame (`--fps`), from 0 (shut) to 1. A pitch of +3 to +5 makes a small character, and −2 to −4 a big one, at the same tempo. The standalone `voiceover` skill documents the same tool for videos made outside this pipeline.
3. Name the film's beats in `docs/<film>/beats.mjs`, starting from `templates/beats.mjs`: cues pinned to phrases, and SFX hits pinned to cues. Then build the clock:
   `node <skill-dir>/scripts/build-timeline.mjs --beats docs/<film>/beats.mjs`
   It writes `src/data/timeline.json`: scenes (each starts 0.35 s before its first word), cues and SFX hits. Scenes, captions, labels, SFX hits and music cues **all read from this one file**. Don't time anything by hand.
4. Picture events are frame numbers. Put each sound hit **1 frame after** its picture event: you see the impact, then hear it. The builder's `hit()` adds that frame for you.

If a beat feels late, change the timeline and let everything move together. Don't nudge a single layer.

**Wiring the clock into Remotion:**

```tsx
import timeline from './data/timeline.json';

export const FPS = timeline.fps;
export const scene = (id: string) => timeline.scenes.find((s) => s.id === id)!;
// a cue in frames from its scene's start: what useCurrentFrame() returns inside that scene's <Sequence>
export const cueF = (name: keyof typeof timeline.cues, sceneId: string) =>
  Math.round((timeline.cues[name] - scene(sceneId).start) * FPS);

// In the composition: one <Sequence from={s.startFrame} durationInFrames={s.endFrame - s.startFrame}> per scene,
// captions from vo.json's lines[].chunks (text, start, end in seconds), and <Audio src={staticFile('audio/mix.wav')} />.
```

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
- **Vertical safe zones (1080×1920).** Keep 90 px clear at the sides, the top 200 px and the bottom 320 px. Captions live in the band at y ≈ 1440–1580. Keep scene graphics out of that band, and out of any fixed on-screen element such as a clock or a counter: fade particles and lines as they approach those zones.
- **No static beats.** Every scene has something moving for its whole length: a slow push, a drift, a count-up or particles.

## 6. Sound

- **Voice.** Kokoro on CPU or GPU. Good explainer voices are `af_heart`, `bm_george`, `bm_fable` and `am_michael`. At speed 1.0 they read 168, 154, 182 and 150 words a minute, so set the speed for 155–170 (`bm_george` at about 1.1). British voices need `"lang": "en-gb"`. Leave about 0.25 s between lines and 0.6 s at scene breaks. Give a character a base voice unlike the narrator's, then pitch it.
- **Score.** Synthesize it in code, with no samples or licenses. `audio_kit.py` has the parts: detuned pads, plucks, a sub, bells, glides, filtered noise, and a 24-sound SFX bank (`whoosh`, `pop`, `tick`, `boom`, `flash`, `shimmer`, `chime`, `swell`, `ignite` and more; the full list is in `sfx_make`). Write the film's score as `build_music(kit, tl, n)` in `docs/<film>/score.py`, starting from `templates/score.py`. A pad follows the story's temperature or mood, and a filter opens on reveals. Plucks give character beats, a sub drop marks big moments, filtered-noise whooshes carry transitions, and high partials make shimmer. Without a score file you get `default_score`: one chord per scene.
- **One command mixes and masters:**
  `python <skill-dir>/scripts/synth_audio.py --score docs/<film>/score.py`
  It reads `public/audio/vo.wav` and `src/data/timeline.json`, and writes `music.wav`, `sfx.wav`, `mix_raw.wav` and the master `mix.wav` to `public/audio/`. For a second cut in the same project, such as one voice under several looks, give it `--timeline`, `--audio-dir` and `--vo`. `--music-under` sets how far the music sits under the voice: 15 LU by default, 22 or more for a 3D story short, where the SFX carry the action.
- **Mix.** Measure, don't guess. Set the music about 15 LU under the voice by measured loudness, then duck it another 6 dB under speech. Normalize every SFX hit to the same peak and then apply its own gain, about 7 dB under the voice. Sustained tones such as glides and pads sound far louder than clicks at the same peak, so give them half the gain.
- **Master.** Compress the voice gently (3:1 above −12 dBFS), then use a look-ahead limiter and adjust gain until the mix reads −14 LUFS integrated with a true peak of −2 dBTP or lower. AAC encoding raises peaks by up to about 1 dB, so the limiter's ceiling is −3.3 dBFS. **Measure again on the final AAC file.**
- **Mux.** Don't trust the renderer's audio pass. Put the mastered WAV onto the rendered picture with ffmpeg (section 8).

## 7. QA: stills lie, so measure motion

Before you call a film done:

1. **Do one fix round on stills before any full render.** `node <skill-dir>/scripts/stills.mjs --comp <CompositionId>` renders stills across every scene with one bundle and one browser, about 0.6 s a still, and tiles them into contact sheets in `out/stills/`. Add times in seconds to look at exact moments: `stills.mjs 4.5 12 30.2 --comp <CompositionId>`. First stills usually come out too wide or too empty. Fix framing there, because stills cost seconds and renders cost minutes.
2. **Make a contact sheet** every 0.5 s, and check pose, spacing, text in bounds and the caption band.
3. **Run `node <skill-dir>/scripts/qa.mjs out/<film>.mp4`.** It reports four checks, each as a number:
   - Format.
   - Freezes of 0.4 s or more. Any freeze you didn't plan is a bug.
   - A motion graph for each scene: median change, the quietest second, and the biggest spike. Every planned move should show up as a bump. A scene whose quietest second is near 0 is a static beat.
   - Loudness of the final AAC.
4. **Check the seams.** `qa.mjs` prints the biggest change within 10 frames of every cut. Pull frames on both sides of any cut that spikes. A zoom-through that drags big blurred shapes across the next scene needs its extra layers faded first.
5. **Use a separate reviewer.** The reviewer should not be the builder: a fresh agent or a second pass that tries to break each shot. Report every check with its number, not "looks good".
6. **Then press play and watch it** with sound, all the way through.

## 8. Export

Render the picture, then put the mastered mix on it and convert the color in one ffmpeg pass:

```bash
npx remotion render <CompositionId> out/<film>-render.mp4 --crf=18 --jpeg-quality=95   # three.js scenes: add --gl=angle
ffmpeg -i out/<film>-render.mp4 -i public/audio/mix.wav -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 19 -profile:v high -colorspace bt709 -color_primaries bt709 \
  -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -shortest out/<film>.mp4
```

That gives H.264 High, yuv420p, BT.709, TV range, AAC at 256 kbps and fast start. Remotion's JPEG frames come out as full-range `yuvj420p` with a BT.601 matrix, which the `scale` filter converts. For a loop, render frames 0 to N−1, never frame N.

## Done means

The full-length MP4 renders, every QA check passes and is reported with its number, and `docs/<film>/NOTES.md` lists what changed. Treat a failed render, a missing font or a timeout as an ordinary obstacle: fix it and keep going.

## Respect the source formats

These skills learn from formats that famous channels made popular. Don't copy their characters, logos, music, intros or exact designs. Build your own mascot and visual identity, and never pass a film off as theirs.
