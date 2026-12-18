# yashwanthsaiAnimations

Ten Claude skills for making explainer videos entirely in code, and a sample film made with them. Everything is built with Remotion, SVG and three.js (and Manim for math). There are no image or video models, and a film costs $0 in generation fees.

<p align="center">
  <img src="docs/early-universe/frames/hook.jpg" width="200" alt="Hook: a person made of atoms, with 13.8 billion years old" />
  <img src="docs/early-universe/frames/nope.jpg" width="200" alt="The proton sidesteps a falling nucleus and says Nope! Nope! Nope! in a speech bubble" />
  <img src="docs/early-universe/frames/cmb.jpg" width="200" alt="3D cutaway of the cosmic microwave background with Earth at the center" />
  <img src="docs/early-universe/frames/end.jpg" width="200" alt="Ending: the hydrogen in a person glows, title The oldest part of you" />
</p>

The sample film is **"The oldest part of you"**. It is a 79-second vertical explainer about the early universe. A British narrator follows one proton from the first microsecond to a drop of water inside you, and the proton talks back in its own voice. Download it from the [latest release](https://github.com/siddharthprakash1/yashwanthsaiAnimations/releases/latest).

There are also eight 29-second **style samples**, one for each style skill. They tell the same short story with the same voice, so the looks can be compared directly: flat cosmos, editorial, 3D story, map, whiteboard, kinetic type, math and stick figure. The latest release has the first three, plus a video that plays them side by side. Render the other five from Studio. Their code is in [`src/samples/`](src/samples), which Studio shows in the `StyleSamples` folder. Their brief, rebuild commands and QA notes are in [`docs/style-samples/`](docs/style-samples).

## The skills

Each skill is a folder in [`skills/`](skills) and works on its own. Install one, two or all ten.

| Skill | Use it for |
|---|---|
| [`explainer-studio`](skills/explainer-studio/SKILL.md) | The pipeline, with a tool for each step:<br>• brief → script → voice → timeline → build → stills QA → sound → render → master<br>• motion written as numbers (springs, easing, holds)<br>• local voiceover, synthesized score and SFX, motion and loudness QA<br>• templates for the brief, script, beats and score |
| [`voiceover`](skills/voiceover/SKILL.md) | Free local narration for any video, with phrase timings as JSON and SRT:<br>• a different voice per line, and character voices by pitch<br>• mouth curves for talking characters, and comic pauses<br>• no API key: Kokoro-82M runs on your CPU |
| [`flat-cosmos-explainer`](skills/flat-cosmos-explainer/SKILL.md) | The flat-vector science look made popular by channels like Kurzgesagt: indigo space, mascots, pill labels, cutaways, color as temperature |
| [`editorial-explainer`](skills/editorial-explainer/SKILL.md) | The editorial look made popular by channels like Vox: maps, photo cards, highlighted text, big sourced numbers, dashed circles |
| [`story-short-3d`](skills/story-short-3d/SKILL.md) | The narrated 3D short made popular by channels like Zack D. Films: one strange premise, stylized three.js shots, cutaways, phrase captions |
| [`map-explainer`](skills/map-explainer/SKILL.md) | The map documentary made popular by channels like RealLifeLore and Johnny Harris: one continuous camera over a paper map, red marker lines, taped paper tags, measuring lines |
| [`whiteboard-explainer`](skills/whiteboard-explainer/SKILL.md) | The hand-drawn whiteboard explainer made popular by RSA Animate: marker strokes that draw in sync with the voice, one accent color, a board that pulls back at the end |
| [`kinetic-type`](skills/kinetic-type/SKILL.md) | Kinetic typography: the narration becomes the picture, word by word, with slams, stacks, slides and swaps on word-level timing |
| [`math-explainer`](skills/math-explainer/SKILL.md) | The visual math explainer made popular by channels like 3Blue1Brown: color-coded symbols, equations that build and transform, graphs and shapes that show why (Manim or Remotion + KaTeX) |
| [`stick-figure-explainer`](skills/stick-figure-explainer/SKILL.md) | Stick-figure stories for Shorts and Reels: posed figures with expressions, speech bubbles, reaction cuts, phrase captions |

A style skill on its own gives Claude the look, the motion rules and five core pipeline rules. Add `explainer-studio` for the whole pipeline: the voice, a timeline built from it, the sound, and QA reported as numbers. Use `voiceover` on its own to narrate any video, made with these skills or not.

These skills are original write-ups of each *format*. They are not affiliated with, and do not reuse anything from, those channels. See [docs/SOURCES.md](docs/SOURCES.md) for what was studied and credited.

## Install a skill

### Claude Code, as a plugin

Every skill is its own plugin in this repo's marketplace. In Claude Code, run:

```
/plugin marketplace add siddharthprakash1/yashwanthsaiAnimations
/plugin install explainer-studio@explainer-skills
```

Install any other skill the same way, such as `voiceover`, `map-explainer` or `kinetic-type`. In a terminal, the same commands are `claude plugin marketplace add …` and `claude plugin install …`. To get updates, run `/plugin marketplace update explainer-skills`.

### Claude Code, by copying a folder

Copy a skill's folder into `~/.claude/skills/` to use it in all your projects, or into `.claude/skills/` inside one project:

```bash
git clone https://github.com/siddharthprakash1/yashwanthsaiAnimations
cp -r yashwanthsaiAnimations/skills/story-short-3d ~/.claude/skills/
```

### Claude apps (claude.ai and desktop)

Download a skill's zip, such as `flat-cosmos-explainer.zip`, from the [latest release](https://github.com/siddharthprakash1/yashwanthsaiAnimations/releases/latest). Then upload it in Claude's settings, where you add skills. In the apps, the skills plan the film and write the code. Rendering happens on a computer with Node and ffmpeg.

### Other agents

Each skill is a plain `SKILL.md` with a short YAML header, so agents that read skill folders can load it as is. For any other agent, paste the SKILL.md into its instructions.

## What the tools need

The tools in `explainer-studio` and `voiceover` run on your own machine:

- **Node 18+ and ffmpeg** for the timeline, stills, QA and grain.
- **Python 3.10+ with `numpy` and `soundfile`** for the score, SFX and master.
- **For the voice**, which is all `voiceover` needs: Python with `kokoro-onnx`, `soundfile` and `numpy`, plus the Kokoro-82M model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Put them in `~/tts-models/kokoro/` or point `$KOKORO_DIR` at them.

Some style skills also name libraries to add to your film's project: `d3-geo` and `world-atlas` for `map-explainer`, `roughjs` for `whiteboard-explainer`, and KaTeX or Manim Community (with LaTeX) for `math-explainer`.

## Make the sample film

```bash
npm i
npm run dev                      # Remotion Studio: preview and scrub the film
```

The voice (`public/audio/vo.wav`), the timeline and the mastered mix are already in the repo. You only need the steps below after changing the script or the sound:

```bash
# 1. the narrator and the proton's voice, phrase timings and mouth curves (Kokoro-82M, local)
python skills/explainer-studio/scripts/voiceover.py docs/early-universe/script.json
# 2. the master clock: scenes from the voice, cues and SFX hits from the film's beats
node skills/explainer-studio/scripts/build-timeline.mjs --beats docs/early-universe/beats.mjs
# 3. the film's score + SFX from the same clock, mixed and mastered to -14 LUFS
python skills/explainer-studio/scripts/synth_audio.py --score docs/early-universe/score.py
# 4. look before you fix: stills across every scene, as contact sheets in out/stills
node skills/explainer-studio/scripts/stills.mjs --comp EarlyUniverse
```

Render and finish:

```bash
npx remotion render EarlyUniverse out/early-universe-render.mp4 --gl=angle --crf=18 --jpeg-quality=95
ffmpeg -i out/early-universe-render.mp4 -i public/audio/mix.wav -map 0:v -map 1:a \
  -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 19 -profile:v high -colorspace bt709 -color_primaries bt709 \
  -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart -shortest out/early-universe.mp4

# check it: format, freezes, motion per scene and per cut, loudness after AAC
node skills/explainer-studio/scripts/qa.mjs out/early-universe.mp4
```

The second step puts the mastered mix straight onto the picture. That way Remotion's audio pass can't shift the loudness, and the color is tagged as standard BT.709 yuv420p. On an i7-11800H the full render takes about 2 minutes. The QA numbers for the released film, and what an independent review found and fixed, are in [NOTES.md](docs/early-universe/NOTES.md).

## Layout

```
skills/                  the ten skills, one folder each (explainer-studio and voiceover also hold scripts/ and templates/)
.claude-plugin/          marketplace.json: each skill as its own Claude Code plugin
tools/check-skills.mjs   checks that every skill installs on its own (npm run lint runs it)
docs/early-universe/     BRIEF.md, script.json, beats.mjs, score.py, NOTES.md (QA log), frames/
docs/style-samples/      the style samples: BRIEF.md, script.json, cues.mjs, beats and score per look, NOTES.md (QA log)
docs/SOURCES.md          posts studied, what was not used, credits
src/EarlyUniverse.tsx    the composition: sky -> matter layers -> scenes -> hero -> time stamp -> captions -> grain
src/scenes/              one file per beat (Hook, Rewind, Inflation, Soup, Reactor, Plasma, CMB3D, FirstStars, Finale)
src/layers/              continuous layers that span scenes (QuarkField, Plasma, Hero)
src/components/          Background (color = temperature), Captions, TimeStamp, Labels, Art (mascot), Speech (bubbles), Cosmos, Grain
src/lib/                 easing helpers, text widths, and the screen zones that particles fade out of
src/samples/             the style samples: one story in eight looks (src/data/samples/ holds their clocks)
src/data/                vo.json and timeline.json: the master clock
```

To add a skill, give it a folder in `skills/` with a SKILL.md and a LICENSE, and an entry in `.claude-plugin/marketplace.json`. Then run `npm run lint` and `claude plugin validate .`.

## License

The skills, tools and film code are under the MIT license: see [LICENSE](LICENSE). Remotion has its own license, which is free for individuals and small teams: see [remotion.dev/license](https://www.remotion.dev/license). Kokoro-82M is Apache-2.0.
