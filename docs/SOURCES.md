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

## Tools

- [Remotion](https://www.remotion.dev): video in React. Check the [Remotion license](https://www.remotion.dev/license) before any commercial use.
- [three.js](https://threejs.org) through `@remotion/three` and `@react-three/fiber`.
- Inter and Playfair Display, through `@remotion/google-fonts` (SIL Open Font License).
- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), run locally through `kokoro-onnx`, for the narration.
- numpy and soundfile for the synthesized score and SFX, and ffmpeg for measurement.

Science sources for every on-screen number are listed in [early-universe/BRIEF.md](early-universe/BRIEF.md#fact-sheet).
