"""Build a single sound sprite and its sample-accurate cue sheet."""
import json

import numpy as np
from synth import OUT, RATE, TAU, env, filt, noise, note, room, save, sweep, time

bank = []
cues = {}
rng = np.random.default_rng(241)


def wind(length, band, peak, decay):
    t = time(length)
    return noise(t, *band, rng.integers(100000)) * env(t, peak, decay, .035)


def glide(length, start, end, attack, decay, bend):
    t = time(length)
    p = sweep(t, start, end, bend)
    return (np.sin(p) + .21 * np.sin(2.01 * p)) * env(t, attack, decay)


def put(mix, start, sound, volume, pan=0):
    i = round(start * RATE)
    length = min(len(sound), len(mix) - i)
    mix[i:i + length] += sound[:length, None] * volume * np.sqrt([1 - pan, 1 + pan])


def sparkles(mix, at, length, count, pitch, level):
    for pos in sorted(rng.uniform(0, length, count)):
        f = pitch * rng.uniform(.62, 1.5) * (1 + pos / length)
        bubble = glide(.099, f * .7, f * 1.15, .004, .023, .018)
        put(mix, at + pos, bubble, level * rng.uniform(.44, 1), rng.uniform(-.7, .7))


def blank(length):
    return np.zeros((round(length * RATE), 2))


def finish(name, mix, peak, wet=.12):
    dry = np.tanh(filt(mix, 42, 'highpass'))
    reverb = room(np.pad(dry.mean(axis=1), (0, RATE // 2)), .43, 212)
    mix = np.pad(dry, ((0, RATE // 2), (0, 0))) + wet * reverb
    mix = filt(mix, 9800)
    mix *= peak / abs(mix).max()
    end = np.flatnonzero(abs(mix).max(axis=1) > .00065)[-1] + 480
    mix = mix[:end]
    mix[-480:] *= np.linspace(1, 0, 480)[:, None]
    bank.append(blank(.06))
    cues[name] = [round(sum(map(len, bank)) / RATE, 6), round(len(mix) / RATE, 6)]
    bank.append(mix)


def swish(name, duration, band, peak):
    x = blank(duration)
    put(x, 0, wind(duration, band, duration * .49, duration * .27), 1, -.31)
    put(x, duration * .18, wind(duration * .82, (850, 4200), duration * .29, duration * .19), .42, .41)
    put(x, .01, glide(duration, 269, 69, duration * .48, duration * .32, duration * .36), 1.4)
    finish(name, x, peak)


def impact(name, weight, peak):
    x = blank(.66)
    put(x, 0, glide(.39, 237 / weight, 84 / weight, .0018, .073 * weight, .018), .94)
    put(x, .012, glide(.48, 115, 51, .004, .109 * weight, .054), .74 * weight)
    put(x, 0, wind(.17, (830, 7600), .001, .018), .36)
    put(x, .002, wind(.29, (250, 1620), .002, .047 * weight), .46)
    for pos in (.018, .032, .058):
        put(x, pos, wind(.1, (1250, 5000), .001, .012), .12, rng.uniform(-.55, .55))
    if weight > 1:
        put(x, .06, wind(.48, (72, 480), .015, .117), .34)
        put(x, .088, glide(.22, 188, 68, .012, .049, .034), .32)
    finish(name, x, peak, .16)


def tune(name, notes, gap, sustain, peak, instrument='glass', wet=.22):
    x = blank(len(notes) * gap + sustain)
    for i, key in enumerate(notes):
        t = i * gap
        put(x, t, note(instrument, key, sustain), .49 if i == len(notes) - 1 else .4, .35 * np.sin(i * 4))
        put(x, t, note('nylon', key - 12, sustain), .36)
    finish(name, x, peak, wet)


def combat():
    swish('swing', .21, (360, 1420), .253)
    swish('heavy-swing', .29, (185, 1150), .316)
    swish('charge', .43, (129, 825), .30)
    impact('hit', .9, .56)
    impact('heavy-hit', 1.44, .68)
    impact('land', 1.78, .5)

    x = blank(.57)
    put(x, 0, wind(.34, (460, 4850), .001, .043), .39)
    for i in (0, 1, 2):
        put(x, i * .009, glide(.52, 292 + 19 * i, 71 + 6 * i, .006, .114, .098), .52)
    put(x, .02, wind(.41, (97, 390), .007, .102), .38)
    finish('hurt', x, .55)

    x = blank(.32)
    put(x, 0, glide(.25, 752, 137, .003, .073, .04), .5)
    put(x, 0, wind(.32, (675, 3300), .003, .068), .17)
    put(x, .012, glide(.18, 324, 69, .002, .064, .06), .65)
    finish('spit', x, .29)

    x = blank(.48)
    for i, key in enumerate((74, 79)):
        put(x, i * .091, note('mallet', key, .21), .55)
        put(x, i * .091, note('glass', key - 12, .23), .215)
    finish('warning', x, .181)

    x = blank(.48)
    put(x, 0, wind(.3, (140, 970), .02, .088), .45)
    put(x, 0, glide(.39, 165, 79, .007, .109, .035), .58)
    put(x, .038, wind(.26, (1500, 6800), .003, .027), .3)
    put(x, .153, note('keys', 62, .29), .36)
    put(x, .224, note('glass', 69, .21), .23)
    finish('gate', x, .355)


def water():
    x = blank(.68)
    put(x, 0, wind(.46, (410, 2800), .089, .101), .34)
    put(x, 0, glide(.34, 112, 425, .078, .065, .18), .71)
    sparkles(x, .047, .42, 17, 478, .142)
    finish('leap', x, .314, .21)

    x = blank(1.52)
    t = time(1.52)
    u = t / 1.52
    for side in (-1, 1):
        for j, (lo, hi) in enumerate(((670, 2950), (204, 1173), (75, 520))):
            swell = np.sin(np.pi * u) ** .66 * np.exp(-12 * (u - (.26 + .28 * j)) ** 2)
            swirl = 1 + .32 * np.cos(TAU * (2 + u) * t + side)
            put(x, 0, noise(t, lo, hi, j + side * 7 + 20) * swell * swirl, .081, side * .72)
    put(x, 0, glide(1.5, 195, 55, 1.2, 1.1, .64), .94)
    for j in range(19):
        start = (j / 19) ** .65
        pitch = 980 - 740 * start
        sparkles(x, start * 1.33, .074, 2, pitch, .092)
    put(x, 1.32, glide(.195, 268, 64, .034, .059, .056), .5)
    finish('distill-suction', x, .36, .06)

    x = blank(.98)
    put(x, .01, wind(.55, (122, 1300), .14, .149), .21)
    put(x, .016, glide(.75, 182, 39, .055, .211, .16), .61)
    for pos in (0, .078, .103, .152):
        put(x, pos, wind(.083, (700, 6600), .001, .014), .22)
    finish('power-cut', x, .465, .26)

    x = blank(.79)
    for pos, amp in ((0, .4), (.158, .19)):
        for freq in (716, 1215, 1919, 3320):
            t = time(.56)
            put(x, pos, np.sin(TAU * freq * t) * env(t, .001, 109 / freq), amp)
        put(x, pos, wind(.1, (500, 5300), .001, .013), .34)
    finish('bowl', x, .204, .27)


def rewards():
    x = blank(.16)
    put(x, 0, wind(.09, (1100, 5310), .001, .012), .21)
    put(x, 0, glide(.12, 658, 273, .001, .014, .012), .62)
    put(x, .031, note('mallet', 69, .115), .226)
    finish('click', x, .242)

    tune('card', [79, 86], .054, .21, .202)
    tune('b300', [62, 69, 74, 78, 81], .032, .49, .26)
    tune('sample', [69, 76, 81], .075, .45, .262)
    tune('school', [76, 79], .109, .41, .211)
    tune('family', [60, 67, 71], .086, .53, .161, 'keys')
    tune('news', [62, 69, 74, 71], .089, .302, .249, 'brass')
    tune('glm', [55, 62, 67, 74], .079, .56, .291)
    tune('radio', [69, 72, 74, 72, 71, 67], .17, .34, .218, 'reed', .12)
    tune('victory', [55, 60, 64, 67, 74, 72], .128, .84, .362, 'brass')

    x = blank(.99)
    put(x, 0, glide(.21, 248, 80, .002, .046, .021), .61)
    put(x, 0, wind(.16, (450, 3710), .001, .026), .24)
    for i, key in enumerate((60, 67, 72, 76)):
        put(x, .06 + i * .086, note('keys', key, .63), .375)
    finish('publish', x, .302, .24)

    x = blank(1.41)
    for i, key in enumerate((50, 57, 62, 69, 74, 76, 81)):
        put(x, i * .069, note('glass' if i > 1 else 'keys', key, .85), .344, .42 * np.sin(i * 3.71))
    put(x, .12, wind(.88, (900, 6200), .34, .21), .159)
    sparkles(x, .37, .61, 12, 645, .067)
    finish('evolve', x, .385, .26)

    x = blank(3.94)
    t = time(3.94)
    for side in (-1, 1):
        energy = noise(t, 330, 1910, 22 + side) * (.78 + .22 * np.sin(TAU * t * 9))
        put(x, 0, energy * env(t, .068, 3.56, .36), .118, side * .7)
    for i, key in enumerate((38, 50, 57, 64, 69)):
        put(x, .019 * i, note('pad', key, 3.75), .17)
    put(x, 0, glide(.66, 762, 69, .012, .131, .062), .72)
    sparkles(x, .2, 3.1, 33, 442, .101)
    finish('reflect', x, .48, .24)


def community():
    x = blank(.32)
    put(x, 0, glide(.21, 320, 915, .008, .053, .043), .66)
    put(x, .057, note('mallet', 88, .21), .31)
    finish('pop', x, .176)

    # A close pair of palms and a short, bright arcade flourish.
    x = blank(.88)
    for at in (0, .009, .023):
        put(x, at, wind(.13, (840, 7200), .001, .016), .46)
    put(x, 0, wind(.18, (330, 1040), .002, .037), .62)
    for i, key in enumerate((72, 76, 79, 84)):
        put(x, .065 + i * .061, note('glass', key, .46), .35, (i - 1.5) * .25)
    finish('high-five', x, .38, .23)

    # Irregular, spatially separated claps that build into a crowd.
    x = blank(1.44)
    for i in range(13):
        at = rng.uniform(.0, .26) if i else 0
        pan = rng.uniform(-.89, .89)
        gap = rng.uniform(.17, .31)
        while at < 1.32:
            level = rng.uniform(.24, .52) * min(1, (1.32 - at) * 2.7)
            put(x, at, wind(.095, (640, 1900), .001, .022), level, pan)
            put(x, at + .006, wind(.096, (1800, 7300), .001, .016), level * .81, pan)
            at += gap * rng.uniform(.84, 1.16)
    finish('applause', x, .325, .45)
    tune('chorus', [64, 67, 69, 72, 74, 76], .17, .41, .214, 'reed', .12)

    # Staggered "yay" and "woo" voices, with a second, shorter swell on the next jump.
    x = blank(1.83)
    for i in range(52):
        second = i >= 34
        at = (.86 if second else 0) + rng.uniform(0, .21)
        t = time(rng.uniform(.42, .71) if second else rng.uniform(.74, 1.29))
        p = t / t[-1]
        pitch = rng.uniform(255, 590) * np.interp(p, [0, .21, .52, 1], [.63, 1, .94, .68])
        pitch *= 1 + .025 * np.sin(TAU * t * rng.uniform(5, 9) + i)
        phase = np.cumsum(pitch) * TAU / RATE
        # Open from a narrow vowel into a smile. Some voices stay rounded.
        mouth = np.minimum(1, t / .15)
        first, second_formant = (420, 960) if i % 3 == 0 else (360 + 430 * mouth, 2320 - 620 * mouth)
        voice = noise(t, 510, 3800, i) * .06
        for harmonic in range(1, 11):
            frequency = pitch * harmonic
            level = (.28 / harmonic + np.exp(-((frequency - first) / 220) ** 2)
                     + .36 * np.exp(-((frequency - second_formant) / 310) ** 2))
            voice += level * np.sin(harmonic * phase)
        put(x, at, voice * env(t, .12, 1.1, .35), rng.uniform(.018, .058), rng.uniform(-.9, .9))
    finish('cheer', x, .33, .47)


if __name__ == '__main__':
    combat()
    water()
    rewards()
    community()
    save('effects', np.concatenate(bank + [blank(.06)]))
    path = OUT.parents[1] / 'src' / 'audio-cues.json'
    path.write_text(json.dumps(cues, indent=2) + '\n', encoding='utf8')
