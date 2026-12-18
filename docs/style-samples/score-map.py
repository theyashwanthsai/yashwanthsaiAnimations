"""Score for the map sample: a warm documentary bed. Low pads that walk forward with the camera, a slow pluck pulse
while the chart is explored, and a lift on the payoff pull-back.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/map.json \
        --audio-dir public/audio/samples/map --vo public/audio/samples/vo.wav --score docs/style-samples/score-map.py
"""
import numpy as np


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    plan = [
        ("vi", 0.0, Q["hook.explain"], 1.6, 0.85),
        ("IV", Q["hook.explain"], S("birth"), 2.0, 0.9),  # the reveal opens up
        ("I", S("birth"), S("fog"), 1.8, 0.9),
        ("vi", S("fog"), S("catch"), 1.4, 0.8),  # under the fog: darker
        ("IV", S("catch"), Q["catch.catch"], 1.8, 0.85),
        ("I", Q["catch.catch"], S("you"), 2.0, 0.95),
        ("IV", S("you"), Q["you.carry"], 1.8, 0.9),
        ("V", Q["you.carry"], Q["you.first"], 2.2, 0.95),
        ("I", Q["you.first"], DUR - 1.2, 2.2, 1.0),
    ]
    for i, (c, t0, t1, b, lvl) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, b, lvl, 70 + i, rel=2.8 if last else 1.4), max(0.0, t0 - 0.3))
        k.sub(mus, c, t0, t1, 0.12 * lvl)
    k.plucks(mus, "IV", Q["hook.explain"] + 0.2, S("fog") - 0.2, 0.4, 0.07, 500)
    k.plucks(mus, "vi", S("fog") + 0.3, S("catch") - 0.2, 0.6, 0.06, 520)
    k.plucks(mus, "I", Q["catch.catch"] + 0.2, Q["you.carry"], 0.4, 0.07, 540)
    k.plucks(mus, "I", Q["you.first"], DUR - 1.6, 0.5, 0.08, 560, up=24)
    return mus
