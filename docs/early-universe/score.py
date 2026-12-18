"""The score of "The oldest part of you": the film's own arrangement, on the shared timeline.

Mixed and mastered by the explainer-studio skill's tools:
    python skills/explainer-studio/scripts/synth_audio.py --score docs/early-universe/score.py

build_music(kit, tl, n) returns the mono score. D major pads follow the story's temperature (brighter when hot,
duller in the fog and the dark ages); plucks carry the energy; a riser and one beat of silence set up the boom.
"""
import numpy as np


def build_music(k, tl, n):
    SR = k.SR
    place, pad, sub, plucks = k.place, k.pad, k.sub, k.plucks
    tone, glide, decay, noise, lp, ramp = k.tone, k.glide, k.decay, k.noise, k.lp, k.ramp
    SC = {s["id"]: s for s in tl["scenes"]}
    Q = tl["cues"]
    DUR = tl["duration"]
    N = n
    mus = np.zeros(N)
    S = lambda i: SC[i]["start"]  # noqa: E731
    E = lambda i: SC[i]["end"]  # noqa: E731

    # hook: warm, curious
    mus_add = [
        ("I", 0.0, 2.9, 2.0, 0.9),
        ("vi", 2.9, S("rewind"), 2.0, 0.9),
        ("Vsus", S("rewind"), Q["rewind.flash"], 1.5, 0.8),
        ("IV", Q["inflation.stretch"] + 0.2, E("inflation") - 1.6, 1.3, 1.0),
        ("I", E("inflation") - 1.6, S("quarks"), 1.4, 0.9),
        ("vi", S("quarks"), S("proton"), 1.6, 0.85),
        ("V", S("proton"), Q["proton.born"], 1.6, 0.85),
        ("I", Q["proton.born"], S("reactor"), 1.3, 1.0),
    ]
    rs, re_ = S("reactor"), E("reactor")
    q = (re_ - rs) / 4
    for k, c in enumerate(("vi", "IV", "I", "V")):
        mus_add.append((c, rs + k * q, rs + (k + 1) * q, 1.5, 0.85))
    mus_add += [
        ("vi", S("fog"), E("fog"), 2.8, 0.8),
        ("IV", S("atom"), Q["atom.catch"], 2.3, 0.8),
        ("I", Q["atom.catch"], Q["light.clear"], 1.8, 0.9),
        ("I", Q["light.clear"], S("cmb"), 1.0, 1.0),
        ("vi", S("cmb"), Q["cmb.stretch"], 1.8, 0.8),
        ("IV", Q["cmb.stretch"], S("stars"), 2.0, 0.75),
        ("drone", S("stars"), Q["stars.ignite"], 2.6, 0.7),
        ("I", Q["stars.ignite"], S("payoff"), 1.3, 0.95),
    ]
    ps, pe = S("payoff"), S("end")
    q = (pe - ps) / 4
    for k, c in enumerate(("IV", "I", "V", "vi")):
        mus_add.append((c, ps + k * q, ps + (k + 1) * q, 1.6, 0.9))
    mus_add += [("IV", S("end"), Q["end.title"] - 0.4, 1.6, 0.95), ("I", Q["end.title"] - 0.4, DUR - 1.6, 1.5, 1.0)]

    for k, (c, t0, t1, b, lvl) in enumerate(mus_add):
        rel = 3.0 if k == len(mus_add) - 1 else 1.4
        place(mus, pad(c, t0, t1, b, lvl, 50 + k, rel=rel), t0 - 0.3)
        if c != "drone":
            sub(mus, c, t0, t1, 0.16 * lvl)

    # rhythm and arps where the story has energy
    plucks(mus, "I", 0.6, 2.9, 0.5, 0.10, 300)
    plucks(mus, "vi", 2.9, S("rewind") - 0.2, 0.5, 0.10, 320)
    plucks(mus, "vi", S("quarks") + 0.2, S("proton"), 0.19, 0.07, 340)
    plucks(mus, "V", S("proton"), Q["proton.born"] - 0.2, 0.19, 0.07, 360)
    plucks(mus, "I", Q["proton.born"] + 0.2, S("reactor"), 0.19, 0.07, 380)
    for k, c in enumerate(("vi", "IV", "I", "V")):
        plucks(mus, c, rs + k * (re_ - rs) / 4, rs + (k + 1) * (re_ - rs) / 4, 0.25, 0.07, 400 + 20 * k)
    plucks(mus, "I", Q["light.clear"] + 0.3, S("cmb") + 1.0, 0.36, 0.09, 500, up=24)
    plucks(mus, "I", Q["stars.ignite"] + 0.4, S("payoff"), 0.36, 0.08, 520, up=12)
    for k, c in enumerate(("IV", "I", "V", "vi")):
        plucks(mus, c, ps + k * (pe - ps) / 4, ps + (k + 1) * (pe - ps) / 4, 0.33, 0.08, 600 + 20 * k)
    plucks(mus, "IV", S("end"), Q["end.title"] - 0.4, 0.33, 0.08, 700)
    plucks(mus, "I", Q["end.title"] - 0.4, DUR - 1.8, 0.45, 0.08, 720)

    # reactor pulse: soft kick on the beat, tick off the beat
    t, k = rs + 0.25, 0
    while t < re_ - 0.3:
        n = int(0.3 * SR)
        place(mus, 0.5 * tone(glide(95, 42, 0.3), 0.3, 900 + k) * decay(n, 0.09), t)
        place(mus, 0.05 * (noise(int(0.04 * SR), 950 + k) - lp(noise(int(0.04 * SR), 950 + k), 3)) * decay(int(0.04 * SR), 0.01), t + 0.25)
        t += 0.5
        k += 1

    # rewind riser into the flash; one beat of silence before the boom
    rd = Q["rewind.flash"] - S("rewind") - 0.3
    n = int(rd * SR)
    u = np.linspace(0, 1, n)
    riser = 0.4 * lp(noise(n, 77), 6) * u ** 2.5 + 0.25 * tone(glide(110, 880, rd), rd, 78) * u ** 2
    place(mus, riser * ramp(n, 0.3, 0.02), S("rewind") + 0.3)
    a, b = int(Q["rewind.flash"] * SR), int((Q["inflation.stretch"] - 0.02) * SR)
    if b > a:
        mus[a:b] *= np.linspace(1, 0, b - a) ** 3

    return mus

