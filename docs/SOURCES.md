# Sources and credits

This repo began from three posts that showcase Claude "skills" for making explainer videos in the style of well-known channels. Here is what was studied, what was not, and what was used.

## The three posts

| Labeled as | Post | What it shows |
|---|---|---|
| Zack D. Films | [x.com/innopro_/status/2131537021906604100](https://x.com/innopro_/status/2131537021906604100) | A "3D explainer" skill in the narrated-short format, about $2.60 a video. The kit is at `dsrx.vercel.app/r/zack-style-explainer-skill` behind a "follow to unlock" gate. |
| Vox | [x.com/finnardley/status/2131719018994139469](https://x.com/finnardley/status/2131719018994139469) | A one-shot space explainer in the flat-vector style: mascots, pill labels, cutaways. This one looks like the Kurzgesagt-style demo, so the two labels appear to be swapped. |
| Kurzgesagt | [x.com/finnardley/status/2131019245681050075](https://x.com/finnardley/status/2131019245681050075) | An editorial explainer: satellite maps with boxed labels, photo cards, highlighted text, big sourced numbers, dashed circles. This one looks like the Vox-style demo. |

## What was not used

- **The gated kits.** Both kits ask you to follow an account before you can download. We did not follow anyone, submit the kit forms, or download the kits. Nothing in this repo is copied from them.
- **Brand assets.** We used no logos, characters, music, footage or names from Kurzgesagt, Vox or Zack D. Films. The skills describe each *format* in general terms and credit the channels that made it popular. The mascot, palette and all art are original.

## What was studied

- **The public demo videos and frames in the three posts.** We studied them for format only: pacing, layout, labeling devices, caption style and color logic.
- **Two public articles by @HeyThani.** These cover directing models to make motion graphics. Their principles are paraphrased in `explainer-studio` and are not quoted.
  - "Motion Playbook: One Prompt, One Film": [x.com/HeyThani/article/2126560725069951446](https://x.com/HeyThani/article/2126560725069951446). Main ideas:
    - Numbers instead of adjectives.
    - Spring damping by object type.
    - Entrance and exit easings.
    - Word-count holds.
    - Timing-first builds.
    - Sound one frame after picture.
    - Motion QA, and a clear definition of "done".
    - Export settings.
  - "Design Engineering: a motion studio around Opus 5.5": [x.com/HeyThani/article/2129155575241941355](https://x.com/HeyThani/article/2129155575241941355). Main ideas:
    - The brief → build → look → fix → export loop.
    - Studio rules.
    - Banning specific styles.
    - Structured prompts.
    - Sourcing every number.

## Five more formats (December 2026)

The `map-explainer`, `whiteboard-explainer`, `kinetic-type`, `math-explainer` and `stick-figure-explainer` skills came from a search of public X posts about making videos with Claude in code. Each post was read for the *format* it shows: what's on screen, how it's timed and why it works. No prompt, kit or skill file from these posts was copied, downloaded or installed, and no account was followed. The skills are original write-ups, and the channels are credited only as the ones that made each format popular.

**Read in full**

| Post | What it shows |
|---|---|
| [x.com/claudeskills101/status/2107170117243310471](https://x.com/claudeskills101/status/2107170117243310471) | Eight explainer styles as Claude Code prompts: kinetic typography, whiteboard drawing, isometric workflow, animated data chart, math and concept explainer (Manim), app walkthrough, paper collage, talking-head auto edit. |
| [x.com/shushant_l/status/2120532062574944342](https://x.com/shushant_l/status/2120532062574944342) | Ten styles, one line each: kinetic type, data chart, node explainer, UI demo, word captions, logo reveal, map route, code typing, counter, stick figure. |
| [x.com/RoundtableSpace/status/2117583820426019134](https://x.com/RoundtableSpace/status/2117583820426019134) | Six reel formats as skills: 3D cartoon explainers, stick-figure reels, a map route, an exploded phone, a self-drawing graph, minimal line art. |
| [x.com/finnardley/status/2116339267123212551](https://x.com/finnardley/status/2116339267123212551) | A map explainer in one prompt: paper map, red marker, taped tags, one continuous camera. |
| [x.com/theoardley/status/2126324252886315357](https://x.com/theoardley/status/2126324252886315357) | Five big YouTube formats as prompts, including a fast history over a globe where the text is the main picture; it also links the author's earlier guide to stickman stories and lecture explainers. |
| [x.com/itsolelehmann/article/2014740993208188959](https://x.com/itsolelehmann/article/2014740993208188959) and [x.com/mistm1st/status/2118406062814498958](https://x.com/mistm1st/status/2118406062814498958) | Tooling, not format: Remotion's agent skills and the Claude Code + Remotion workflow. |

**Seen in search results:** posts on Remotion map shots ([x.com/Asteri_eth/status/2114082048734359654](https://x.com/Asteri_eth/status/2114082048734359654)), a 3Blue1Brown-style video made from a research paper ([x.com/deedydas/status/2103141339651350646](https://x.com/deedydas/status/2103141339651350646)), a hand-drawn whiteboard video ([x.com/HanZhang415188/status/2103030353174630574](https://x.com/HanZhang415188/status/2103030353174630574)) and Manim for code-rendered math ([x.com/claude_code/status/1947866828904272059](https://x.com/claude_code/status/1947866828904272059)).

**Also found, not yet skills:** isometric workflows, animated data charts, app walkthroughs and code typing, paper collage, exploded views, and low-poly build time-lapses.

## Tools

- [Remotion](https://www.remotion.dev): video in React. Check the [Remotion license](https://www.remotion.dev/license) before any commercial use.
- [three.js](https://threejs.org) through `@remotion/three` and `@react-three/fiber`.
- Inter and Playfair Display, through `@remotion/google-fonts` (SIL Open Font License).
- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), run locally through `kokoro-onnx`, for the narration.
- numpy and soundfile for the synthesized score and SFX, and ffmpeg for measurement.
- Named by the newer skills, not installed in this repo: `d3-geo`, `topojson-client` and `world-atlas` (Natural Earth data, public domain) for maps; `roughjs` (MIT) for hand-drawn lines; `@remotion/paths` and `@remotion/layout-utils`; KaTeX (MIT) and Manim Community (MIT) for math; `faster-whisper` (MIT) for word timings.

Science sources for every on-screen number are listed in [early-universe/BRIEF.md](early-universe/BRIEF.md#fact-sheet).
