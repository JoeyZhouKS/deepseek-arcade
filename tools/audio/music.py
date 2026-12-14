"""Render the looping stereo music. Run without arguments to rebuild every track."""
import sys

import numpy as np

from score import songs
from synth import RATE, drum, env, filt, noise, note, room, save, time

pitches = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6,
           'G': 7, 'G#': 8, 'A': 9, 'Bb': 10, 'B': 11}
intervals = {'maj': (4, 7, 11, 14), '6': (4, 7, 9, 14), '7': (4, 7, 10, 12),
             '9': (4, 7, 10, 14), 'm7': (3, 7, 10, 12), 'm9': (3, 7, 10, 14)}


def harmony(symbol):
    i = 2 if symbol[1] == 'b' else 1
    root = pitches[symbol[:i]]
    keys = sorted(53 + (root + interval - 53) % 12 for interval in intervals[symbol[i:]])
    if keys[1] - keys[0] < 3:
        keys = keys[1:] + [keys[0] + 12]
    return 31 + (root - 31) % 12, keys


# Sixteenth-note slots. Each bass entry specifies onset, fret offset and length.
rhythms = {
    'coast': ([0, 7, 10], [4, 12], [0, 6, 11], [(0, 0, 6), (7, 7, 3), (10, 12, 4)]),
    'funk': ([0, 6, 10, 15], [4, 12], [0, 3, 7, 10, 14], [(0, 0, 3), (3, 12, 2), (6, 0, 3), (10, 7, 2), (12, 12, 2)]),
    'house': ([0, 4, 8, 12], [4, 12], [2, 6, 10, 14], [(0, 0, 3), (3, 12, 1), (6, 7, 2), (8, 0, 3), (13, 12, 2)]),
    'break': ([0, 3, 9, 10], [4, 12], [0, 7, 10], [(0, 0, 6), (7, 12, 2), (9, 0, 3), (13, 7, 3)]),
    'drive': ([0, 3, 6, 8, 11], [4, 12], [0, 6, 8, 11], [(i, 12 if i in (6, 14) else 0, 1.8) for i in range(0, 16, 2)]),
    'rise': ([0, 6, 8, 14], [4, 12], [0, 6, 12], [(0, 0, 7), (8, 0, 4), (12, 7, 3)]),
    'drone': ([], [], [], [(0, 0, 16)]),
}


def render(name):
    score = songs[name]
    style = score.groove
    soft = name in ('title', 'story', 'blackout')
    beat = 60 / score.bpm
    chords = score.chords.split()
    if not soft:
        chords += chords[:8]
    length = len(chords) * 4 * beat
    n = round(RATE * length)
    kit, bass, band, lead = (np.zeros((n, 2)) for _ in range(4))
    rand = np.random.default_rng(12)
    duck = np.ones(n)

    def add(bus, at, sound, gain, pan=0):
        start = round(at * beat * RATE) % n
        stereo = (sound * gain)[:, None] * np.sqrt([1 - pan, 1 + pan])
        split = min(n - start, len(sound))
        bus[start:start + split] += stereo[:split]
        bus[:len(sound) - split] += stereo[split:]

    def play(bus, at, inst, key, beats, gain, pan=0):
        tail = {'pad': .45, 'bass': .028, 'keys': .18, 'nylon': .13}.get(inst, .08)
        add(bus, at, note(inst, key, round(beat * beats + tail, 3)), gain, pan)

    def perc(at, kind, gain, pan=0):
        add(kit, at, drum(kind, rand.integers(6)), gain * rand.uniform(.91, 1.06), pan)

    kicks, snares, stabs, line = rhythms[style]
    motif = score.melody.split('|')
    for bar, symbol in enumerate(chords):
        base = bar * 4
        root, keys = harmony(symbol)
        bridge = 8 <= bar < 16
        end = bar % 8 == 7
        lift = bar >= 16 or (name == 'rescue' and bar >= 4)
        drop = (bar in (8, 9) and not soft) or (bar < 4 and (soft or name == 'rescue'))
        swing = .048 if style in ('coast', 'funk') else .012

        def slot(i):
            return base + i / 4 + swing * (i % 2)

        # Warm, slowly opening chords under the rhythm section.
        for j, key in enumerate(keys):
            play(band, base + j * .019, 'pad', key, 4, .046 if style != 'drone' else .084, (-.65, .56, -.28, .28)[j])
        for i, fret, duration in line:
            if drop and i != 0:
                continue
            play(bass, slot(i), 'bass', root + fret, 3.6 if drop else duration / 4,
                 (.169 if soft else .234) * (1 if not fret else .76))
        if style in ('funk', 'break') and bar % 2 and not drop:
            target = harmony(chords[(bar + 1) % len(chords)])[0]
            play(bass, slot(15), 'bass', target - 1, .21, .128)
        for i in stabs:
            if drop and i:
                continue
            if end and i > 8:
                continue
            instrument = 'nylon' if style == 'funk' and i else 'keys'
            for j, key in enumerate(keys):
                duration = 2.7 if drop else (.94 if i == 0 else .30)
                play(band, slot(i) + j * .009, instrument, key, duration, .087 if not i else .058, -.31 + .18 * j)
        if not drop and style != 'drone':
            drum_gain = .56 if soft else 1
            for i in kicks:
                if (end and i > 9) or (i == 15 and bar % 2 == 0):
                    continue
                perc(slot(i), 'kick', .56 * drum_gain)
                pulse = 1 - (.35 if style == 'house' else .21) * np.exp(-time(.235) * 16)
                offset = round(slot(i) * beat * RATE)
                duck[offset:offset + len(pulse)] *= pulse[:n - offset]
            for i in snares:
                perc(slot(i) + .014, 'rim' if style == 'coast' else 'snare', drum_gain * .36, .065)
            for i in range(0, 16, 2):
                accent = i % 4 == 2
                kind = 'open' if accent and (style == 'house' or i == 14) else 'hat'
                perc(slot(i) + rand.uniform(0, .012), kind, (.038 if accent else .024) * drum_gain, -.32)
                if lift or style in ('break', 'funk'):
                    perc(slot(i + 1), 'shake', .016 * drum_gain, .46)
            if end or (style == 'break' and bar % 2):
                for i in ([10, 13, 14, 15] if end else [7, 11, 15]):
                    perc(slot(i), 'snare', (.17 if i == 14 else .084) * drum_gain, .18)
            if bar % 8 == 0:
                t = time(1.3)
                add(kit, base, noise(t, 4800, 11200, bar) * env(t, .01, .29), .048 * drum_gain, .25)

        # The bridge answers the main tune with a different instrument and register.
        if bridge:
            answers = (
                [(0, 0, 5), (6, 1, 2), (8, 3, 5), (14, 2, 2)],
                [(0, 1, 6), (8, 0, 3), (11, 1, 3)],
                [(2, 1, 3), (6, 2, 2), (8, 3, 3), (11, 2, 3), (14, 1, 2)],
                [(0, 0, 8)],
            )
            for pos, j, duration in answers[bar % 4]:
                pitch = keys[j] + (12 if bar >= 12 else 0)
                play(lead, slot(pos), score.counter, pitch, duration * .23, .16 if pos % 2 == 0 else .125, .16)
        else:
            line_notes = motif[bar % 8].split()
            assert len(line_notes) == 8, (name, bar)
            for i, token in enumerate(line_notes):
                if token in ('.', '-'):
                    continue
                duration = 1
                while i + duration < 8 and line_notes[i + duration] == '-':
                    duration += 1
                pitch = pitches[token[:-1]] + 12 * (int(token[-1]) + 1)
                amp = {'nylon': .245, 'glass': .127, 'mallet': .186, 'brass': .204}.get(score.lead, .164)
                play(lead, base + i / 2 + .014, score.lead, pitch, duration * .46, amp * rand.uniform(.84, 1.04), .07)
                if lift and duration > 1 and name != 'rescue':
                    play(lead, base + i / 2, 'keys', pitch - 12, duration * .43, .089, -.3)

        if (lift or style in ('house', 'drive', 'rise')) and not drop:
            for i, j in enumerate((0, 2, 1, 3, 2, 1, 3, 2)):
                play(band, base + i / 2, 'glass' if style == 'house' else 'nylon',
                     keys[j] + 12, .34, .048, .48 if i % 2 else -.44)

    # Delay taps, stereo room and compressor envelopes wrap back into bar one.
    for delay, gain in ((.75, .182), (1.5, .10), (2.25, .052)):
        band += np.roll(lead[:, ::-1], round(beat * RATE * delay), axis=0) * gain
    band += room((lead + band * .61 + kit * .18).mean(axis=1), 2 if soft else 1.34, 91) * (.38 if soft else .225)
    if soft or name == 'port':
        t = time(length)
        for side in (0, 1):
            wash = noise(t, 220, 2600, 42 + side) * np.sin(np.pi * t * 6 / length) ** 4
            band[:, side] += wash * (.009 if soft else .004)
    mix = kit + lead + (band + bass) * duck[:, None]
    mix = np.tanh(mix * 1.42)
    # Match perceived energy without driving the peaks into clipping.
    rms = np.mean(filt(mix, 70, 'highpass') ** 2) ** .5
    target = .063 if name == 'blackout' else .092 if soft else .111
    mix *= min(.83 / abs(mix).max(), target / rms)
    save(name, mix)
    print(f'{name} {length:.2f}s peak {abs(mix).max():.3f}', flush=True)


if __name__ == '__main__':
    for track in sys.argv[1:] or songs:
        render(track)
