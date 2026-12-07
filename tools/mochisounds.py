#!/usr/bin/env python3
"""Build Mochi's voice sprite (src/audio/mochi/mochi.mp3) from KT's four cat recordings.

    python3 tools/mochisounds.py MEOW_1.mp3 MEOW_2.mp3 PLAYFUL.mp3 PURR.mp3

Needs ffmpeg and numpy. The sources:
  MEOW_1   'cat meow 1': one long, clear meow (0.16 .. 1.14 s).
  MEOW_2   'cat meow 2': a shorter meow (0.08 .. 0.76 s).
  PLAYFUL  'Playful cat meowing 2': one bright meow (3.40 s) and a run of soft little mews and trills between it.
  PURR     'cat purr 1': five seconds of purring; the steadiest stretch (0.55 .. 3.2 s) becomes the loop.
The sprite holds three meows (one per 1.1 s slot), six soft mews (one per 0.6 s slot after them; all slots start with a
50 ms lead-in and the game finds each slice's exact onset) and then one seamless purr loop. The mews are ~12 dB below
the meows in the recording, so each group is normalised on its own and src/audio/mochi.js sets their levels.
"""
import subprocess, sys, json
import numpy as np

SR = 32000
MEOW_SLOT, MEW_SLOT = 1.1, 0.6
FLT = 'highpass=f=150:poles=2,afftdn=nr=8:nf=-60'
# (source index, onset s, slice length s)
MEOW = [(0, 0.16, 1.0), (1, 0.08, 0.72), (2, 3.40, 0.64)]
MEW = [(2, 1.72, 0.46), (2, 2.36, 0.34), (2, 2.86, 0.28), (2, 5.62, 0.34), (2, 6.02, 0.48), (2, 7.22, 0.42)]
PURR = (3, 0.55, 3.2)
XF = 0.12                # loop crossfade (s)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-af', FLT, '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def cut(x, t, length):
    h = int(0.002 * SR); a = max(0, int((t - 0.04) * SR)); w = x[a:a + int(0.2 * SR)]
    r = np.sqrt((w[:len(w) // h * h].reshape(-1, h) ** 2).mean(1)); on = a + int(np.argmax(r > 0.2 * r.max())) * h
    s = max(0, on - int(0.006 * SR)); n = int(length * SR); y = x[s:s + n].copy()
    fi = int(0.006 * SR); y[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
    fo = int(n * 0.3); y[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
    return y


def loop(x, t0, t1):
    a, b = int(t0 * SR), int(t1 * SR); f = int(XF * SR); y = x[a:b].copy()
    k = np.linspace(0, np.pi / 2, f); y[:f] = y[:f] * np.sin(k) + y[-f:] * np.cos(k); return y[:-f]


def norm_group(ys, peak):
    lv = np.array([np.sqrt((y[:int(0.25 * SR)] ** 2).mean()) for y in ys]); ref = np.exp(np.log(lv).mean())
    ys = [y * (ref / l) ** 0.6 for y, l in zip(ys, lv)]      # pull loudness 60% toward the mean, keep some variety
    pk = max(np.abs(y).max() for y in ys); return [y * peak / pk for y in ys]


def main(paths):
    src = [load(p) for p in paths]
    meow = norm_group([cut(src[i], t, n) for i, t, n in MEOW], 0.89)
    mew = norm_group([cut(src[i], t, n) for i, t, n in MEW], 0.89)
    purr = loop(src[PURR[0]], PURR[1], PURR[2]); purr *= 0.7 / np.abs(purr).max()
    mew_at = len(meow) * MEOW_SLOT
    purr_at = mew_at + len(mew) * MEW_SLOT + 0.05
    out = np.zeros(int((purr_at + len(purr) / SR + 0.3) * SR))
    for i, y in enumerate(meow):
        a = int((i * MEOW_SLOT + 0.05) * SR); out[a:a + len(y)] += y
    for i, y in enumerate(mew):
        a = int((mew_at + i * MEW_SLOT + 0.05) * SR); out[a:a + len(y)] += y
    a = int(purr_at * SR); out[a:a + len(purr)] += purr
    pcm = (np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()
    dst = 'src/audio/mochi/mochi.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', dst],
                   input=pcm, check=True)
    print(json.dumps({'meow': {'at': 0, 'slot': MEOW_SLOT, 'n': len(meow)}, 'mew': {'at': round(mew_at, 4), 'slot': MEW_SLOT, 'n': len(mew)},
                      'purr': {'at': round(purr_at, 4), 'len': round(len(purr) / SR, 4)}}))


if __name__ == '__main__':
    if len(sys.argv) != 5: sys.exit(__doc__)
    main(sys.argv[1:])
