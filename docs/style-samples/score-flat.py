"""Score for the flat-cosmos sample: warm D-major pads that follow the temperature (bright when hot, dull in the fog),
plucks where the story has energy.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/flat.json \
        --audio-dir public/audio/samples/flat --vo public/audio/samples/vo.wav --score docs/style-samples/score-flat.py
"""
import numpy as np


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    E = lambda i: SC[i]["end"]  # noqa: E731
    mus = np.zeros(n)
    plan = [
        ("I", 0.0, Q["hook.number"], 2.0, 0.9),
        ("vi", Q["hook.number"], S("birth"), 2.0, 0.9),
        ("V", S("birth"), Q["birth.made"], 1.2, 0.9),  # white-hot: bright
        ("I", Q["birth.made"], S("fog"), 1.3, 1.0),
        ("vi", S("fog"), E("fog"), 2.8, 0.8),  # the fog: dull
        ("IV", S("catch"), Q["catch.catch"], 2.2, 0.8),
        ("I", Q["catch.catch"], S("you"), 1.6, 0.95),
        ("IV", S("you"), Q["you.inside"], 1.6, 0.9),
        ("V", Q["you.inside"], Q["you.first"], 1.6, 0.9),
        ("I", Q["you.first"], DUR - 1.2, 1.4, 1.0),
    ]
    for i, (c, t0, t1, b, lvl) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, b, lvl, 30 + i, rel=2.8 if last else 1.4), max(0.0, t0 - 0.3))
        k.sub(mus, c, t0, t1, 0.15 * lvl)
    k.plucks(mus, "I", 0.6, Q["hook.number"], 0.5, 0.09, 300)
    k.plucks(mus, "vi", Q["hook.number"], S("birth") - 0.3, 0.5, 0.09, 320)
    k.plucks(mus, "V", S("birth") + 0.2, Q["birth.made"] - 0.2, 0.19, 0.07, 340)
    k.plucks(mus, "I", Q["catch.catch"] + 0.2, S("you"), 0.36, 0.08, 360, up=24)
    k.plucks(mus, "I", Q["you.first"], DUR - 1.6, 0.45, 0.08, 380)
    return mus
