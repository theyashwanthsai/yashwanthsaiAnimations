---
name: editorial-explainer
description: Editorial explainer look, in the format that channels like Vox made popular, built in code (Remotion, $0 in AI generations). Maps with pinned labels and route arcs, photo cards, word-by-word text with highlight boxes, big sourced numbers, dashed circles and paper grain. Use for news, economics, history, geopolitics and any argument built on numbers. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Editorial explainer

What the format does well: it makes an **argument**. Each scene puts one claim on screen, proves it with a number, a map or a document, and cites where it came from. It feels trustworthy because it shows its sources.

This skill covers the look and the moves. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## The look, in numbers

**Palette.** Choose one scheme per film.

| Scheme | Background | Ink | Highlight | Accent |
|---|---|---|---|---|
| Newsprint | `#F2EEE4` | `#141414` | `#FFE14D` | `#E4322B` |
| Crimson | `#5A1712` with grain | `#FFFFFF` | `#FFFFFF` box with `#141414` text | `#E4322B` box with white text |
| Night map | `#0D0F12` | `#F5F5F5` | `#FFE14D` | `#FF5A36` |

**Type**
- Serif for titles and chapter cards: Playfair Display 700, often italic, 64–96 px.
- Sans for everything else: Inter 600–800. Body lines are 56–64 px at 1080 width.
- Labels are boxed: a black box, white uppercase Inter 800 at 28–34 px and 8×14 px padding. Map labels look like this.

**Texture.** Paper grain at 6–10 %, a slight vignette and a 0.5 px film weave. Nothing glossy and nothing neon.

## The six signature devices

1. **Highlight reveal.** Words appear one at a time in sync with the voiceover, 2–4 frames apart. The key phrase gets a box that wipes in left to right behind it over 8 frames on `Easing.bezier(0.16, 1, 0.3, 1)`. Use `@remotion/rough-notation` `<Highlight>` for a hand-drawn version, or a plain `div` with an animated `scaleX` from origin left.
2. **Big number + source chip.** One number fills the frame (Playfair 700, 160–220 px) and counts up over 20–30 frames. A small boxed chip sits above it with the source, such as "Planck 2018". A secondary claim sits in a box below.
3. **Photo card.** An image in a white 10 px border, tilted −2° to 2°, with a black caption strip along the bottom edge (Inter 600, 22 px). It drifts slowly across 20 px of parallax. In coded films the "photo" can be a rendered illustration or a data image, labelled as one.
4. **Map move.** A slow drift and zoom (1.00 → 1.12 over a scene) toward the subject. A pulsing target ring (2 rings, 1.2 s period) marks the spot. Label boxes are pinned to coordinates. A glowing arc draws between two places with `strokeDashoffset`. See the Remotion maps skill for real geography.
5. **Dashed circle.** A red dashed ellipse draws itself around the thing that matters, using a stroke dash animation over 12–18 frames.
6. **Chapter card.** A serif italic title, like "The oldest light", on a plain background for 1.5–2 s with one supporting line. It marks a new act.

## Writing for the format

- Every scene is **claim → evidence → implication**.
- Every number on screen has a source chip, and the same source is in the film's fact sheet.
- Prefer comparisons to raw numbers: "18 % of global GDP" beats "$10 trillion" alone. Show both.
- Hold text for 0.3 s per word + 0.5 s at least. Viewers are reading.

## Remotion recipes

- Word timing: take it from the voiceover's phrase timings (explainer-studio writes them to `src/data/vo.json`; any TTS or transcript with timestamps works). Don't estimate it by hand.
- Count-ups: `Math.round(interpolate(frame, [0, 24], [0, value], {easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateRight: 'clamp'}))`, formatted with `Intl.NumberFormat`.
- Dashed circle: an SVG `<ellipse>` with `pathLength={1}`, `strokeDasharray` set to segments that add up to 1, and `strokeDashoffset` from 1 to 0.
- Map labels: absolutely positioned boxes at projected coordinates. Keep them inside the safe area.

## Checklist

- [ ] One claim per scene, and the viewer knows which one.
- [ ] Every number has a source chip.
- [ ] Key words are highlighted in sync with the voice, not before it.
- [ ] Text holds long enough to read twice.
- [ ] Textures are subtle. Nothing glossy, neon or HUD-like.
