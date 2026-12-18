"""Score for the math-explainer sample: calm and thinking. Soft, dull pads that change only when an idea lands, a slow
pluck figure under the derivation, a sub on the two transforms (quarks → proton, H → water), resolving on the payoff.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/math.json \
        --audio-dir public/audio/samples/math --vo public/audio/samples/vo.wav --score docs/style-samples/score-math.py
"""
import numpy as np


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    plan = [
        ("vi", 0.0, Q["hook.explain"], 2.6),
        ("IV", Q["hook.explain"], Q["birth.made"], 2.6),
        ("I", Q["birth.made"], S("fog"), 2.2),
        ("vi", S("fog"), Q["catch.cool"], 2.8),
        ("IV", Q["catch.cool"], Q["catch.hydrogen"], 2.4),
        ("I", Q["catch.hydrogen"], Q["you.inside"], 2.2),
        ("Vsus", Q["you.inside"], Q["you.first"], 2.4),
        ("I", Q["you.first"], DUR - 1.2, 2.0),
    ]
    for i, (c, t0, t1, b) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, b, 0.8, 70 + i, rel=2.8 if last else 1.4), max(0.0, t0 - 0.3))
    k.sub(mus, "I", Q["birth.made"], Q["birth.made"] + 1.2, 0.12)
    k.sub(mus, "I", Q["you.water"], Q["you.water"] + 1.2, 0.12)
    k.plucks(mus, "vi", S("birth") + 0.1, Q["birth.made"], 0.42, 0.05, 500)
    k.plucks(mus, "vi", Q["fog.years"], Q["catch.cool"], 0.42, 0.05, 510)
    k.plucks(mus, "I", Q["catch.hydrogen"], Q["you.inside"], 0.42, 0.05, 520, up=24)
    k.plucks(mus, "I", Q["you.first"], DUR - 1.6, 0.56, 0.06, 530)
    return mus
