"""Local voiceover + caption timings with Kokoro-82M (Apache-2.0). No API key, no cloud.

Usage, from your project's root (any Python with kokoro-onnx, onnxruntime, soundfile, numpy):
  python <skill>/scripts/voiceover.py docs/<film>/script.json [--audio public/audio/vo.wav] [--json src/data/vo.json]

Reads the film script (lines -> caption chunks, optional "say" text for pronunciation),
synthesizes one natural sentence per line, then times every caption chunk inside the
line: a phoneme-weighted estimate, snapped to the quietest 10 ms window nearby.

Writes (paths relative to where you run it)
  public/audio/vo.wav        24 kHz mono, with pre-roll, gaps and tail baked in
  src/data/vo.json           { duration, lines: [{scene, start, end, chunks: [{text, start, end}]}] }

Script format: {"voice", "speed", "lang", "preRoll", "lineGap", "sceneGap", "tail",
  "lines": [{"scene": "hook", "chunks": ["caption phrase", ...], "say": [optional spoken form per chunk]}]}

Model files: ~/tts-models/kokoro/{kokoro-v1.0.onnx, voices-v1.0.bin}
(override with KOKORO_DIR). Voice grades: af_heart is the strongest Kokoro voice;
bm_george / am_michael for a male narrator.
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


def main() -> None:
    ap = argparse.ArgumentParser(description="Local voiceover + caption timings with Kokoro-82M.")
    ap.add_argument("script", help="the film script, for example docs/<film>/script.json")
    ap.add_argument("--audio", default="public/audio/vo.wav", help="where to write the voice (24 kHz mono WAV)")
    ap.add_argument("--json", default="src/data/vo.json", help="where to write the line and phrase timings")
    args = ap.parse_args()
    script_path = pathlib.Path(args.script)
    cfg = json.loads(script_path.read_text(encoding="utf-8"))
    voice, speed, lang = cfg.get("voice", "af_heart"), float(cfg.get("speed", 1.0)), cfg.get("lang", "en-us")
    k = load_kokoro()

    parts = [np.zeros(int(cfg.get("preRoll", 0.35) * SR), np.float32)]
    t = cfg.get("preRoll", 0.35)
    out_lines = []
    prev_scene = None
    for li, line in enumerate(cfg["lines"]):
        if prev_scene is not None:
            gap = cfg.get("sceneGap", 0.55) if line["scene"] != prev_scene else cfg.get("lineGap", 0.22)
            parts.append(np.zeros(int(gap * SR), np.float32))
            t += gap
        chunks = line["chunks"]
        say = line.get("say", chunks)
        assert len(say) == len(chunks), f"line {li}: 'say' must have one entry per chunk"
        spoken = " ".join(say)
        audio, sr = k.create(spoken, voice=voice, speed=speed, lang=lang)
        assert sr == SR
        audio = audio.astype(np.float32)
        dur = len(audio) / SR
        env = rms_envelope(audio)

        # phoneme-weighted chunk boundaries, snapped to real pauses
        w = np.array([phoneme_weight(k, s, lang) for s in say], dtype=np.float64)
        cum = np.concatenate([[0.0], np.cumsum(w) / w.sum()]) * dur
        bounds = [0.0] + [snap_to_quiet(env, b) for b in cum[1:-1]] + [dur]
        bounds = list(np.maximum.accumulate(np.array(bounds)))
        out_chunks = [
            {"text": chunks[i], "start": round(t + bounds[i], 3), "end": round(t + bounds[i + 1], 3)}
            for i in range(len(chunks))
        ]
        out_lines.append({
            "scene": line["scene"],
            "text": " ".join(chunks),
            "start": round(t, 3),
            "end": round(t + dur, 3),
            "chunks": out_chunks,
        })
        parts.append(audio)
        t += dur
        prev_scene = line["scene"]
        print(f"{line['scene']:>9}  {out_lines[-1]['start']:6.2f}-{out_lines[-1]['end']:6.2f}  {spoken}", file=sys.stderr)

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
    print(f"{audio_out} {t:.2f}s, {len(out_lines)} lines; timings in {json_out}", file=sys.stderr)


if __name__ == "__main__":
    main()
