"""Score, SFX, mix and master for a coded explainer, all placed from timeline.json (explainer-studio skill, "Sound").

Usage, from your project's root (Python with numpy + soundfile; ffmpeg on PATH):
    python <skill>/scripts/synth_audio.py [--timeline src/data/timeline.json] [--audio-dir public/audio]
                                          [--score docs/<film>/score.py] [--target -14] [--ceiling -3.3]

Reads <audio-dir>/vo.wav (from voiceover.py). Writes, in <audio-dir>:
    music.wav    the score, ducked -6 dB under speech and set 15 LU below the voice
    sfx.wav      every hit in timeline.json, one frame after its picture event
    mix_raw.wav  voice + music + SFX, balanced but not loudness-normalized
    mix.wav      the master: -14 LUFS integrated, sample peaks under -3.3 dBFS, so the true peak stays under -2 dBTP
                 after AAC encoding (check it again on the final file)

--score is a Python file with build_music(kit, tl, n) returning a mono numpy array of n samples at 48 kHz.
Without it, audio_kit.default_score follows the scenes with one pad chord each.
"""
import argparse
import importlib.util
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import audio_kit as kit  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--timeline", default="src/data/timeline.json")
    ap.add_argument("--audio-dir", default="public/audio")
    ap.add_argument("--score", default=None, help="Python file defining build_music(kit, tl, n)")
    ap.add_argument("--target", type=float, default=-14.0, help="integrated loudness, LUFS")
    ap.add_argument("--ceiling", type=float, default=-3.3, help="sample-peak ceiling, dBFS (AAC adds up to ~1 dB of true peak)")
    a = ap.parse_args()

    tl, n = kit.load_timeline(a.timeline)
    audio_dir = Path(a.audio_dir)
    vo = kit.vo_48k(audio_dir / "vo.wav", n)
    print("sfx ...", flush=True)
    sfx = kit.build_sfx(tl, n)
    print("music ...", flush=True)
    if a.score:
        spec = importlib.util.spec_from_file_location("film_score", a.score)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mono = mod.build_music(kit, tl, n)
    else:
        mono = kit.default_score(tl, n)
    kit.mix_and_master(vo, mono, sfx, audio_dir, a.target, a.ceiling, dur=tl["duration"])


if __name__ == "__main__":
    sys.exit(main())
