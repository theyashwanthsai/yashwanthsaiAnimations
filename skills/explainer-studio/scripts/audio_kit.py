"""Audio kit for coded explainers (explainer-studio skill): synthesis primitives, a 24-sound SFX bank, a simple
chord-pad score, and the mix + master chain. numpy + soundfile only; ffmpeg on PATH for loudness and resampling.

Use it through synth_audio.py (next to this file), or import it in your own score:
    import audio_kit as k
    mus = np.zeros(n); k.place(mus, k.pad("I", 0.0, 4.0, 1.6, 0.9, seed=1), 0.0)
"""
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000


def load_timeline(path):
    """timeline.json -> (timeline dict, sample count with a half-second tail)"""
    import json

    tl = json.loads(Path(path).read_text(encoding="utf8"))
    return tl, int(tl["duration"] * SR) + SR // 2


# ------------------------------------------------------------------ PRIMITIVES
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def ramp(n, a, r):
    """raised-cosine attack a s, flat, raised-cosine release r s; total n samples"""
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    na, nr = min(na, n), min(nr, n)
    e[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    e[n - nr:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    return e


def place(buf, x, t, gain=1.0):
    i = int(round(t * SR))
    if i >= len(buf):
        return
    if i < 0:
        x, i = x[-i:], 0
    m = min(len(x), len(buf) - i)
    buf[i:i + m] += gain * x[:m]


def lp(x, k):
    """cheap low-pass: moving average of k samples (applied twice = triangular)"""
    if k <= 1:
        return x
    w = np.ones(k) / k
    return np.convolve(np.convolve(x, w, "same"), w, "same")


def noise(n, seed):
    return np.random.default_rng(seed).standard_normal(n)


def tone(freqs, dur, seed=0):
    """phase-continuous sine following a per-sample frequency array (or a constant)"""
    n = int(dur * SR)
    f = np.broadcast_to(np.asarray(freqs, dtype=float), (n,)) if np.ndim(freqs) == 0 else np.asarray(freqs)
    ph = 2 * np.pi * np.cumsum(f) / SR + np.random.default_rng(seed).uniform(0, 2 * np.pi)
    return np.sin(ph)


def glide(f0, f1, dur, curve="exp"):
    n = int(dur * SR)
    u = np.linspace(0, 1, n)
    return f0 * (f1 / f0) ** u if curve == "exp" else f0 + (f1 - f0) * u


def decay(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


def bell(f, dur, tau, seed=0, partials=((1, 1), (2.76, 0.35), (5.4, 0.18), (8.93, 0.08))):
    n = int(dur * SR)
    out = np.zeros(n)
    for k, (ratio, amp) in enumerate(partials):
        if f * ratio < 18000:
            out += amp * tone(f * ratio, dur, seed + k) * decay(n, tau / (1 + 0.6 * k))
    return out * ramp(n, 0.002, 0.02)


# ------------------------------------------------------------------ SFX
def sfx_make(kind, i):
    s = 1000 + i * 17
    if kind == "twinkle":
        f = mtof([86, 88, 90, 93, 95, 98, 100][i % 7])
        return 0.5 * bell(f, 0.6, 0.18, s)
    if kind == "pop":
        n = int(0.09 * SR)
        return tone(glide(950, 480, 0.09), 0.09, s) * decay(n, 0.025) * ramp(n, 0.001, 0.01)
    if kind == "thud":
        n = int(0.4 * SR)
        body = tone(glide(130, 55, 0.4), 0.4, s) * decay(n, 0.11)
        click = lp(noise(n, s), 6) * decay(n, 0.008) * 0.5
        return (body + click) * ramp(n, 0.001, 0.05)
    if kind in ("whoosh", "dodge"):
        dur = 0.55 if kind == "whoosh" else 0.28
        n = int(dur * SR)
        x = noise(n, s)
        lo, hi = lp(x, 24), x - lp(x, 6)
        u = np.linspace(0, 1, n)
        mixc = np.sin(np.pi * u) ** 2
        env = np.sin(np.pi * u ** 0.8) ** 2
        return 0.9 * (lo * (1 - mixc) + 0.5 * hi * mixc) * env
    if kind == "rewind":
        dur = 1.1
        n = int(dur * SR)
        u = np.linspace(0, 1, n)
        f = glide(180, 1400, dur) * (1 + 0.04 * np.sin(2 * np.pi * 9 * u))
        x = 0.35 * tone(f, dur, s) + 0.5 * lp(noise(n, s), 10) * u ** 2
        return x * ramp(n, 0.05, 0.03) * (0.3 + 0.7 * u)
    if kind == "flash":
        n = int(0.9 * SR)
        x = 0.6 * (noise(n, s) - lp(noise(n, s), 4)) * decay(n, 0.12)
        for m in (86, 90, 93):
            x += 0.25 * bell(mtof(m), 0.9, 0.35, s + m)
        return x
    if kind == "boom":
        n = int(2.4 * SR)
        sub = tone(glide(70, 28, 2.4), 2.4, s) * decay(n, 0.7)
        rum = lp(noise(n, s), 60) * decay(n, 0.5) * 3.0
        return (sub + rum) * ramp(n, 0.004, 0.3)
    if kind == "tick":
        n = int(0.03 * SR)
        return 0.6 * tone(2200 + 150 * (i % 3), 0.03, s) * decay(n, 0.006)
    if kind in ("bubble", "bloop"):
        dur = 0.12 if kind == "bubble" else 0.22
        n = int(dur * SR)
        f0, f1 = (300, 760) if kind == "bubble" else (380, 1250)
        f0 *= 1 + 0.12 * ((i * 7) % 5 - 2) / 2
        return tone(glide(f0, f1, dur), dur, s) * decay(n, dur / 3) * ramp(n, 0.002, 0.02)
    if kind == "snap":
        n = int(0.08 * SR)
        return (0.6 * tone(640, 0.08, s) * decay(n, 0.02) + 0.5 * (noise(n, s) - lp(noise(n, s), 3)) * decay(n, 0.004))
    if kind == "born":
        n = int(1.6 * SR)
        x = np.zeros(n)
        for m in (62, 66, 69, 74):
            x += 0.3 * tone(mtof(m), 1.6, s + m) * decay(n, 0.6)
        x += 0.3 * bell(mtof(86), 1.6, 0.5, s)
        return x * ramp(n, 0.03, 0.2)
    if kind == "fuse":
        n = int(0.2 * SR)
        return (0.45 * tone(glide(1300, 300, 0.2), 0.2, s) * decay(n, 0.06) + 0.3 * lp(noise(n, s), 3) * decay(n, 0.02))
    if kind == "counter":
        n = int(1.0 * SR)
        x = np.zeros(n)
        k = 0
        tt = 0.0
        while tt < 0.9:
            place(x, 0.5 * tone(1800 + 120 * (k % 4), 0.025, s + k) * decay(int(0.025 * SR), 0.006), tt)
            tt += 0.14 * (0.82 ** k) + 0.03
            k += 1
        return x
    if kind == "ping":
        return 0.5 * bell(mtof(91 + (i % 3) * 2), 0.5, 0.12, s)
    if kind == "cool":
        n = int(0.8 * SR)
        return 0.4 * tone(glide(900, 380, 0.8), 0.8, s) * ramp(n, 0.08, 0.4)
    if kind == "catch":
        n = int(0.9 * SR)
        x = np.zeros(n)
        place(x, 0.5 * bell(mtof(81), 0.8, 0.3, s), 0)
        place(x, 0.5 * bell(mtof(88), 0.7, 0.3, s + 1), 0.09)
        return x
    if kind in ("clear", "shimmer"):
        dur = 1.8 if kind == "clear" else 1.3
        n = int(dur * SR)
        u = np.linspace(0, 1, n)
        x = np.zeros(n)
        if kind == "clear":
            x += 0.6 * lp(noise(n, s), 8) * np.sin(np.pi * np.minimum(1, u * 1.6)) ** 2
        for k, m in enumerate((81, 86, 88, 93, 98)):
            x += 0.16 * tone(mtof(m), dur, s + k) * (1 + 0.5 * np.sin(2 * np.pi * (5 + k) * u * dur)) * decay(n, 0.5 + 0.1 * k)
        return x * ramp(n, 0.06 if kind == "clear" else 0.01, 0.3)
    if kind == "stretch":
        n = int(1.0 * SR)
        return 0.45 * tone(glide(820, 110, 1.0), 1.0, s) * ramp(n, 0.02, 0.35)
    if kind == "ignite":
        n = int(1.2 * SR)
        fw = lp(noise(n, s), 30) * np.minimum(1, np.arange(n) / (0.08 * SR)) * decay(n, 0.18) * 2.2
        return fw + 0.3 * bell(mtof([69, 76, 74, 78, 81, 83][i % 6]), 1.2, 0.45, s)
    if kind == "swell":
        dur = 1.0
        n = int(dur * SR)
        u = np.linspace(0, 1, n)
        return (1.6 * lp(noise(n, s), 50) + 0.5 * tone(glide(45, 70, dur), dur, s)) * u ** 1.6 * ramp(n, 0.01, 0.08)
    if kind == "chime":
        x = np.zeros(int(2.6 * SR))
        for k, m in enumerate((74, 78, 81, 86)):
            place(x, 0.32 * bell(mtof(m), 2.4, 0.9, s + k), 0.06 * k)
        return x
    raise ValueError(f"unknown sfx {kind}")


def build_sfx(tl, n):
    """every SFX hit in tl["sfx"], peak-normalized, then its own gain and constant-power pan"""
    L, R = np.zeros(n), np.zeros(n)
    count = {}
    for h in tl["sfx"]:
        k = count.get(h["type"], 0)
        count[h["type"]] = k + 1
        x = sfx_make(h["type"], k)
        x = x / (np.max(np.abs(x)) + 1e-9) * 0.5 * h["gain"]  # every hit normalized, then its gain
        a = (h.get("pan", 0) + 1) * np.pi / 4
        place(L, x * np.cos(a), h["time"])
        place(R, x * np.sin(a), h["time"])
    return np.stack([L, R], 1)


# ------------------------------------------------------------------ SCORE
# D major. Voicings: (root for the sub, chord tones for pad and plucks)
CH = {
    "I": (38, [50, 57, 62, 64, 66, 69]),
    "V": (45, [45, 52, 57, 61, 64, 71]),
    "vi": (47, [47, 54, 59, 62, 66, 69]),
    "IV": (43, [43, 50, 55, 59, 62, 69]),
    "Vsus": (45, [45, 52, 57, 62, 64, 69]),
    "drone": (38, [38, 45, 50]),
}


def pad(chord, t0, t1, bright, level, seed, att=0.9, rel=1.6, nh=9):
    """detuned additive pad; bright = harmonic rolloff exponent (1 bright .. 3 dull)"""
    _, notes = CH[chord]
    dur = t1 - t0 + rel
    n = int(dur * SR)
    tt = np.arange(n) / SR
    out = np.zeros(n)
    rng = np.random.default_rng(seed)
    for m in notes:
        f = mtof(m)
        for d in (-7, 0, 7):
            fd = f * 2 ** (d / 1200)
            for h in range(1, nh + 1):
                if fd * h > 9000:
                    break
                out += (1 / h) ** bright * np.sin(2 * np.pi * fd * h * tt + rng.uniform(0, 2 * np.pi))
    out *= 1 + 0.08 * np.sin(2 * np.pi * 0.21 * tt + rng.uniform(0, 6))
    env = ramp(n, att, rel)
    return out * env / (len(notes) * 3 * 2.2) * level


def pluck(m, dur, seed, bright=1.6):
    n = int(dur * SR)
    out = np.zeros(n)
    f = mtof(m)
    for h in range(1, 8):
        if f * h > 12000:
            break
        out += (1 / h) ** bright * tone(f * h, dur, seed + h) * decay(n, 0.5 / h ** 0.7)
    return out * ramp(n, 0.003, 0.05)


def plucks(buf, chord, t0, t1, step, level, seed, up=12):
    _, notes = CH[chord]
    pat = notes[1:] + notes[-2:0:-1]
    t, k = t0, 0
    while t < t1:
        place(buf, pluck(pat[k % len(pat)] + up, 0.9, seed + k) * level * (0.85 + 0.15 * ((k * 5) % 3) / 2), t)
        t += step
        k += 1


def sub(buf, chord, t0, t1, level):
    root, _ = CH[chord]
    dur = t1 - t0 + 0.6
    n = int(dur * SR)
    place(buf, tone(mtof(root - 12), dur) * ramp(n, 0.4, 0.6) * level, t0)



def default_score(tl, n, chords=("I", "vi", "IV", "V")):
    """A gentle score that follows the scenes: one pad chord per scene (cycling I-vi-IV-V), a sub and soft plucks,
    resolving to I under the last scene. Write your own build_music(kit, tl, n) for anything more."""
    mus = np.zeros(n)
    scenes = tl["scenes"]
    for k, s in enumerate(scenes):
        last = k == len(scenes) - 1
        c = "I" if last else chords[k % len(chords)]
        t0, t1 = s["start"], (tl["duration"] - 1.6 if last else s["end"])
        place(mus, pad(c, t0, t1, 1.6, 0.9, 50 + k, rel=3.0 if last else 1.4), max(0.0, t0 - 0.3))
        sub(mus, c, t0, t1, 0.14)
        plucks(mus, c, t0 + 0.2, t1, 0.5, 0.07, 300 + 20 * k)
    return mus


# ------------------------------------------------------------------ MIX + MASTER
def vo_48k(vo_path, n):
    """the voice: high-passed, gently compressed (3:1 above -12 dBFS), resampled to 48 kHz with soxr"""
    vo_path = Path(vo_path)
    tmp = vo_path.with_name("_vo48.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(vo_path), "-af", "highpass=f=70,acompressor=threshold=0.25:ratio=3:attack=6:release=180:knee=3,aresample=48000:resampler=soxr", "-ac", "1", str(tmp)], check=True)
    x, sr = sf.read(tmp, dtype="float64")
    tmp.unlink()
    assert sr == SR
    out = np.zeros(n)
    out[: min(n, len(x))] = x[:n]
    return out


def duck_curve(vo):
    """1 where silent, ~0.5 (-6 dB) under speech; 40 ms attack, 350 ms release"""
    hop = 480
    frames = len(vo) // hop
    rms = np.sqrt(np.mean(vo[: frames * hop].reshape(frames, hop) ** 2, 1) + 1e-12)
    active = (20 * np.log10(rms) > -40).astype(float)
    g = np.ones(frames)
    level = 0.0
    for i in range(frames):
        target = active[i]
        coef = 0.4 if target > level else 0.03
        level += (target - level) * coef
        g[i] = 1 - 0.5 * level
    return np.interp(np.arange(len(vo)), np.arange(frames) * hop + hop / 2, g)


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def limit(x, ceiling, win=0.004):
    """offline look-ahead brickwall: sliding min of the needed gain over 2w, box-smoothed over w (never overshoots)"""
    from numpy.lib.stride_tricks import sliding_window_view

    w = int(win * SR)
    need = np.minimum(1.0, ceiling / np.maximum(np.max(np.abs(x), 1), 1e-9))
    gmin = sliding_window_view(np.pad(need, (w, w), mode="edge"), 2 * w + 1).min(1)
    g = np.convolve(gmin, np.ones(w) / w, "same")
    return x * np.minimum(g, need)[:, None]


def master(mix, out, target=-14.0, ceiling_db=-3.3):
    """loudness to the target with a sample-peak ceiling; true peak is checked here and again after AAC"""
    out = Path(out)
    g = 1.0
    level = None
    for _ in range(4):
        y = limit(mix * g, 10 ** (ceiling_db / 20))
        sf.write(out, y, SR, subtype="PCM_16")
        level = lufs(out)
        if abs(level - target) < 0.1:
            break
        g *= 10 ** ((target - level) / 20)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    tp = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    print(f"master: {level:.2f} LUFS, true peak {tp[-1] if tp else '?'} dBTP, gain {20 * np.log10(g):+.1f} dB -> {out.name}")



def mix_and_master(vo, mono, sfx, audio_dir, target=-14.0, ceiling_db=-3.3, music_under=15.0, dur=None):
    """Haas-widen and duck the score, set it music_under LU below the voice by measured loudness, mix voice, music and
    SFX (SFX about 7 dB under the voice), then master to the target loudness. Writes music.wav, sfx.wav, mix_raw.wav, mix.wav."""
    audio_dir = Path(audio_dir)
    dur = dur if dur is not None else len(vo) / SR
    # light stereo width for the score: a 12 ms Haas offset on the right channel, mixed in at 35%
    d = int(0.012 * SR)
    right = mono.copy()
    right[d:] = 0.65 * mono[d:] + 0.35 * mono[:-d]
    music = np.stack([mono, right], 1) * duck_curve(vo)[:, None]

    # balance by measured loudness: music `music_under` LU under the voice
    sf.write(audio_dir / "music.wav", music / (np.max(np.abs(music)) + 1e-9) * 0.5, SR, subtype="FLOAT")
    sf.write(audio_dir / "sfx.wav", sfx, SR, subtype="FLOAT")
    sf.write(audio_dir / "_vo_c.wav", vo, SR, subtype="FLOAT")
    vo_l = lufs(audio_dir / "_vo_c.wav")
    (audio_dir / "_vo_c.wav").unlink()
    mu_l = lufs(audio_dir / "music.wav")
    music_n = music / (np.max(np.abs(music)) + 1e-9) * 0.5 * 10 ** ((vo_l - music_under - mu_l) / 20)
    sf.write(audio_dir / "music.wav", music_n, SR, subtype="FLOAT")
    mix = np.stack([vo, vo], 1) * 0.92 + music_n + sfx * 0.45
    mix /= max(1.0, np.max(np.abs(mix)) / 0.95)
    sf.write(audio_dir / "mix_raw.wav", mix, SR, subtype="FLOAT")
    print(f"voice {vo_l:.1f} LUFS, music stem was {mu_l:.1f} -> {vo_l - music_under:.1f} LUFS; wrote music/sfx/mix_raw ({dur:.2f} s)")
    master(mix, audio_dir / "mix.wav", target, ceiling_db)
