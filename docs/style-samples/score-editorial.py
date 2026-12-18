"""Score for the editorial sample: a calm news-desk pulse. Dull pads, steady eighth-note plucks, chord changes on the
story's turns, resolving on the payoff.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/editorial.json \
        --audio-dir public/audio/samples/editorial --vo public/audio/samples/vo.wav --score docs/style-samples/score-editorial.py
"""
import numpy as np


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    plan = [
        ("vi", 0.0, Q["hook.number"]),
        ("IV", Q["hook.number"], S("birth")),
        ("I", S("birth"), S("fog")),
        ("vi", S("fog"), S("catch")),
        ("IV", S("catch"), Q["catch.catch"]),
        ("I", Q["catch.catch"], S("you")),
        ("IV", S("you"), Q["you.carry"]),
        ("V", Q["you.carry"], Q["you.first"]),
        ("I", Q["you.first"], DUR - 1.2),
    ]
    for i, (c, t0, t1) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, 2.4, 0.6, 60 + i, rel=2.6 if last else 1.2), max(0.0, t0 - 0.3))
        k.sub(mus, c, t0, t1, 0.08)
        k.plucks(mus, c, t0 + 0.05, t1 - (0.4 if last else 0.05), 0.3, 0.065, 400 + 10 * i)
    return mus
