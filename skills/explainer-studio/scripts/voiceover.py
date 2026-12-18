"""Local voiceover + caption timings with Kokoro-82M (Apache-2.0). No API key, no cloud.

Usage, from your project's root (any Python with kokoro-onnx, onnxruntime, soundfile, numpy):
  python <skill>/scripts/voiceover.py docs/<film>/script.json [--audio public/audio/vo.wav]
                                      [--json src/data/vo.json] [--srt out/captions.srt] [--fps 30]

Reads a script (lines -> caption phrases, optional "say" text for pronunciation), synthesizes one natural
sentence per line, then times every caption phrase inside the line: a phoneme-weighted estimate, snapped to
the quietest 10 ms window nearby.

Script format:
  {"voice": "af_heart", "speed": 1.0, "lang": "en-us",           narrator defaults
   "preRoll": 0.35, "lineGap": 0.22, "sceneGap": 0.55, "tail": 1.5,   silences, seconds
   "speakers": {"proton": {"voice": "af_heart", "pitch": 3, "speed": 1.1}},   optional characters
   "lines": [
     {"scene": "hook", "chunks": ["caption phrase", "..."], "say": ["spoken form per chunk", "..."]},
     {"scene": "hook", "speaker": "proton", "chunks": ["Hello!"]}
   ]}
  Any line can also set voice, speed, lang, pitch (semitones), gain (dB) and pause (seconds of silence
  before it). A line's own value wins over its speaker's, which wins over the script's.
  pitch moves formants too, so +3 to +5 gives a small cartoon character and -2 to -4 a big one; the speech
  is slowed by the same ratio first, so the tempo stays natural.

Writes (paths relative to where you run it)
  public/audio/vo.wav   24 kHz mono, with pre-roll, gaps and tail baked in, peak -1 dBFS
  src/data/vo.json      {duration, lines: [{scene, speaker?, voice?, text, start, end, chunks: [{text, start, end}],
                         mouth?}]}. Lines with a speaker get "mouth": 0..1 per video frame (--fps), for lip flaps.
  --srt FILE            the same phrases as SubRip captions, for any editor or player

Model files: ~/tts-models/kokoro/{kokoro-v1.0.onnx, voices-v1.0.bin} (override with KOKORO_DIR), from the
kokoro-onnx releases on GitHub. Voices: af_heart and af_bella are the strongest; am_michael, am_fenrir,
bm_george and bm_fable for a male narrator. British voices (bf_*, bm_*) want "lang": "en-gb".
"""
import argparse
import json
import os
import pathlib
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Kokoro

MODEL_DIR = pathlib.Path(os.environ.get("KOKORO_DIR", pathlib.Path.home() / "tts-models" / "kokoro"))
SR = 24000
HOP = int(0.010 * SR)  # 10 ms analysis hop


def load_kokoro() -> Kokoro:
    providers = ort.get_available_providers()
    use = ["CUDAExecutionProvider", "CPUExecutionProvider"] if "CUDAExecutionProvider" in providers else ["CPUExecutionProvider"]
    sess = ort.InferenceSession(str(MODEL_DIR / "kokoro-v1.0.onnx"), providers=use)
    print(f"voiceover: {use[0]}", file=sys.stderr)
    return Kokoro.from_session(sess, str(MODEL_DIR / "voices-v1.0.bin"))


def phoneme_weight(k: Kokoro, text: str, lang: str) -> int:
    try:
        ph = k.tokenizer.phonemize(text, lang)
        return max(1, len([c for c in ph if not c.isspace()]))
    except Exception:
        return max(1, len(text.replace(" ", "")))


def rms_envelope(audio: np.ndarray) -> np.ndarray:
    n = len(audio) // HOP
    frames = audio[: n * HOP].reshape(n, HOP)
    return np.sqrt((frames ** 2).mean(axis=1) + 1e-12)


def snap_to_quiet(env: np.ndarray, t_est: float, window: float = 0.16) -> float:
    """Move an estimated boundary to the quietest 10 ms frame within +-window, if it is a real dip."""
    i0 = max(0, int((t_est - window) * 100))
    i1 = min(len(env) - 1, int((t_est + window) * 100))
    if i1 <= i0:
        return t_est
    seg = env[i0:i1]
    j = int(np.argmin(seg))
    if seg[j] < 0.35 * float(np.median(env)):
        return (i0 + j) / 100.0
    return t_est


def resample(x: np.ndarray, n_out: int) -> np.ndarray:
    """Band-limited resampling to n_out samples through the spectrum (no aliasing when shortening)."""
    spec = np.fft.rfft(x.astype(np.float64))
    out = np.zeros(n_out // 2 + 1, dtype=np.complex128)
    m = min(len(spec), len(out))
    out[:m] = spec[:m]
    return (np.fft.irfft(out, n_out) * (n_out / len(x))).astype(np.float32)


def pitch_shift(audio: np.ndarray, ratio: float) -> np.ndarray:
    """Play the audio `ratio` times faster: pitch and formants rise by that ratio, the length shrinks by it."""
    pad = 4096  # silence on both sides keeps the spectral method's wrap-around out of the speech
    x = np.concatenate([np.zeros(pad, np.float32), audio, np.zeros(pad, np.float32)])
    y = resample(x, int(round(len(x) / ratio)))
    p = int(round(pad / ratio))
    return y[p : p + int(round(len(audio) / ratio))]


def mouth_curve(audio: np.ndarray, fps: float) -> list:
    """How open a talking character's mouth is, 0..1, once per video frame: the voice's loudness, shut between words."""
    hop = SR / fps
    n = int(np.ceil(len(audio) / hop))
    rms = np.array([np.sqrt(np.mean(audio[int(i * hop) : int((i + 1) * hop)] ** 2) + 1e-12) for i in range(n)])
    v = np.clip(rms / (np.percentile(rms, 95) + 1e-9), 0, 1) ** 0.6
    v[v < 0.15] = 0
    return [round(float(a), 2) for a in v]


def srt_time(t: float) -> str:
    ms = int(round(max(0.0, t) * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def write_srt(path: pathlib.Path, lines: list) -> None:
    cues = []
    for li, line in enumerate(lines):
        nxt = lines[li + 1]["start"] if li + 1 < len(lines) else None
        for ci, c in enumerate(line["chunks"]):
            last = ci == len(line["chunks"]) - 1
            end = (min(line["end"] + 0.3, nxt - 0.02) if nxt is not None else line["end"] + 0.6) if last else c["end"]
            cues.append(f"{len(cues) + 1}\n{srt_time(c['start'])} --> {srt_time(end)}\n{c['text']}\n")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(cues), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(description="Local voiceover + caption timings with Kokoro-82M.")
    ap.add_argument("script", help="the film script, for example docs/<film>/script.json")
    ap.add_argument("--audio", default="public/audio/vo.wav", help="where to write the voice (24 kHz mono WAV)")
    ap.add_argument("--json", default="src/data/vo.json", help="where to write the line and phrase timings")
    ap.add_argument("--srt", default=None, help="also write the phrases as SubRip captions")
    ap.add_argument("--fps", type=float, default=30, help="video frame rate for the mouth curves of speaker lines")
    args = ap.parse_args()
    script_path = pathlib.Path(args.script)
    cfg = json.loads(script_path.read_text(encoding="utf-8"))
    voice, speed, lang = cfg.get("voice", "af_heart"), float(cfg.get("speed", 1.0)), cfg.get("lang", "en-us")
    speakers = cfg.get("speakers", {})
    k = load_kokoro()

    parts = [np.zeros(int(cfg.get("preRoll", 0.35) * SR), np.float32)]
    t = cfg.get("preRoll", 0.35)
    out_lines = []
    prev_scene = None
    for li, line in enumerate(cfg["lines"]):
        who = line.get("speaker")
        if who is not None and who not in speakers:
            print(f"line {li}: speaker '{who}' isn't in \"speakers\"; using the narrator's voice", file=sys.stderr)
        spk = speakers.get(who, {}) if who else {}
        opt = lambda key, dflt: line.get(key, spk.get(key, dflt))  # noqa: E731
        l_voice, l_speed, l_lang = opt("voice", voice), float(opt("speed", speed)), opt("lang", lang)
        l_pitch, l_gain = float(opt("pitch", cfg.get("pitch", 0))), float(opt("gain", 0))
        if prev_scene is not None:
            gap = cfg.get("sceneGap", 0.55) if line["scene"] != prev_scene else cfg.get("lineGap", 0.22)
            gap = line.get("pause", gap)
            parts.append(np.zeros(int(gap * SR), np.float32))
            t += gap
        chunks = line["chunks"]
        say = line.get("say", chunks)
        assert len(say) == len(chunks), f"line {li}: 'say' must have one entry per chunk"
        spoken = " ".join(say)
        ratio = 2 ** (l_pitch / 12)
        audio, sr = k.create(spoken, voice=l_voice, speed=min(2.0, max(0.5, l_speed / ratio)) if l_pitch else l_speed, lang=l_lang)
        assert sr == SR
        audio = audio.astype(np.float32)
        if l_pitch:
            audio = pitch_shift(audio, ratio)
        if l_gain:
            audio = audio * np.float32(10 ** (l_gain / 20))
        dur = len(audio) / SR
        env = rms_envelope(audio)

        # phoneme-weighted chunk boundaries, snapped to real pauses
        w = np.array([phoneme_weight(k, s, l_lang) for s in say], dtype=np.float64)
        cum = np.concatenate([[0.0], np.cumsum(w) / w.sum()]) * dur
        bounds = [0.0] + [snap_to_quiet(env, b) for b in cum[1:-1]] + [dur]
        bounds = list(np.maximum.accumulate(np.array(bounds)))
        out_chunks = [
            {"text": chunks[i], "start": round(t + bounds[i], 3), "end": round(t + bounds[i + 1], 3)}
            for i in range(len(chunks))
        ]
        entry = {"scene": line["scene"]}
        if who:
            entry["speaker"] = who
        if l_voice != voice:
            entry["voice"] = l_voice
        entry.update({"text": " ".join(chunks), "start": round(t, 3), "end": round(t + dur, 3), "chunks": out_chunks})
        if who:
            entry["mouth"] = mouth_curve(audio, args.fps)
        out_lines.append(entry)
        parts.append(audio)
        t += dur
        prev_scene = line["scene"]
        level = 20 * np.log10(float(np.sqrt(np.mean(audio ** 2))) + 1e-9)
        tag = f"{who}: " if who else ""
        print(f"{line['scene']:>9}  {entry['start']:6.2f}-{entry['end']:6.2f}  {level:5.1f} dB  {tag}{spoken}", file=sys.stderr)

    tail = cfg.get("tail", 1.5)
    parts.append(np.zeros(int(tail * SR), np.float32))
    t += tail

    vo = np.concatenate(parts)
    peak = float(np.abs(vo).max())
    if peak > 0:
        vo = vo * (0.89 / peak)  # -1 dBFS peak; loudness is mastered later
    audio_out, json_out = pathlib.Path(args.audio), pathlib.Path(args.json)
    audio_out.parent.mkdir(parents=True, exist_ok=True)
    json_out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(audio_out, vo, SR, subtype="PCM_16")
    meta = {"voice": voice, "speed": speed, "sampleRate": SR, "duration": round(t, 3), "lines": out_lines}
    json_out.write_text(json.dumps(meta, indent=1), encoding="utf-8")
    if args.srt:
        write_srt(pathlib.Path(args.srt), out_lines)
    print(f"{audio_out} {t:.2f}s, {len(out_lines)} lines; timings in {json_out}" + (f"; captions in {args.srt}" if args.srt else ""), file=sys.stderr)


if __name__ == "__main__":
    main()
