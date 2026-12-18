---
name: story-short-3d
description: Vertical 3D story short, in the narrated "strange premise + cutaway" format that channels like Zack D. Films made popular, built in code with three.js through @remotion/three ($0, no AI image or video models). One narrator, one odd premise, stylized 3D shots, cross-section cutaways and phrase-by-phrase captions. Use for "what happens if", "this man did X" and how-it-works shorts. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# 3D story short

What the format does well: **story first**. A strange, specific premise ("He flooded his own basement on purpose") turns into a 45–75 s story with a twist. Stylized 3D makes it feel real enough to care about. Cutaways show the hidden mechanism, such as the water pushing back behind the wall.

This skill covers format, 3D and captions. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## Format, in numbers

- **9:16 at 1080×1920, 30 fps, 45–75 s.** One narrator, with no music or very quiet music. SFX carry the action.
- **The first line is the premise,** said within 1.5 s. Within the first 5 s there's a question the viewer needs answered.
- **A new shot every 2–4 s.** Pattern: establishing wide → push in on the subject → **cutaway** to reveal the mechanism → reaction → twist.
- **The ending pays off the premise** in one line. Optionally, the last shot loops back into the first.

## Captions (they're half the format)

- White Inter 800 at 64–72 px, centered, 1–2 lines, 16–24 characters a line.
- No box. Legibility comes from an 8–10 px dark stroke (`paint-order: stroke fill`) and a 0 4 0 shadow at 35 % black. No glow.
- **Phrase by phrase,** in sync with the voiceover: each chunk of 2–6 words pops in with scale 0.92 → 1.0 over 4 frames, exactly at its phrase start from the voiceover's phrase timings (explainer-studio writes them to `src/data/vo.json`).
- Sit in the caption band at y ≈ 1440–1580 on 1080×1920. Keep scene graphics out of it.
- Optionally color one keyword per chunk `#FFD166`, such as a number or a name. Don't do karaoke on every word.

## 3D look

- **Stylized realism.** Clean, slightly toy-like proportions, soft key light with a warm sun and cool fill, a light-blue sky and green grass. Low detail and clear silhouettes read at phone size.
- **Cutaways.** Slice the world to show the inside: a house wall, the ground, a pipe, the body. Do it in three.js with `material.clippingPlanes` and `renderer.localClippingEnabled = true`, or build partial geometry (for example `SphereGeometry` with `phiLength = 1.5 * Math.PI` for a quarter cut). Give the cut faces a flat contrasting cap color so the slice reads.
- **Camera.** 35 mm for wides, 50 mm for action and 85 mm for faces. Moves are slow orbits (3–8°/s) or push-ins. No whip pans. The subject is at least 170 px wide.
- **Lighting rig.** `hemisphereLight` (sky `#BFD9FF`, ground `#3B2F2A`, 0.9) plus a `directionalLight` key (2.2, warm `#FFE2B8`) plus a rim light from behind (1.2, cool).
- **Materials.** `meshStandardMaterial` with roughness 0.55–0.8 for toy realism, or `meshToonMaterial` with a 3-step gradient map for a flat-cartoon hybrid.

## Rules for three.js in Remotion

- Wrap everything in `<ThreeCanvas width={width} height={height}>` from `@remotion/three`.
- **Drive every animation from `useCurrentFrame()`.** Never use `useFrame()` from react-three-fiber. Never animate shaders by clock.
- A `<Sequence>` inside `ThreeCanvas` must use `layout="none"`.
- Build procedural textures synchronously (`CanvasTexture` from seeded noise) so the first frame is complete. Async loads need `delayRender()` and `continueRender()`.
- Render with the GPU: `npx remotion render --gl=angle`. If WebGL isn't available headless, fall back to `--gl=swangle`, which is slower.

## Story template

```
PREMISE   (0-3 s)  one sentence, specific and odd. "This proton is 13.8 billion years old."
QUESTION  (3-8 s)  why or how? Show the setup.
MECHANISM (8-45 s) 3-6 beats, each with its own shot; one cutaway minimum
TWIST     (45-60 s) the reveal that reframes the premise
PAYOFF    (last 3 s) one line that closes the loop with the first line
```

## Cost note

Paid kits for this format quote about $2.60 a video for AI-generated images. This skill shows the $0 code-only route: three.js geometry and procedural textures, a local voice (Kokoro) and a synthesized score.

## Checklist

- [ ] The premise is said in the first 1.5 s, and the payoff closes it.
- [ ] A new shot every 2–4 s, with at least one cutaway.
- [ ] Captions are phrase-synced, in the band, never covering the subject.
- [ ] Every 3D motion is a function of the frame. Seek checks pass.
- [ ] The hero is at least 170 px wide in every main shot.
