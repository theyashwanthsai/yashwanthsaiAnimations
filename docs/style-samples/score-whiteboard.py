"""Score for the whiteboard sample: light, unhurried music under a marker. A soft felt-piano of plucks over thin pads,
and a quiet marker squeak under every drawing (read from the timeline's draw.<name> / draw.<name>.end cues).

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/whiteboard.json \
        --audio-dir public/audio/samples/whiteboard --vo public/audio/samples/vo.wav --score docs/style-samples/score-whiteboard.py
"""
import numpy as np


def squeak(k, dur, seed):
    """a felt-tip on a board: band-limited noise, wobbling at the speed of the hand"""
    n = max(1, int(dur * k.SR))
    x = k.noise(n, seed)
    band = k.lp(x, 6) - k.lp(x, 28)  # roughly 1.5-7 kHz
    tt = np.arange(n) / k.SR
    wob = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * (5.5 + seed % 4) * tt))
    return band * wob * k.ramp(n, 0.02, 0.05)


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    plan = [
        ("I", 0.0, S("birth")),
        ("IV", S("birth"), S("fog")),
        ("vi", S("fog"), S("catch")),
        ("IV", S("catch"), Q["catch.catch"]),
        ("I", Q["catch.catch"], S("you")),
        ("vi", S("you"), Q["cam.pull"]),
        ("V", Q["cam.pull"], Q["you.first"]),
        ("I", Q["you.first"], DUR - 1.0),
    ]
    for i, (c, t0, t1) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, 2.6, 0.45, 70 + i, rel=2.6 if last else 1.2), max(0.0, t0 - 0.3))
        k.plucks(mus, c, t0 + 0.1, t1 - 0.1, 0.5, 0.07, 500 + 13 * i)
    k.sub(mus, "I", Q["you.first"], DUR - 1.0, 0.08)
    names = sorted({c[5:] for c in Q if c.startswith("draw.") and not c.endswith(".end")})
    for j, nm in enumerate(names):
        t0, t1 = Q[f"draw.{nm}"], Q[f"draw.{nm}.end"]
        k.place(mus, squeak(k, t1 - t0, 900 + j), t0 + 1 / 30, 0.05)
    return mus
