"""Score for the 3D story sample: almost nothing (story-short-3d: one narrator, very quiet music, SFX carry the
action). A low drone under the whole story and one warm chord for the payoff, mixed 22 LU under the voice.

    python skills/explainer-studio/scripts/synth_audio.py --timeline src/data/samples/story3d.json \
        --audio-dir public/audio/samples/story3d --vo public/audio/samples/vo.wav --score docs/style-samples/score-story3d.py \
        --music-under 22
"""
import numpy as np


def build_music(k, tl, n):
    Q = tl["cues"]
    DUR = tl["duration"]
    mus = np.zeros(n)
    k.place(mus, k.pad("drone", 0.0, Q["you.first"], 2.6, 0.8, 90, rel=1.6), 0.0)
    k.place(mus, k.pad("I", Q["you.first"], DUR - 1.0, 1.8, 0.7, 91, rel=2.5), Q["you.first"] - 0.3)
    k.sub(mus, "I", Q["you.first"], DUR - 1.2, 0.1)
    return mus
