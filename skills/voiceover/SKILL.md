---
name: voiceover
description: Free, local voiceover with caption timings for any video, using Kokoro-82M (Apache-2.0). It runs on a laptop CPU with no API key and no cloud. Turns a short JSON script into one WAV plus per-line and per-phrase timings (JSON and SRT). Supports a different voice per line, character voices by pitch, comic pauses, and mouth curves for talking characters. Use when a video, reel, explainer, slideshow or animation needs narration, captions synced to the voice, or a character that talks.
license: MIT
---

# Voiceover

One script in; one voice track and its timings out. Use the timings as the clock for everything else in the video: captions, cuts, labels, sound effects and a character's mouth.

## Set up once

```bash
pip install kokoro-onnx soundfile numpy
```

Download `kokoro-v1.0.onnx` (325 MB) and `voices-v1.0.bin` (28 MB) from the [kokoro-onnx model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). Put them in `~/tts-models/kokoro/`, or point `KOKORO_DIR` at the folder that has them. The tool runs on the CPU, and on CUDA when `onnxruntime-gpu` is installed.

## Write the script

Start from `templates/script.json`. Each line has a scene id and its caption phrases (`chunks`):

```json
{
  "voice": "bm_george", "lang": "en-gb", "speed": 1.1,
  "speakers": {"acorn": {"voice": "af_heart", "lang": "en-us", "speed": 1.1, "pitch": 4}},
  "lines": [
    {"scene": "hook", "chunks": ["Every oak tree", "started as one acorn."]},
    {"scene": "wait", "speaker": "acorn", "chunks": ["Now?"]}
  ]
}
```

| Field | Set it on | What it does |
|---|---|---|
| `voice`, `speed`, `lang` | the script, a speaker or a line | Which voice reads, how fast, and the phonemizer language. The defaults are `af_heart`, 1.0 and `en-us`. |
| `pitch` | the script, a speaker or a line | Semitones up or down. Moves pitch and formants together, and keeps the tempo. |
| `gain` | a speaker or a line | Decibels, for a character that should sit louder or softer. |
| `speakers` | the script | Named characters, each with its own settings. |
| `speaker` | a line | Who says the line. Its line in the output gets a `mouth` curve. |
| `pause` | a line | Seconds of silence before this line. Overrides the gap. |
| `preRoll`, `lineGap`, `sceneGap`, `tail` | the script | Silence before the first line (0.35 s), between lines (0.22), at a scene change (0.55) and after the last line (1.5). |
| `chunks` | a line | The caption phrases, in order. |
| `say` | a line | The spoken form of each chunk, for numbers, symbols and names. |

A line's own setting wins over its speaker's, which wins over the script's.

- **One line, one sentence or clause.** Each line is generated as one piece, so its intonation is natural.
- **Split chunks where a speaker would breathe**: at commas, and between clauses, 2–5 words each. Kokoro gives no word timings. The tool estimates each boundary from phoneme counts and moves it to the quietest moment nearby, so splits at real pauses land best.
- **Write numbers and symbols as words in `say`**: "thirteen point eight billion" for "13.8 billion", "ten to the minus thirty-two" for "10⁻³²". The caption keeps the short form.

## Run it

From your project's root:

```bash
python <skill-dir>/scripts/voiceover.py script.json --audio public/audio/vo.wav --json src/data/vo.json --srt out/captions.srt --fps 30
```

`<skill-dir>` is this skill's folder, such as `~/.claude/skills/voiceover` (in Claude Code, `${CLAUDE_SKILL_DIR}`). Paths are relative to where you run it. `--srt` is optional, and `--fps` should match the video's frame rate. The log shows each line's start, end, level and text. Levels within about 1.5 dB of each other mean the voices match.

The output is the same every time for the same script, so edit the script and run it again as often as you like.

## Choose the voices

The pace was measured on the same two sentences at speed 1.0. For an explainer, aim for 155–170 spoken words a minute.

| Voice | `lang` | Accent and voice | Words a minute at 1.0 | Speed for about 165 wpm |
|---|---|---|---|---|
| `af_heart` | `en-us` | American, female | 168 | 1.0 |
| `af_bella` | `en-us` | American, female | 166 | 1.0 |
| `am_michael` | `en-us` | American, male | 150 | 1.1 |
| `am_fenrir` | `en-us` | American, male | 167 | 1.0 |
| `bm_george` | `en-gb` | British, male | 154 | 1.07–1.12 |
| `bm_fable` | `en-gb` | British, male | 182 | 0.9 |
| `bf_emma` | `en-gb` | British, female | 183 | 0.9 |

- `af_heart` and `af_bella` are the strongest voices in Kokoro's voice list. Start there unless the film needs a male or British voice.
- British voices (`bf_*`, `bm_*`) need `"lang": "en-gb"`. With `en-us` they read American vowels.
- The voice file also has more American and British voices and voices for other languages. This skill was tested in English.

## Character voices

- **Give a character a base voice unlike the narrator's,** such as a female base under a male narrator, and then a `pitch`. The two voices stay distinct even before the pitch shift.
- **`pitch` +3 to +5 sounds smaller and younger; −2 to −4 sounds bigger and gruffer.** The tool generates the line slower by the pitch ratio and resamples it, so pitch and formants move together while the tempo stays natural. Measured: `af_heart` at +3 came out 1.17–1.21 times its own pitch (the target is 1.19), at the same tempo. Past ±6 it turns into a chipmunk or a monster.
- **Keep character lines short.** One to four words, such as "Nope!" or "Finally!", reads as a reaction and leaves the narrator in charge.
- **Give each character line its own entry.** It then gets its own timing, which you can cue from, and its own `mouth` curve.
- **Use `pause` for comic timing:** a beat of silence before the punchline.

## Use the timings

`vo.json` holds every line and phrase in seconds from the start of `vo.wav`:

```json
{"duration": 78.598, "lines": [
  {"scene": "reactor", "text": "Our proton dodged every collision.", "start": 34.749, "end": 37.117,
   "chunks": [{"text": "Our proton dodged", "start": 34.749, "end": 36.099},
              {"text": "every collision.", "start": 36.099, "end": 37.117}]},
  {"scene": "reactor", "speaker": "proton", "voice": "af_heart", "text": "Nope! Nope! Nope!", "start": 37.337, "end": 38.754,
   "chunks": [{"text": "Nope!", "start": 37.337, "end": 37.817}, "…"],
   "mouth": [0, 0.27, 0.59, 0.74, 0.96, 1, 1, 1, "…"]}
]}
```

- **Captions:** show the chunk whose start and end hold the current time. Hold a line's last chunk about 0.3 s after it ends.
- **Cuts, labels and sound effects:** pin them to chunk starts. Put a sound 1 frame after the picture event it belongs to.
- **Talking characters:** `mouth` has one value per video frame from the line's start, from 0 (shut) to 1 (wide open). It follows the voice's loudness and is shut between words.
- **Speech bubbles:** a character's line reads best in a speech bubble next to it, not in the caption band. Pop the bubble in 0.12 s before the line, reveal each chunk at its start time, and hold the bubble 0.35 s after the line. Size the box for the whole line up front, so the text never reflows.

In Remotion, with `t = frame / fps`:

```tsx
import vo from './data/vo.json';

type Line = {scene: string; speaker?: string; text: string; start: number; end: number;
  chunks: {text: string; start: number; end: number}[]; mouth?: number[]};
const LINES = vo.lines as Line[];

// the narrator's phrase on screen now, or null
export const captionAt = (t: number) => {
  for (const l of LINES) if (!l.speaker) for (const c of l.chunks) if (t >= c.start && t < c.end) return c.text;
  return null;
};

// how open a character's mouth is now, 0..1
export const mouthAt = (speaker: string, t: number, fps: number) => {
  const l = LINES.find((x) => x.speaker === speaker && t >= x.start && t < x.end);
  if (!l?.mouth) return 0;
  return l.mouth[Math.min(l.mouth.length - 1, Math.floor((t - l.start) * fps))];
};
```

Draw the mouth as a dark ellipse, about `0.04 + 0.2 × open` of the face's radius tall, and add a tongue once it is more than 0.3 open. Load the voice with `<Audio src={staticFile('audio/vo.wav')} />`.

## Other editors

- `--srt` writes SubRip captions that CapCut, Premiere Pro, DaVinci Resolve and YouTube can import.
- `vo.wav` peaks at −1 dBFS, but its loudness isn't normalized. To put the voice alone on a finished video at the −14 LUFS that social platforms expect:

```bash
ffmpeg -i video.mp4 -i public/audio/vo.wav -map 0:v -map 1:a -c:v copy \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11" -c:a aac -b:a 192k video-vo.mp4
```

If music goes under the voice, mix the music first and then master the whole mix to −14 LUFS.

## Limits

- Phrase times are estimates. If a cut must land on one exact word, give that word its own chunk and check it by ear.
- After the pitch adjustment, `speed` is held between 0.5 and 2.0.
- Kokoro reads what you write. Check names, acronyms and numbers, and fix them in `say`.
