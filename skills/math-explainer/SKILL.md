---
name: math-explainer
description: Visual math and concept explainer, in the format that channels like 3Blue1Brown made popular, built in code (Manim Community, or Remotion + KaTeX; $0, no image or video models). A dark board, color-coded symbols that keep their color all film, equations that build term by term and transform into each other, and graphs and shapes that move to show why something is true. Use for math, physics, machine learning, statistics and any idea that needs intuition before formulas. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Math explainer

What the format does well: it shows **why** before **what**. A picture moves until the formula feels obvious, and only then does the formula appear, built from pieces the viewer already understands.

This skill covers the look, the moves and the tools. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## Format, in numbers

- 16:9 at 1920×1080 (or 3840×2160) for YouTube, 9:16 for Shorts. 30 or 60 fps. 1–20 min.
- **Calm pacing:** about 140–155 words a minute, and a 0.5–1 s pause after each idea lands.
- **One idea on screen at a time.** Old elements fade or move aside once they stop being the subject.
- **Things transform, they don't cut.** When an expression changes, its matching parts move to their new places.

## The look, in numbers

| Element | Value |
|---|---|
| Background | near-black `#111418` (pure black works too) |
| Chalk: default text and lines | `#ECEFF1` |
| Symbol colors | blue `#5DB8E8`, yellow `#F2D649`, green `#7CC36A`, red `#F0645A`, purple `#A77BD0`, teal `#55C7B2` |
| Grid and axes | chalk at 25–40 %, 2 px |
| Type | LaTeX (Computer Modern) for math; a clean sans for words, such as Inter 500 |

- **One color per concept, for the whole film.** If x is blue in the first minute, it's blue in the last. Write the color map down before animating.
- Thin, even strokes: 2–4 px at 1080p. Filled shapes sit at 30–60 % opacity, so overlaps read.
- No textures, gradients, glows or 3D shading, unless the 3D is the point.

## The six signature devices

1. **Build a formula term by term.** Each term writes on (strokes, then fill, over 0.6–1 s) as the narration names it.
2. **Transform matching parts.** When one expression becomes another, the terms that stay glide to their new places, and only the new parts write in. In Manim, that's `TransformMatchingTex`.
3. **Plot it.** The axes draw, then the curve traces left to right. A dot rides the curve with a live number readout.
4. **Highlight, don't point.** Indicate a term by scaling it to 1.2× with a color flash, or by circling it, then let it settle.
5. **Geometric proof.** Shapes move, slice and rearrange to show an equality of areas or lengths. The algebra appears beside them only afterward.
6. **Pause on a question.** A question appears in words ("Why π?") and holds while the narration lets it sink in.

Don't use 3Blue1Brown's pi characters, logo or intro: they belong to that channel. Give each film its own look within these rules.

## Writing for the format

- Start from a concrete question or a surprising result, not a definition.
- **Order:** concrete example → picture → pattern → formula → why it's true → where else it shows up.
- Say what each symbol means the first time it appears, and show it in its color as you say it.
- One worked example done slowly beats three done fast.

## Manim recipes

Manim Community (Python, MIT license) is the most direct route.

- Install `manim`. `MathTex` also needs a LaTeX distribution, such as MiKTeX or TeX Live.
- **Render:** `manim -qh scene.py MyScene` gives 1080p at 60 fps. For vertical, add `--resolution 1080,1920 --frame_rate 30`. `--transparent` writes a video with alpha, for compositing.
- **Timing:** set each `self.play(..., run_time=...)` and `self.wait(...)` from the voiceover's phrase timings, so a new voice re-times the whole film.
- **Core animations:** `Write`, `Create`, `FadeIn`, `TransformMatchingTex`, `ReplacementTransform`, `Indicate` and `Circumscribe`; `Axes.plot` for graphs; `ValueTracker`, `DecimalNumber` and `always_redraw` for live values.
- **Colored symbols:** `MathTex(..., substrings_to_isolate=[...])`, then `set_color_by_tex`.

## Remotion recipes

Use these when the rest of the film is already in Remotion.

- **Formulas:** `katex.renderToString(tex, {throwOnError: false})` into a div, with `katex/dist/katex.min.css` imported. Wait for `document.fonts.ready` inside `delayRender()` before the first frame.
- **Transforms:** split the formula into terms, render each one separately and lay them out in a row.
  1. Give each term a key.
  2. Measure each layout once, with `getBoundingClientRect()` in `useLayoutEffect`, inside `delayRender()`.
  3. Interpolate each key's position between the two layouts.
- **Plots:** sample the function into an SVG path and draw it with `evolvePath()` from `@remotion/paths`. Compute the riding dot from the same function at the frame's x.

## Checklist

- [ ] The picture comes before the formula.
- [ ] Every symbol keeps one color for the whole film.
- [ ] Changing expressions transform; they don't cut.
- [ ] One idea on screen at a time, and old elements leave when they're done.
- [ ] Each new term appears on the word that names it.
- [ ] There's a pause after each idea, long enough to think.
