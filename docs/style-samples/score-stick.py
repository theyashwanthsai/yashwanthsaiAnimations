"""Score for the stick-figure sample: light and bouncy under the voice. Short plucks on a quick step, a soft pad,
a beat of silence before the hook's reaction cut, and a warm resolve on the payoff.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/stick.json \
        --audio-dir public/audio/samples/stick --vo public/audio/samples/vo.wav --score docs/style-samples/score-stick.py
"""
import numpy as np


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    rest = Q["hook.years"] - 0.45  # the beat of silence before the reaction cut
    plan = [
        ("I", 0.0, rest, 0.24),
        ("IV", Q["hook.years"], S("birth"), 0.24),
        ("V", S("birth"), Q["birth.made"], 0.17),
        ("I", Q["birth.made"], S("fog"), 0.2),
        ("vi", S("fog"), S("catch"), 0.32),  # the long drift: slower
        ("IV", S("catch"), Q["catch.catch"], 0.3),
        ("I", Q["catch.catch"], S("you"), 0.2),
        ("IV", S("you"), Q["you.carry"], 0.24),
        ("V", Q["you.carry"], Q["you.first"], 0.24),
        ("I", Q["you.first"], DUR - 1.2, 0.3),
    ]
    for i, (c, t0, t1, step) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, 1.5, 0.45, 70 + i, att=0.3, rel=2.4 if last else 0.4), max(0.0, t0 - 0.1))
        k.sub(mus, c, t0, t1, 0.07)
        k.plucks(mus, c, t0 + 0.02, t1 - (0.5 if last else 0.05), step, 0.1, 500 + 10 * i, up=12 if i % 2 else 24)
    return mus
