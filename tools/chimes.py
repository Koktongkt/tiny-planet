#!/usr/bin/env python3
"""Make the three wind chimes of the quest card (src/audio/chimes.mp3) from plain maths: no recordings.

    python3 tools/chimes.py

Needs numpy and ffmpeg. Each note is a free metal tube (partials at 1, 2.756, 5.404 and 8.933 times the note, the high ones
gone first), two of each a hair apart so it shimmers, with a soft tick where the clapper touches, in a small airy room. One
tune in D E G A B for all three: a new story asks (it goes up and stays open), a finished part answers (it comes home to the
high D), and a finished story plays it to the end. KT picked the chimes on 2 January 2027 over a glass bell and a thumb
piano. Prints the offsets for src/audio/chimeIndex.js.
"""
import os, subprocess, tempfile, wave
import numpy as np

SR, GUARD = 44100, .1
OUT = os.path.join(os.path.dirname(__file__), '../src/audio/chimes.mp3')
MODES = [(1, 1, 1.15), (2.756, .42, .5), (5.404, .16, .2), (8.933, .05, .08)]  # times the note, how loud, seconds to fade
rng = np.random.default_rng(7)
D, E, G, A, B = 74, 76, 79, 81, 83
TUNES = {  # (second, note, how hard)
    'story_start': [(0, D, .75), (.17, G, .8), (.36, A, .9)],
    'story_part': [(0, D, .7), (.14, G, .75), (.28, A, .8), (.47, D + 12, .95), (.50, G, .35)],
    'story_end': [(0, D - 12, .6), (.02, D, .5), (.16, G, .6), (.29, A, .65), (.41, B, .7), (.55, D + 12, .85), (.78, B, .5),
                  (.95, D + 12, .6), (1.02, G + 12, .8), (1.3, G, .4), (1.62, D + 12, .28), (1.95, G + 12, .22)],
}


def tube(f):
    t = np.arange(int(3.2 * SR)) / SR
    y = np.zeros_like(t)
    for r, a, d in MODES:
        if f * r > 15000:
            continue
        for det, w in ((1, .6), (1.0016 + .0007 * r, .4)):
            y += a * w * np.sin(2 * np.pi * f * r * det * t + rng.uniform(0, 6.28)) * np.exp(-t / d)
    at, k = int(.0025 * SR), int(.018 * SR)
    y[:at] *= np.linspace(0, 1, at) ** .7
    y[:k] += .05 * np.convolve(rng.standard_normal(k) * np.exp(-np.arange(k) / (.003 * SR)), np.ones(5) / 5, 'same')
    return y


def room(x, wet=.16):
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    ir = np.convolve(np.random.default_rng(3).standard_normal(n) * np.exp(-t * 6.5), np.ones(9) / 9, 'same')
    ir[:int(.012 * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum())
    size = len(x) + n
    return np.concatenate([x, np.zeros(n)]) + wet * np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)


def play(tune):
    late = np.random.default_rng(5)
    x = np.zeros(int((max(t for t, _, _ in tune) + 3.4) * SR))
    for t, n, a in tune:
        y, i = tube(440 * 2 ** ((n - 69) / 12)) * a, int((t + late.uniform(0, .012)) * SR)
        x[i:i + len(y)] += y[:len(x) - i]
    y = room(x)
    e = np.abs(y)
    y = y[:np.nonzero(e > e.max() * .004)[0][-1]]
    fade = int(.25 * SR)
    y[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    return y * .8 / np.abs(y).max()


if __name__ == '__main__':
    parts, at = [np.zeros(int(GUARD * SR))], GUARD
    for name, tune in TUNES.items():
        y = play(tune)
        print(f'  {name}: [{round(at, 3)}, {round(len(y) / SR, 3)}],')
        parts += [y, np.zeros(int(GUARD * SR))]
        at += len(y) / SR + GUARD
    with tempfile.TemporaryDirectory() as d:
        with wave.open(d + '/c.wav', 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.concatenate(parts) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/c.wav', '-map_metadata', '-1', '-b:a', '80k', OUT], check=True)
    print(round(os.path.getsize(OUT) / 1024), 'KB')
