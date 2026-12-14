"""Whaleback reveal, twelve bars at 120 bpm. Run with python tools/audio/whaleback.py."""
import numpy as np
from synth import RATE, TAU, drum, noise, note, room, save, time


def score():
    launch = 16  # studio 4s, editor 6s, headset 2s, starting grid 4s
    t = time(launch + 8)
    mix = np.zeros_like(t)

    def play(at, wave, gain):
        i = round(at * RATE)
        dest = mix[i:i+len(wave)]
        dest += wave[:len(dest)] * gain

    # Sparse studio keys, a climbing arpeggio during the build, then the starting grid.
    roots = [38, 34, 29, 36, 34, 38, 36, 34, 38, 34, 29, 36]
    for bar, root in enumerate(roots):
        minor = root == 38
        chord = [root + n for n in (12, 15 if minor else 16, 19, 26)]
        for key in chord:
            play(bar * 2, note('pad', key + 12, 2.6), .081)
        play(bar * 2, note('bass', root, 1.8), .24)
        for i, degree in enumerate([0, 2, 1, 3, 2, 1, 3, 2]):
            at = bar * 2 + i / 4
            if bar < 2 and i % 3:
                continue
            play(at, note('keys' if bar < 2 else 'glass', chord[degree] + 12, .79), .115)
            if bar >= launch // 2:
                play(at, note('bass', root + 12 * (i % 2), .22), .26)
                play(at, drum('hat' if i % 2 == 0 else 'open', 17 + i), .067)
                if i % 2 == 0:
                    play(at, drum('kick', 21), .58)
                if i % 4 == 2:
                    play(at, drum('snare', 22), .22)
        if bar == launch // 2 - 1:
            for i in range(12):
                play(launch - 1.6 + i * .125, drum('rim', i), .04 + i * .009)

    # Short key clusters for the six lines, followed by the headset waking up.
    kt = time(.045)
    for row, end in enumerate([.85, 1.72, 2.6, 3.5, 4.3, 5.12]):
        for i in range(8):
            key = noise(kt, 900, 5100, row * 8 + i) * np.exp(-kt * 165)
            play(4 + end - .63 + i * .088 + .012 * np.sin(i * 4), key, .045)
    for i, pitch in enumerate([62, 69, 74]):
        play(11.7 + i * .15, note('glass', pitch, 1.1), .16)

    # Engine spool and stereo flybys match the three closest passes.
    throttle = np.clip((t - launch + .4) / 1.35, 0, 1)
    motor = TAU * np.cumsum(39 + 68 * throttle + 7 * np.sin(4 * t)) / RATE
    mix += .065 * throttle * (np.sin(motor) + .4 * np.sin(4 * motor))
    mix += noise(t, 240, 4600, 88) * (.06 * np.exp(-((t - launch) / .65)**2) + .012 * throttle)
    stereo = np.column_stack([mix, mix]) + .17 * room(mix, .9, 51)
    for at, pan in [(3.25, .12), (4.45, .85), (6.1, .78)]:
        offset = t - launch - at
        pitch = TAU * np.cumsum(280 - 122 * np.tanh(offset * 11)) / RATE
        whoosh = (.12 * np.sin(pitch) + .09 * noise(t, 110, 2100, int(at))) * np.exp(-(offset / .25)**2)
        stereo += whoosh[:, None] * np.array([1 - pan, pan])
    save('whaleback', .78 * np.tanh(stereo) * np.clip((launch + 8 - t) / .6, 0, 1)[:, None])


if __name__ == '__main__':
    score()
