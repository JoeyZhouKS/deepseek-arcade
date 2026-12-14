"""Offline instruments for Big Fish. All lengths in seconds, pitches in MIDI notes."""
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import signal
import soundfile as sf

OUT = Path(__file__).resolve().parents[2] / 'public' / 'audio'
OUT.mkdir(parents=True, exist_ok=True)
RATE = 44100
TAU = 2 * np.pi


def time(length):
    return np.arange(round(length * RATE)) / RATE


def env(t, attack, decay, release=.016):
    return np.minimum(1, t / attack) * np.exp(-t / decay) * np.minimum(1, (t[-1] - t) / release)


def filt(sound, cutoff, kind='lowpass', order=2):
    return signal.sosfilt(signal.butter(order, cutoff, kind, fs=RATE, output='sos'), sound, axis=0)


def noise(t, low, high, seed):
    n = filt(np.random.default_rng(seed).standard_normal(len(t)), [low, high], 'bandpass')
    return n / n.std()


def hz(key):
    return 440 * 2 ** ((key - 69) / 12)


def sweep(t, start, end, tau):
    return TAU * (end * t + (start - end) * tau * (1 - np.exp(-t / tau)))


def room(mono, length, seed, bright=5200):
    """Stereo return, including reflections across the loop seam."""
    t = time(length)
    tails = []
    for side in (0, 1):
        ir = noise(t, 350, bright, seed + side) * env(t, .034, length / 5)
        ir[t < .017] = 0
        wet = signal.oaconvolve(mono, ir / np.linalg.norm(ir))
        wet[:len(ir) - 1] += wet[len(mono):]
        tails.append(wet[:len(mono)])
    return np.column_stack(tails)


def save(name, data):
    # Keep encoder buffers small on Windows.
    channels = 1 if data.ndim == 1 else data.shape[1]
    with sf.SoundFile(OUT / f'{name}.ogg', 'w', RATE, channels, subtype='VORBIS', compression_level=.58) as file:
        for i in range(0, len(data), 16384):
            file.write(data[i:i + 16384])


@lru_cache(maxsize=320)
def note(voice, key, length):
    t = time(length)
    f = hz(key)
    p = TAU * f * t
    if voice == 'bass':
        p += .18 * (1 - np.exp(-t * 42))
        body = np.sin(p) + .36 * np.sin(2 * p) + .19 * np.sin(3 * p)
        pluck = sum(np.sin(i * p) / i for i in range(4, 13)) * np.exp(-24 * t)
        return np.tanh(1.12 * (body + pluck)) * env(t, .004, .72, .055)
    if voice == 'reed':
        # Narrow vibrato grows on held notes. A second, darker reed beats against it.
        p += f * .0006 * np.sin(TAU * 5.1 * t) * (1 - np.exp(-t * 6)) + .6 * np.exp(-t * 45)
        a = .67 * np.sin(p) + .33 * np.sin(p * 1.003)
        a += .25 * np.sin(2 * p + .4) + .29 * np.sin(3 * p) + .095 * np.sin(5 * p)
        return (a + .025 * noise(t, 1000, 3200, key)) * env(t, .026, 1.12, .105)
    if voice == 'brass':
        bend = .025 * f * np.exp(-t * 19)
        a = sum(np.sin((p + bend) * i) * np.exp(-t * i * .9) / i ** .86 for i in range(1, 11))
        b = sum(np.sin((p * .995 + bend) * i) / i for i in range(1, 6))
        return (.6 * a + .42 * b) * env(t, .034, 1.7, .11)
    if voice == 'pad':
        a = np.zeros(len(t))
        for i, detune in enumerate((.994, 1, 1.005)):
            ph = p * detune + i * .83 + .28 * np.sin(TAU * (.28 + .12 * i) * t)
            a += np.sin(ph) + .32 * np.sin(2 * ph) + .18 * np.cos(3 * ph) + .095 * np.sin(5 * ph)
        return a * .49 * env(t, .29, 4.6, .56)
    if voice == 'nylon':
        # The upper partials of a plucked string damp faster than the fundamental.
        a = sum(np.sin(i * p * (1 + i * i * .000012)) * np.sin(i * .81)
                * np.exp(-t * i * 1.53) / i ** .93 for i in range(1, 14))
        return (a + .088 * noise(t, 560, 4100, key) * np.exp(-95 * t)) * env(t, .003, 3, .095)
    if voice == 'mallet':
        a = np.sin(p) + .35 * np.sin(3.995 * p) * np.exp(-t * 12) + .13 * np.sin(6.12 * p) * np.exp(-t * 27)
        return a * env(t, .002, .196, .044)
    if voice == 'glass':
        a = np.sin(p + .68 * np.sin(p * 2.004) * np.exp(-t * 8)) + .22 * np.sin(p * 3.008)
        return a * env(t, .006, .39, .16)
    if voice == 'keys':
        mod = .49 * np.sin(p * 2.001) * np.exp(-t * 3) + .155 * np.sin(7 * p) * np.exp(-t * 15)
        a = np.sin(p + mod) + .22 * np.sin(2.002 * p) * np.exp(-t * 2)
        return a * (.86 + .095 * np.sin(24 * t)) * env(t, .005, .87, .18)
    raise ValueError(voice)


@lru_cache
def drum(kind, seed):
    if kind == 'kick':
        t = time(.46)
        p = sweep(t, 160, 49, .032) - 2.3 * np.exp(-640 * t)
        a = np.sin(p) + .14 * np.sin(2 * p) + .25 * noise(t, 600, 4300, seed) * np.exp(-450 * t)
        return np.tanh(1.68 * a) * env(t, .001, .112, .06)
    if kind in ('snare', 'rim'):
        t = time(.32)
        n = noise(t, 1200, 8600, seed)
        body = np.sin(sweep(t, 310, 177, .009)) + .265 * np.sin(TAU * 351 * t)
        if kind == 'rim':
            wood = np.sin(TAU * 472 * t) + .42 * np.sin(TAU * 1306 * t)
            return (wood + .51 * n) * env(t, .001, .022)
        wires = n * (.62 + .5 * (np.cos(485 * t) > .66) * np.exp(-46 * t))
        return np.tanh(wires + body * np.exp(-t * 15)) * env(t, .0015, .086)
    t = time(.75)
    n = noise(t, 5800, 12500, seed) + .22 * noise(t, 3300, 8200, seed + 19)
    return n * env(t, .009 if kind == 'shake' else .001, {'hat': .024, 'shake': .041, 'open': .131}[kind])
