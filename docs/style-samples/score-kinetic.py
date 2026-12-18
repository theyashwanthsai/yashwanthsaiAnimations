"""Score for the kinetic-type sample: a clear beat for the type to land on. A soft kick on every beat at 111 bpm,
eighth-note plucks, and dry pads that change chord on each section flip. The kick drops out under the end card,
which resolves on one long chord.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/kinetic.json \
        --audio-dir public/audio/samples/kinetic --vo public/audio/samples/vo.wav --score docs/style-samples/score-kinetic.py
"""
import numpy as np

BEAT = 60 / 111


def kick(k, seed):
    n = int(0.32 * k.SR)
    t = np.arange(n) / k.SR
    f = 46 + 70 * np.exp(-t / 0.035)  # pitch sweep 116 -> 46 Hz
    ph = 2 * np.pi * np.cumsum(f) / k.SR
    click = k.lp(k.noise(n, seed), 6) * np.exp(-t / 0.004) * 0.25
    return (np.sin(ph) * np.exp(-t / 0.11) + click) * 0.9


def build_music(k, tl, n):
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    S = lambda i: SC[i]["start"]  # noqa: E731
    mus = np.zeros(n)
    flip = Q["end.flip"]
    plan = [
        ("vi", 0.0, S("birth")),
        ("IV", S("birth"), S("fog")),
        ("vi", S("fog"), S("catch")),
        ("IV", S("catch"), S("you")),
        ("I", S("you"), Q["you.carry"]),
        ("V", Q["you.carry"], flip),
        ("I", flip, DUR - 0.9),
    ]
    for i, (c, t0, t1) in enumerate(plan):
        last = i == len(plan) - 1
        k.place(mus, k.pad(c, t0, t1, 2.2, 0.55, 80 + i, att=0.3, rel=2.6 if last else 0.6), max(0.0, t0 - 0.1))
        k.sub(mus, c, t0, t1, 0.1)
        if not last:
            k.plucks(mus, c, t0 + 0.02, t1 - 0.05, BEAT / 2, 0.06, 500 + 10 * i)
    # the beat: from the first word to the end card, on a grid that starts at the first word
    t, b = Q["kw.0.0"], 0
    while t < flip - 0.05:
        k.place(mus, kick(k, 900 + b), t, 0.55 if b % 4 == 0 else 0.4)
        t += BEAT
        b += 1
    return mus
