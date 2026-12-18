---
name: flat-cosmos-explainer
description: Flat-vector science explainer look, in the format that channels like Kurzgesagt made popular, built 100% in code (Remotion + SVG, $0, no image or video models). Deep indigo space, glowing light sources, cute original mascots, pill labels, cutaway diagrams and color-as-temperature. Use for space, physics, biology, "what if" and scale videos. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Flat-cosmos explainer

What the format does well: it makes huge or invisible ideas, like black holes, cells and the first second of time, feel **friendly, tactile and beautiful**. Viewers stay for the art and the charm, and they understand because every shape means something.

This skill covers the look and the motion. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## The look, in numbers

**Palette (dark mode).** Use the tokens and don't improvise.

| Token | Hex | Use |
|---|---|---|
| `night` | `#0B0A24` | deepest background |
| `indigo` | `#16124A` | main background |
| `violet` | `#2A1F6E` | far shapes, shadow sides |
| `lilac` | `#8E7CF0` | rim light on cool objects |
| `cream` | `#FFF4E0` | white-hot cores, text |
| `yellow` | `#FFD166` | labels, highlights, stars |
| `orange` | `#FF9F45` | heat, fire, energy |
| `coral` | `#FF5D73` | characters, danger, "hot" |
| `magenta` | `#C0398E` | plasma, nebula, fog |
| `teal` | `#4FD1C5` | cool energy, electrons, life |
| `blue` | `#6C8CFF` | cold light, ice |

**Shapes**
- Flat fills plus **one** shading layer. The shadow side is a crescent clipped to the object, 25–35 % darker. The lit edge gets a 2–4 px rim in a lighter tint.
- Use round geometry everywhere: circles, pills and rounded polygons. Sharp shards appear only for violence, like explosions and impacts.
- **Glow only on things that emit light**, such as stars, plasma and photons: a radial gradient from the core color at 100 % to 0 % over 2–3× the radius. Never put a glow on text.
- Grain: a 256–512 px noise tile at 5–8 % opacity with `mix-blend-mode: overlay`, swapped every 2 frames. It takes the sterile vector edge off.
- Depth: 3 parallax layers (far at 0.3×, mid at 0.6×, near at 1.0× camera speed). Far layers are desaturated and closer to the background color.

**Color as meaning.** Pick one variable and let the palette follow it for the whole film: temperature (white → yellow → orange → red → indigo), danger, or time. It turns color into information.

## Characters

- Make an **original mascot** for the film: a proton, a cell, a coffee mug, a tiny astronaut. Give it big round eyes (pupils at 35–40 % of the eye), a small mouth and pink blush dots. That's enough to make it feel alive.
- Run expressions off a `mood` prop: neutral, happy, surprised, worried, wink. Blink every 2.5–4 s, using a seeded offset per character.
- **A mascot can talk.** Give it a few short lines in its own voice, and show each in a speech bubble: cream fill, a thick ink outline, one flat drop shadow, Inter 800 at about 46 px, and a tail pointing at the speaker. Pop the bubble in 0.12 s before the line, reveal each phrase on its voice time, and hold 0.35 s after. Size the box for the whole line up front, so the text never reflows. Open the mouth from the voice's loudness: an ink ellipse 0.04–0.24 of the body's radius tall, with a tongue when it's wide open.
- Characters move on springs with damping ratio **0.5**, so they feel alive and land with two small bounces. Squash and stretch on every hop or catch.
- Never copy another channel's characters, such as Kurzgesagt's birds. The charm should be yours.

## Labels and data

- **Pill label.** Dark fill (`night` at 85 %), a 3 px `yellow` border, Inter 800 uppercase at 34–44 px with +0.06 em tracking, and a 2 px pointer line with a dot at the object. It pops in with `Easing.bezier(0.34, 1.56, 0.64, 1)` over 10 frames.
- **Number callouts.** One number at a time, in a big pill: "≈ 3,000 K", "× 10²⁶". The number also appears in the voiceover.
- **Cutaways.** Slice a planet, star or cell in half to show its layers. This is the strongest diagram in the format.
- **Scale.** Show two things side by side, then pull back until the first is a dot.

## Motion rules

- Everything breathes: idle float ±6 px at 0.2–0.3 Hz, slow rotation of 2–6°/s, particles on orbits or Brownian paths from `@remotion/noise`.
- Each scene has a slow camera push of 1.00 → 1.05 scale. Pull back fast only when you reveal a bigger picture.
- Explosions are radial: a white flash for 2 frames, a ring wave expanding on `Easing.bezier(0.16, 1, 0.3, 1)`, and debris on straight radial paths with drag.
- Transitions are zoom-throughs: dive into one object and come out in the next world. When the background is global and shared, only the foreground needs to cross-fade.

## Remotion recipes

- Draw in SVG inside `AbsoluteFill` with `viewBox="0 0 1080 1920"`, so the coordinates are the pixels.
- Seed every random value with `random('name-' + i)` from `remotion`. Use no `Math.random()`.
- Organic jitter: `noise2D('seed', i * 0.3, frame * 0.02)` from `@remotion/noise`.
- Glow: `<radialGradient>` with stop opacity 1 → 0. It's cheaper than CSS blur filters at 1080×1920.
- Fog or nebula: 5–8 large ellipses with blurred radial gradients, drifting at different speeds.
- Grain: pre-render 8 seeded grayscale noise tiles into `public/grain/` (explainer-studio's `make-grain.mjs` writes them, or use any noise PNG). Tile them across the frame with `<Img>`, swap them with `Math.floor(frame / 2) % 8`, and shift each swap by a seeded offset so no pattern sits still. Use `<Img>` tiles, not a CSS `background-image`, so Remotion waits for them to load.

## Checklist

- [ ] One palette, applied through the tokens. No off-palette color.
- [ ] Glow only on light sources. No text glow.
- [ ] The mascot is at least 170 px wide in its main shots and blinks.
- [ ] Speech bubbles stay clear of labels, the time stamp and the caption band, and the mouth moves only while the voice does.
- [ ] Every label points at something and is readable at phone size (34 px or more).
- [ ] Color carries meaning (temperature, danger or time).
- [ ] Every scene keeps moving for its whole length.
