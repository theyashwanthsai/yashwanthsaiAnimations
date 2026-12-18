---
name: whiteboard-explainer
description: Hand-drawn whiteboard explainer, in the format that RSA Animate and sketchnote channels made popular, built in code (Remotion + SVG, $0, no image or video models). Black marker lines that draw themselves in sync with the voice, a marker that leads each stroke, one accent color, handwritten labels, and a camera that glides across one big board and pulls back at the end to show the whole argument. Use for ideas, business, psychology, history and how-it-works topics. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Whiteboard explainer

What the format does well: the viewer watches an idea **being drawn**, and waits for the next line. Simple icons do the explaining, and at the end the whole board becomes a map of the argument.

This skill covers the look, the drawing and the board camera. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## Format, in numbers

- 16:9 at 1920×1080 or 9:16 at 1080×1920. 30 fps. 45 s to 5 min.
- **One board, one camera.** Each scene is drawn on a new patch of one big board, about three screens wide and two tall. The camera glides to the next patch in 0.6–0.9 s (ease in and out). The last shot pulls back to show the whole board.
- **Draw in sync.** A drawing starts on the word that names it and finishes before the next phrase. It takes 0.6–2 s, never longer than its phrase.
- About 150–165 words a minute: a calm narrator with room for the drawing.

## The look, in numbers

| Element | Value |
|---|---|
| Board | `#FBFBF8`, with a faint warm vignette and optional dry-erase smudges at 3 % |
| Ink | marker black `#1C1C1C`, 6–9 px at 1080 width, round caps and joins |
| Accent | one color per film, for the one thing that matters in each scene: red `#E0403A`, blue `#2F6BD8` or green `#2E9E5B` |
| Fill | hatching, or a flat 15 % wash of the accent. Never a gradient. |
| Handwriting | Kalam 700 or Patrick Hand for labels (48–80 px); Caveat Brush for emphasis |

Lines are a little rough: a 1–2 px wobble and a slight overshoot at corners, from `roughjs` with a fixed seed, so they read as hand-drawn. They don't boil: once whiteboard ink is down, it stays still.

## The six signature devices

1. **Self-drawing strokes.** Each path grows from 0 to its full length. The strokes of one drawing go in a natural order (outline, then details, then hatching), 2–4 frames apart.
2. **The marker leads.** A marker, or a simple hand holding one, sits at the tip of the stroke being drawn, tilted 20–30°, and lifts away between drawings. Draw it as flat shapes, never a photo of a hand.
3. **Write-on text.** Handwritten words appear letter by letter at 12–18 letters a second, as if written. A key word gets the accent color, or an underline that draws after it.
4. **Arrows.** Curved arrows with a hand-drawn head connect cause to effect. They draw in on "so", "because" and "which means".
5. **Erase and redraw.** When an idea is replaced, a quick wipe (8–10 frames) or a scribble crosses out the old drawing before the new one starts.
6. **Final pull-back.** The camera zooms out until the whole board shows, as one diagram of the story, and holds it for 1.5–2 s.

## Writing for the format

- One idea per patch, one icon per idea. If an idea can't be drawn as a simple object, find a metaphor that can, such as a ladder, a bucket or a seesaw.
- Draw nouns, connect verbs: things are icons, relationships are arrows.
- Keep icons to 5–15 strokes, so viewers recognize them before they're finished.
- Plan the board before animating, so the final pull-back reads as a map of the argument (left to right, or a spiral).

## Remotion recipes

- **A stroke:** `evolvePath(progress, d)` from `@remotion/paths` returns the `strokeDasharray` and `strokeDashoffset` to draw it. `getPointAtLength(d, length * progress)` gives the marker's position, and `getTangentAtLength` its tilt.
- **Rough lines:** `rough.generator().path(d, {roughness: 0.9, bowing: 0.8, seed: 11})` from `roughjs`, then `toPaths`. Give each drawing its own fixed seed.
- **Icons:** author them as stroke-only SVG paths. Keep a small library: person, house, gear, coin, clock, light bulb, heart, globe, arrow, check mark, cross.
- **Write-on text:** wrap each letter in a span and reveal it with opacity and a 2 px upward settle. For a smoother feel, reveal the line with an animated `clipPath: inset(...)`.
- **The board camera:** one big div, three screens wide and two tall (5760×2160 for a 1920×1080 film), translated and scaled from the frame. Ease the moves with `Easing.bezier(0.45, 0, 0.55, 1)`.
- **Sound:** a soft marker squeak under each drawing, a paper whoosh on camera moves, light music.

## Checklist

- [ ] Every drawing starts on its word and finishes before the next phrase.
- [ ] The marker sits at the tip of the line being drawn.
- [ ] One accent color, used only for what matters.
- [ ] Icons read before they're finished.
- [ ] The final pull-back shows the whole argument on one board.
- [ ] No gradients, glows or 3D, and the ink never boils.
