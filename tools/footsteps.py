#!/usr/bin/env python3
"""Build her footstep sprite (src/audio/steps/footsteps.mp3) from KT's three field recordings.

    python3 tools/footsteps.py GRASS.mp3 PAVEMENT.mp3 HOUSE_FLOOR.mp3

Needs ffmpeg and numpy. The recordings are continuous walks (grass ~0.33 s a step, pavement ~0.5 s with a heel then
toe, house floor ~0.55 s heavy boots with a soft creak 0.2 s after each strike), so they can't be looped under her
walk: their cadence never matches hers. Instead this cuts single, clean steps out of them (picked by hand from an onset
scan: isolated, high signal-to-noise, no overlapping scuff) and lays them out one per 0.5 s slot. The game plays one
slice per footfall, timed from her stride phase (src/audio/hooks.js), so the sound follows her cadence at any speed.

Per surface clean-up (see FILTERS): grass loses the wind rumble below 150 Hz and the hiss floor (FFT denoise); the
pavement loses its low handling noise; the house floor (an adult in boots) loses some of its boom so it suits a small
girl in soft shoes. The game also pitches each surface up a little at playback (STEP_SPRITE in src/audio/steps.js).
"""
import subprocess, sys, json
import numpy as np

SR = 32000            # sprite rate: the grass crunch lives up to ~10 kHz
SLOT = 0.5            # seconds per slice slot in the sprite
ORDER = ['grass', 'stone', 'wood']
FILTERS = {
    'grass': 'highpass=f=150:poles=2,highpass=f=150:poles=2,afftdn=nr=14:nf=-62,lowpass=f=12000',
    'stone': 'highpass=f=120:poles=2,afftdn=nr=8:nf=-52',
    'wood': 'highpass=f=110:poles=2,highpass=f=90:poles=2,equalizer=f=220:t=q:w=1.2:g=-5,treble=g=2:f=3000',
}
# onset times (s) of the steps to keep, from the scan; each is isolated from its neighbours
PICK = {
    'grass': [0.816, 1.890, 3.244, 5.893, 7.234, 10.987],
    'stone': [1.447, 2.000, 2.538, 3.583, 4.108, 6.194],   # the walk turns into a shuffle after ~6.9 s: not used
    'wood': [0.900, 1.457, 2.019, 4.207, 5.829, 6.917],
}
LEN = {'grass': 0.22, 'stone': 0.24, 'wood': 0.19}       # wood stops before the toe creak at +0.2 s


def load(path, flt):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-af', flt, '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def cut(x, t, length):
    # the strike's energy onset: 2 ms RMS frames from 30 ms before the scanned time to 150 ms after; the first frame above
    # a quarter of the loudest (grass is a spread crunch, not one click, so a sample-peak threshold catches stray grains)
    h = int(0.002 * SR); a = int((t - 0.03) * SR); w = x[a:a + int(0.18 * SR)]
    r = np.sqrt((w[:len(w) // h * h].reshape(-1, h) ** 2).mean(1)); on = a + int(np.argmax(r > 0.25 * r.max())) * h
    s = on - int(0.004 * SR); n = int(length * SR)
    y = x[s:s + n].astype(np.float64)
    fi = int(0.002 * SR); y[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
    fo = int(n * 0.45); y[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
    return y


def main(paths):
    slices, table, slot = [], {}, 0
    for name, path in zip(ORDER, paths):
        x = load(path, FILTERS[name])
        ys = [cut(x, t, LEN[name]) for t in PICK[name]]
        lv = np.array([np.sqrt((y[:int(0.12 * SR)] ** 2).mean()) for y in ys]); ref = np.exp(np.log(lv).mean())
        ys = [y * (ref / l) ** 0.7 for y, l in zip(ys, lv)]           # pull loudness 70% toward the mean, keep some variety
        pk = max(np.abs(y).max() for y in ys); ys = [y * 0.89 / pk for y in ys]
        table[name] = {'first': slot, 'n': len(ys), 'len': LEN[name]}
        slices += ys; slot += len(ys)
    out = np.zeros(int(SLOT * SR * slot + 0.3 * SR))
    for i, y in enumerate(slices):
        a = int((i * SLOT + 0.05) * SR); out[a:a + len(y)] += y   # 50 ms lead-in per slot; the game finds the exact onset
    pcm = (np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()
    dst = 'src/audio/steps/footsteps.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', dst],
                   input=pcm, check=True)
    print(json.dumps({'slot': SLOT, 'lead': 0.05, **table}))


if __name__ == '__main__':
    if len(sys.argv) != 4: sys.exit(__doc__)
    main(sys.argv[1:])
