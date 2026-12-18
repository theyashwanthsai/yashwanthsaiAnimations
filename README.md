# yashwanthsaiAnimations

This repo holds explainer videos made entirely in code, plus the Claude skills that make them. Everything is built with Remotion, SVG and three.js. There are no image or video models, and a full film costs $0 in generation fees.

The sample film is **"The oldest part of you"**. It is a 67-second vertical explainer about the early universe. We follow one proton from the first microsecond to a drop of water inside you.

<p align="center">
  <img src="docs/early-universe/frames/hook.jpg" width="240" alt="Hook: a person made of atoms, with 13.8 billion years old" />
  <img src="docs/early-universe/frames/cmb.jpg" width="240" alt="3D cutaway of the cosmic microwave background with Earth at the center" />
  <img src="docs/early-universe/frames/end.jpg" width="240" alt="Ending: the hydrogen in a person glows, title The oldest part of you" />
</p>

## The skills

They live in [`.claude/skills/`](.claude/skills). Claude Code loads them automatically in this repo.

| Skill | Use it for |
|---|---|
| [`explainer-studio`](.claude/skills/explainer-studio/SKILL.md) | Start here. The shared pipeline:<br>• brief → script → voice → timeline → build → stills QA → sound → render → master<br>• motion written as numbers (springs, easing, holds)<br>• "done" defined up front |
| [`flat-cosmos-explainer`](.claude/skills/flat-cosmos-explainer/SKILL.md) | The flat-vector science look made popular by channels like Kurzgesagt: indigo space, mascots, pill labels, cutaways, color as temperature |
| [`editorial-explainer`](.claude/skills/editorial-explainer/SKILL.md) | The editorial look made popular by channels like Vox: maps, photo cards, highlighted text, big sourced numbers, dashed circles |
| [`story-short-3d`](.claude/skills/story-short-3d/SKILL.md) | The narrated 3D short made popular by channels like Zack D. Films: one strange premise, stylized three.js shots, cutaways, phrase captions |

These skills are original write-ups of each *format*. They are not affiliated with, and do not reuse anything from, those channels. See [docs/SOURCES.md](docs/SOURCES.md) for what was studied and credited.

## Make the film

You need Node 18+ and ffmpeg. Python with `kokoro-onnx`, `soundfile` and `numpy` is needed only to regenerate the voice.

```bash
npm i
npm run dev                      # Remotion Studio: preview and scrub the film
```

The voice (`public/audio/vo.wav`), the timeline and the mastered mix are already in the repo. You only need the steps below after changing the script or the sound:

```bash
# 1. narration + phrase timings (Kokoro-82M, local; model in ~/tts-models/kokoro or $KOKORO_DIR)
python scripts/voiceover.py docs/early-universe/script.json
# 2. the master clock: scenes, cues and SFX hits, all derived from the voice
node scripts/build-timeline.mjs
# 3. score + SFX from the same clock, mixed and mastered to -14 LUFS
python scripts/synth_audio.py
# 4. look before you fix: stills across every scene, as contact sheets in out/stills
node scripts/stills.mjs
```

Render and finish:

```bash
npx remotion render EarlyUniverse out/early-universe-render.mp4 --gl=angle --crf=18 --jpeg-quality=95
ffmpeg -i out/early-universe-render.mp4 -i public/audio/mix.wav -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 19 -profile:v high -colorspace bt709 -color_primaries bt709 \
  -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -shortest out/early-universe.mp4
```

The second step puts the mastered mix straight onto the picture. That way Remotion's audio pass can't shift the loudness, and the color is tagged as standard BT.709 yuv420p. On an i7-11800H the full render takes about 1 min 40 s.

## Layout

```
.claude/skills/        the four skills
docs/early-universe/   script.json, BRIEF.md (scene table and sourced fact sheet), NOTES.md (QA log)
docs/SOURCES.md        posts studied, what was not used, credits
scripts/               voiceover.py, build-timeline.mjs, synth_audio.py, stills.mjs, make-grain.mjs
src/EarlyUniverse.tsx  the composition: sky -> matter layers -> scenes -> hero -> time stamp -> captions -> grain
src/scenes/            one file per beat (Hook, Rewind, Inflation, Soup, Reactor, Plasma, CMB3D, FirstStars, Finale)
src/layers/            continuous layers that span scenes (QuarkField, Plasma, Hero)
src/components/        Background (color = temperature), Captions, TimeStamp, Labels, Art (mascot), Cosmos
src/data/              vo.json and timeline.json: the master clock
```

Remotion has its own license, which is free for individuals and small teams. See [remotion.dev/license](https://www.remotion.dev/license).
