---
name: stick-figure-explainer
description: Stick-figure explainer story, the hand-drawn format that's everywhere on Shorts, Reels and TikTok, built in code (Remotion + SVG, $0, no image or video models). Simple stick figures with real poses and expressions, speech bubbles, a few props in the same line weight, quick cuts on the joke beats, and phrase captions. Use for "what if", life-advice, history and science stories told through characters, and for comic explainers. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Stick-figure explainer

What the format does well: the character could be anyone, so the viewer sees themselves in it. With almost no art, the **poses and the timing** carry the story and the jokes.

This skill covers the look, the posing and the comic timing. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

## Format, in numbers

- 9:16 at 1080×1920, 30 fps, 30–90 s. Use 16:9 for long-form.
- A new shot or pose every 1.5–3 s.
- Hold still for 0.4–0.8 s before a punchline, then cut to the reaction.
- One narrator. Characters may also speak, in short bubbles of 1–6 words, each in a voice of its own (another voice, or the narrator's pitched up or down).
- Captions sit in the band, phrase by phrase. Bubbles and labels never enter the band.

## The look, in numbers

| Element | Value |
|---|---|
| Background | off-white `#F7F5F0`, or a flat color per location (two at most per film) |
| Line | `#151515`, 8 px at 1080 width, round caps and joins |
| Accent | one color per film, for the thing that matters: `#E5483B` |
| Figure | head 72 px across; torso 130 px; upper and lower arm 62 px each; thigh and shin 70 px each |
| Text | Patrick Hand or Kalam 700 for bubbles and labels |

- **Faces:** two dots and a mouth line. Emotion comes from the mouth (smile, flat, O, wavy), two eyebrow dashes and the tilt of the head.
- **Props** use the same line weight, with at most one flat fill (the accent, or a light gray).
- **Tell characters apart** by one detail each: a hat, spiky hair, a tie, glasses, or one colored prop.

## Posing and motion

- **A figure is a skeleton of joint angles:** spine, neck, both shoulders and elbows, both hips and knees. A pose is a set of those angles.
- **Pose changes:** interpolate the angles over 6–10 frames with `Easing.bezier(0.45, 0, 0.55, 1)`, after a 1-frame anticipation the other way.
- **Strong silhouettes.** Arms away from the body and a clear line of action. Every pose should read as a solid black shape.
- **Idle life.** A 2–3 px breathing bob at 0.3 Hz, and a blink every 2–4 s, so a held pose still lives.
- **Walk cycle.** Legs swing ±28° and arms ∓22° at 1.6 steps a second, with a 4 px hip bob at twice that rate.
- **Fast actions.** Three short motion lines trail the moving limb for 3–4 frames, and the limb stretches (a smear) on the fastest frame.

## The five signature devices

1. **Reaction cut.** On the punchline, hard cut to a closer shot of the figure reacting, with a zoom punch (1.0 → 1.15 in 3 frames).
2. **Speech bubble.** A rounded, hand-drawn bubble with a tail toward the mouth. It pops in at the line's start (0.8 → 1.05 → 1 over 6 frames).
3. **Label arrow.** A hand-drawn arrow and a word point at a figure or a prop, such as "you" or "$3 billion".
4. **Scale gag.** Something absurdly big or small stands next to a figure, and the camera pans to show its size.
5. **Thought cloud.** A cloud bubble shows what the figure imagines, drawn in the same style inside it.

## Writing for the format

- Introduce a character, a goal and a problem within the first 5 s.
- Jokes come from contrast between what the figure expects and what happens. Put the twist in the last word of a line.
- Write the pose for each beat into the script, next to its line.

## Remotion recipes

- **Figure component:** `<Stick pose={pose} x={x} y={y} scale={s} flip={false} />`, where `pose` is `{spine, neck, shL, elL, shR, elR, hipL, knL, hipR, knR}` in degrees. Build the joints from the hip up (forward kinematics) and draw lines with `strokeLinecap="round"`.
- **Pose library as data:** stand, wave, point, shrug, run, sit, fall, think, facepalm and cheer. Interpolate each angle along the shortest arc.
- **Bubbles:** an SVG path for the outline and a div for the text, sized with `measureText()` from `@remotion/layout-utils`.
- **Hand-drawn feel:** run props and bubbles through `roughjs` with a fixed seed. Keep the figures themselves clean.
- **Sound:** a pop for each bubble, a swish on fast moves, a thud on falls, and a record scratch or a beat of silence before the twist. Light, bouncy music under the voice.

## Checklist

- [ ] Every beat has a readable pose, and its silhouette reads in solid black.
- [ ] Nothing holds dead still: held shots breathe and blink.
- [ ] Punchlines land on a cut or a hold, not in the middle of a move.
- [ ] Characters can be told apart at a glance.
- [ ] Bubbles and labels stay out of the caption band.
- [ ] One accent color, for the thing that matters.
