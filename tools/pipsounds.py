#!/usr/bin/env python3
"""Build Pip's voice sprite (src/audio/pip/pip.mp3) from KT's three dog recordings.

    python3 tools/pipsounds.py WOOF.mp3 PANT_3.mp3 PANT_4.mp3

Needs ffmpeg and numpy. The sources:
  WOOF    'dog woof gentle and ...': three soft, low woofs (0.0, 0.65, 1.15 s). The file starts on a click, so the first
          slice gets a short fade-in.
  PANT_3  'Happy dog panting and ...': soft panting with two bright, happy barks (3.05, 5.75 s).
  PANT_4  the same, with five barks (4.09 .. 7.19 s) and the cleanest run of panting (0.15 .. 3.95 s).
The sprite holds the three gentle woofs, the seven happy barks (one per 0.5 s slot, 50 ms lead-in each; the game
finds each slice's exact onset) and then one seamless panting loop. The panting is about 35 dB below the barks in the
recordings, so it is normalised separately and src/audio/pip.js sets its playback level.
"""
import subprocess, sys, json
import numpy as np

SR = 32000
SLOT = 0.5
FLT = 'highpass=f=110:poles=2,afftdn=nr=6:nf=-70'
# (source index, onset s, slice length s)
WOOF = [(0, 0.000, 0.42), (0, 0.650, 0.42), (0, 1.150, 0.40)]
BARK = [(1, 3.050, 0.32), (1, 5.745, 0.30), (2, 4.090, 0.30), (2, 4.920, 0.30), (2, 6.270, 0.30), (2, 6.780, 0.30), (2, 7.190, 0.30)]
PANT = (2, 0.2, 3.8)    # the panting loop: no barks in it
XF = 0.06                # loop crossfade (s)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-af', FLT, '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def cut(x, t, length):
    h = int(0.002 * SR); a = max(0, int((t - 0.03) * SR)); w = x[a:a + int(0.15 * SR)]
    r = np.sqrt((w[:len(w) // h * h].reshape(-1, h) ** 2).mean(1)); on = a + int(np.argmax(r > 0.2 * r.max())) * h
    s = max(0, on - int(0.004 * SR)); n = int(length * SR); y = x[s:s + n].copy()
    fi = int(0.004 * SR); y[:fi] *= 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fi))
    fo = int(n * 0.4); y[-fo:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, fo))
    return y


def quiet(x, t, span=0.12):
    """the quietest 10 ms point within +-span of t (a gap between two breaths)"""
    h = int(0.01 * SR); a = int((t - span) * SR); w = x[a:a + int(2 * span * SR)]
    r = np.sqrt((w[:len(w) // h * h].reshape(-1, h) ** 2).mean(1)); return a + int(np.argmin(r)) * h + h // 2


def loop(x, t0, t1):
    a, b = quiet(x, t0), quiet(x, t1); f = int(XF * SR); y = x[a:b].copy()
    # equal-power crossfade of the tail into the head, then drop the tail: the end flows into the start
    k = np.linspace(0, np.pi / 2, f); y[:f] = y[:f] * np.sin(k) + y[-f:] * np.cos(k); return y[:-f]


def norm_group(ys, peak):
    lv = np.array([np.sqrt((y[:int(0.15 * SR)] ** 2).mean()) for y in ys]); ref = np.exp(np.log(lv).mean())
    ys = [y * (ref / l) ** 0.6 for y, l in zip(ys, lv)]      # pull loudness 60% toward the mean, keep some variety
    pk = max(np.abs(y).max() for y in ys); return [y * peak / pk for y in ys]


def main(paths):
    src = [load(p) for p in paths]
    woof = norm_group([cut(src[i], t, n) for i, t, n in WOOF], 0.89)
    bark = norm_group([cut(src[i], t, n) for i, t, n in BARK], 0.89)
    pant = loop(src[PANT[0]], PANT[1], PANT[2]); pant *= 0.6 / np.abs(pant).max()
    slices = woof + bark; pant_at = len(slices) * SLOT + 0.05
    out = np.zeros(int((pant_at + len(pant) / SR + 0.3) * SR))
    for i, y in enumerate(slices):
        a = int((i * SLOT + 0.05) * SR); out[a:a + len(y)] += y
    a = int(pant_at * SR); out[a:a + len(pant)] += pant
    pcm = (np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()
    dst = 'src/audio/pip/pip.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '4', dst],
                   input=pcm, check=True)
    print(json.dumps({'slot': SLOT, 'woof': {'first': 0, 'n': len(woof)}, 'bark': {'first': len(woof), 'n': len(bark)},
                      'pant': {'at': round(pant_at, 4), 'len': round(len(pant) / SR, 4)}}))


if __name__ == '__main__':
    if len(sys.argv) != 4: sys.exit(__doc__)
    main(sys.argv[1:])
