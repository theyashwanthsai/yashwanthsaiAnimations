---
name: map-explainer
description: Map documentary explainer, in the format that channels like RealLifeLore and Johnny Harris made popular, built in code (Remotion + d3-geo + Natural Earth data, $0, no image or video models). One continuous camera over a vintage paper map, red marker lines that draw themselves on the key word, paper tags taped to places, measuring lines with counters and a pull-back reveal. Use for geography, borders, routes, history and "why is this place like this" stories. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Map explainer

What the format does well: it turns a **place into a mystery**. "From this island you can see tomorrow" starts tight on one spot, then the camera pulls out until the viewer sees why. The map is the whole film, so every claim is something you can point at.

This skill covers the look, the camera and the moves. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## Format, in numbers

- 16:9 at 1920×1080 for YouTube, or 9:16 at 1080×1920 for Shorts and Reels. 30 fps. 30–60 s for a short, 6–15 min for a long one.
- **One continuous camera.** No hard cuts. The camera pans, zooms and tilts from place to place, and a word in the narration motivates every move.
- The first frame is already tight on the subject, and the hook names it within 2 s.
- About 165–180 words a minute. A camera move or a new mark every 1.5–3 s.

## The look, in numbers

**The paper map** (every shot wider than a city):

| Layer | Value |
|---|---|
| Sea | `#9DB8BD`, 10 % darker toward the frame edges |
| Land | `#F0E6D0` |
| Countries | muted pastels: peach `#E9C9B1`, straw `#E4D7A5`, sage `#C9D9B5`, lavender `#D7C8DE`. Neighbors never share one. |
| Coast | `#5B4636` at 1.2 px, with two soft water lines outside it (16 px at 15 %, 8 px at 25 %) |
| Borders | `#7A6553`, 1 px, dashed 6/4 |
| Graticule | every 10°, ink at 20 % |

**Ink on top of the map**
- **Marker:** red `#D22F27`, 8–10 px, round caps. It *boils*: its hand-drawn jitter is re-seeded every 3 frames (about 10 fps), like ink drawn frame by frame.
- **Handwriting for asides:** Caveat Brush or Kalam 700, 48–72 px, in marker red or ink.
- **Place labels:** EB Garamond 600 in small caps, letter-spaced 0.12 em, 18–30 px at 1080 width, ink `#3D3128`.

**Texture.** A paper texture multiplied over everything (8–12 %), 5–7 % film grain and a warm vignette. Nothing glossy, no glass panels, no neon.

**Optional close-ups.** Public-domain imagery such as NASA's Blue Marble or Natural Earth's shaded relief, cut to the land and graded warm. If an image's license asks for credit, credit it small in a corner.

## The six signature devices

1. **Marker circle.** On the key word, a rough red ring draws itself around the subject in 10–14 frames, and a handwritten word appears next to it.
2. **Paper tag.** Each place gets a physical label the moment it's named:
   - a cream card `#F6EEDC` with a colored bar on its left edge;
   - a strip of tape across the top (`#EDE3C8` at 70 %, rotated 3–8°);
   - a title in Oswald 600, and a subtitle that types itself in Courier Prime on the next word.
   - It slaps on with a spring (scale 1.15 → 1 over 6 frames) and settles at a 1–3° tilt.
3. **Measuring line.** A dashed red line draws between two places while a black tag counts up the distance or the travel time.
4. **Pull-out.** From a close-up, the camera pulls back to continent or ocean scale in 1.2–1.6 s. The big line, route or border draws in, then the camera dives back in.
5. **Props on the map.** Paper props pop in on their word and sit on the map: a calendar page, a clock, a pin flag, a price tag, a red rubber stamp with a year. One of them flips or tears to make the point.
6. **Split and tint.** When the story has two sides, tint each side of a line (red and blue at 25 %). A dotted path with a moving dot crosses the line on the word.

## Writing for the format

- Pick a story you can point at: a place, a line, a route or an island, plus one surprising, true fact. Check every fact against a source before writing, and keep a fact sheet.
- **Hook pattern:** "From [this place], you can [surprising thing]."
- **Order:** where it is → the key number → the wider context (the pull-out) → the consequence → the twist → pull all the way back for the payoff.
- Name places in the order the camera can reach them, so it never jumps back and forth.
- Run place names through your TTS's phonemizer, and respell them until they're said right.

## Remotion recipes

- **Data:** `world-atlas` (Natural Earth, public domain) as TopoJSON:
  - `countries-110m.json` for the world;
  - `countries-50m.json` for regions;
  - `countries-10m.json` for close-ups.

  Convert with `topojson-client`: `feature()` for shapes, and `mesh(topology, object, (a, b) => a !== b)` for borders. Draw them with `d3-geo`'s `geoPath` as SVG paths.
- **Camera:** a `geoMercator()` projection whose `.center([lon, lat])`, `.scale(k)` and `.translate([w / 2, h / 2])` are set from the frame.
  - Ease the center with `Easing.bezier(0.45, 0, 0.55, 1)`.
  - Interpolate the zoom in log space, `k = k0 * (k1 / k0) ** t`, so it feels like one steady speed.
  - For globe shots, use `geoOrthographic().rotate([-lon, -lat])`.
- **Routes:** a GeoJSON `LineString` drawn through `geoPath` follows the great circle. Animate it with `evolvePath(progress, d)` from `@remotion/paths`, and place the moving dot with `getPointAtLength`. Distances come from `geoDistance(a, b) * 6371` km.
- **Boil:** draw strokes with `roughjs` (`rough.generator().path(d, {roughness: 1.4, seed})`, then `toPaths`), using `seed = 1 + Math.floor(frame / 3)`. The seed keeps every frame deterministic.
- **Tags and labels:** project the coordinate with the current projection, and place an absolutely positioned div there. Keep it inside the safe area.
- **Paper texture:** a tileable PNG made once from noise (or an SVG `feTurbulence` filter rendered to an image), laid over everything with `mix-blend-mode: multiply`.
- **Performance:** only draw features whose bounds are on screen, and switch the data resolution with the zoom.

## Checklist

- [ ] One continuous camera, and every move has a word that motivates it.
- [ ] The first frame is already on the subject.
- [ ] Every mark (circle, line, tag) lands on its word, not before it.
- [ ] Every number has a source in the fact sheet.
- [ ] The marker boils at about 10 fps; nothing else jitters.
- [ ] No frame where nothing moves: the camera keeps drifting during holds.
- [ ] Map data and imagery are public domain, or credited as their licenses ask.
