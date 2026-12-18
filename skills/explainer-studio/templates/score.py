"""The film's score, for synth_audio.py:

    python <skill-dir>/scripts/synth_audio.py --score docs/<film>/score.py

build_music(kit, tl, n) returns n mono samples at kit.SR (48 kHz). `kit` is audio_kit.py, `tl` is timeline.json.
Place sounds in seconds with kit.place(buffer, sound, time). Chords are the keys of kit.CH: I, IV, V, vi, Vsus, drone.
A pad's `bright` is its harmonic rolloff: 1 is bright, 3 is dull. Let it follow the story's temperature or mood.
"""
import numpy as np


def build_music(kit, tl, n):
    mus = np.zeros(n)
    sc = {s["id"]: s for s in tl["scenes"]}
    q = tl["cues"]

    # one chord per scene: dull and low for the hook, open for the star, resolved for the payoff
    plan = [("hook", "vi", 2.4), ("star", "IV", 1.3), ("payoff", "I", 1.6)]
    for k, (sid, chord, bright) in enumerate(plan):
        s = sc[sid]
        last = sid == plan[-1][0]
        t1 = tl["duration"] - 1.2 if last else s["end"]
        kit.place(mus, kit.pad(chord, s["start"], t1, bright, 0.9, seed=10 + k, rel=2.5 if last else 1.4), max(0.0, s["start"] - 0.3))
        kit.sub(mus, chord, s["start"], t1, 0.12)

    # plucks carry the energy up to the explosion, then stop for one beat of silence before the boom
    kit.plucks(mus, "IV", sc["star"]["start"] + 0.2, q["star.boom"] - 0.25, 0.25, 0.07, seed=300)
    return mus
