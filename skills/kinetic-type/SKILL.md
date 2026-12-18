---
name: kinetic-type
description: Kinetic typography video, built in code (Remotion, $0, no image or video models). The narration becomes the picture, one phrase at a time, and each word slams, stacks, slides or swaps in at the moment it's said. Big heavy type, one accent color, word-level timing from the voice and a new layout every phrase. Use for hooks, quotes, opinion and motivational pieces, product launches, and fast list or history videos. Works alone; pairs with explainer-studio for the voice, timeline, sound and QA pipeline.
license: MIT
---

# Kinetic type

What the format does well: there's no footage and no art, yet nothing on screen sits still. Each word lands **exactly when it's said**, so reading and listening become one act, and the rhythm of the voice becomes the rhythm of the edit.

This skill covers the type, the moves and the word timing. The rest of the film (brief, voice, timeline, sound, QA and export) is in the `explainer-studio` skill. If you don't have it, keep its five core rules:

1. The first spoken line is the hook: a bold, true claim. The last line pays it off.
2. Time scenes, labels and sounds from the voiceover's phrase timings, never by hand.
3. Each sound lands 1 frame after its picture event.
4. Every pose is a pure function of the frame: seeded random, no `Math.random()`, no CSS transitions.
5. On vertical 1080×1920, captions stay in the band at y ≈ 1440–1580, and scene graphics stay out of it.

Here the type is the caption, so it doesn't need rule 5's band: it can use the whole safe area (see **Layout** below). Rule 2 goes one level down: time each word, not only each phrase.

## Format, in numbers

- 9:16 at 1080×1920 for Shorts, Reels and TikTok, or 16:9. 30 fps. 15–60 s.
- **The type is the picture.** One phrase on screen at a time, 1–5 words, and each phrase gets a new layout.
- **Word-level timing.** Each word appears at its own start time, within one frame. Phrase timing alone isn't enough for this format.
- Something changes every 0.3–0.8 s: a word lands, a phrase swaps, the background flips or the frame punches in.

## The look, in numbers

**Type.** One heavy family, and one contrast face used rarely.
- Headline: Anton, Archivo Black or Inter 900. Choose uppercase or sentence case once per film.
- Contrast: Playfair Display 900 italic, for at most one word a phrase.
- **Size by importance.** The key word is 1.6–2.5× the others. The biggest word fills 70–90 % of the frame width.
- Stacked blocks have tight leading (0.9–1.0) and tight tracking (−0.02 em).

**Color.** Two or three colors per film: background, ink and one accent. Some schemes:

| Scheme | Background | Ink | Accent |
|---|---|---|---|
| Ink | `#0E0E10` | `#F4F1EA` | `#FFD23F` |
| Paper | `#F4F1EA` | `#111111` | `#FF3B30` |
| Signal | `#1B3BFF` | `#FFFFFF` | `#FFE14D` |

The accent marks the one word that matters in a phrase. Background and ink swap places on the section turns.

**Layout.** Words sit on an invisible grid: left-aligned stacks, a single centered word, or a word so big that the frame crops it. Keep everything at least 90 px from the sides. On vertical, keep it out of the top 200 px and the bottom 320 px.

## The moves

| Move | What happens | Numbers |
|---|---|---|
| Slam | The word lands big and settles | scale 1.35 → 1 in 3 frames, then a 2-frame shake of ±6 px |
| Pop | A small word appears | scale 0.6 → 1.06 → 1 over 6 frames |
| Slide | The word enters from its reading direction | 40–80 px over 5 frames, `Easing.bezier(0.16, 1, 0.3, 1)` |
| Stack | Words build a block, each one pushing the last up | 8 frames per push, a spring with no overshoot |
| Swap | One word is replaced in place while the rest stays | the old word drops out in 4 frames, the new one drops in over 5 |
| Count | A number ticks up to its value | 10–24 frames, tabular figures |
| Punch | The whole frame zooms on a beat | 1.0 → 1.08 in 3 frames, back over 10 |
| Flip | Background and ink swap on a section turn | a hard switch on the word, 1 frame |

Use at most three moves in a phrase, and never the same entrance three phrases in a row.

## Writing for the format

- Write short phrases, 2–5 words, meant to be seen.
- Put the key word at the end of its phrase, so it can land hardest.
- What's on screen matches what's said, word for word. To lose a filler word, cut it from the script, not just from the screen.
- Mark each key word and its move in the script, so the visual rhythm is planned with the words.

## Remotion recipes

- **Word times:** take them from your TTS if it returns them. Otherwise transcribe the final voice with `faster-whisper` (`word_timestamps=True`) and match the words back to the script. Store `{word, start, end}` for each word.
- **Fitting text:** `fitText({text, withinWidth, fontFamily, fontWeight})` and `measureText()` from `@remotion/layout-utils`, called after the font has loaded (`loadFont()` from `@remotion/google-fonts`, then `waitUntilDone()`).
- **One element per word,** absolutely positioned, with a transform computed from `local = frame - Math.round(word.start * fps)`.
- **Layouts as data:** a phrase is `{words: [{text, size, x, y, move, accent}]}`. The look is then edited as data, and every frame is a pure function of it.
- **Sound:** a short thump on slams and a whoosh on slides, but nothing on every word. Use music with a clear beat, 12–15 LU under the voice.

## Checklist

- [ ] Every word lands within one frame of when it's said.
- [ ] At most one accent word in a phrase.
- [ ] No phrase holds still for more than 0.8 s.
- [ ] The biggest word fills most of the width, and nothing touches an edge unless it's meant to be cropped.
- [ ] The text on screen matches the voice word for word.
- [ ] No glows, gradients or drop shadows on the type: weight, size and color do the work.
