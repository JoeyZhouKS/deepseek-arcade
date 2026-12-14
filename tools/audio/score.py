"""Original score. One chord per bar. Melody uses eighths, '-' sustains, '.' rests."""
from typing import NamedTuple


class Score(NamedTuple):
    bpm: int
    groove: str
    lead: str
    counter: str
    chords: str
    melody: str


songs = {
    'title': Score(86, 'coast', 'keys', 'nylon',
        'Fmaj G6 Em7 Am9 Dm9 G9 Cmaj C9 Fmaj E7 Am9 Gm7 Fmaj G6 Cmaj C9',
        'A4 - . C5 D5 - C5 - | B4 - G4 - . . D4 E4 | G4 - - . B4 - G4 - | E4 - - - . . . . |'
        '. F4 A4 C5 E5 - D5 - | B4 - - A4 G4 - D4 - | E4 G4 - - - . . . | . . . . G4 A4 Bb4 G4'),
    'story': Score(78, 'coast', 'nylon', 'keys',
        'Cmaj G6 Am9 Em7 Fmaj Cmaj Dm9 G9 Cmaj Bm7 Em7 Am9 Dm9 G9 Cmaj G6',
        '. . G4 - E5 - D5 E5 | B4 - - G4 - . D4 - | E4 - G4 A4 C5 - - . | B4 - G4 - - - . . |'
        '. A4 - C5 D5 - A4 - | G4 - E4 - . . . G4 | F4 A4 - - E4 - F4 - | D4 - - - . . . .'),
    'port': Score(110, 'funk', 'reed', 'nylon',
        'Fmaj G6 Em7 Am9 Fmaj G6 Cmaj C9 Dm9 Em7 Fmaj Am9 Dm9 Em7 Fmaj G9',
        '. A4 - C5 D5 - C5 A4 | B4 - G4 - . D4 E4 G4 | B4 - - . G4 - A4 G4 | E4 - - - . . . G4 |'
        'A4 - . C5 E5 - D5 C5 | D5 - - B4 - G4 A4 B4 | C5 - G4 - E4 - . . | . . E4 G4 Bb4 - G4 -'),
    'city': Score(126, 'house', 'glass', 'keys',
        'Am9 Fmaj Cmaj G6 Am9 Fmaj Dm9 Em7 Fmaj Em7 Dm9 G6 Fmaj G6 Em7 E7',
        'E5 - . C5 - A4 B4 C5 | A4 - E4 - . G4 A4 - | . G4 B4 - C5 - E5 - | D5 - - - . . . . |'
        'E5 - . C5 - A4 E5 G5 | E5 - D5 - C5 - A4 - | F4 A4 - C5 - . E5 - | B4 - - - . G4 B4 D5'),
    'google': Score(115, 'funk', 'mallet', 'reed',
        'Bbmaj C6 Am7 Dm9 Gm7 C9 Fmaj F9 Gm7 Am7 Bbmaj C6 Dm9 Am7 Gm7 C9',
        '. D5 F5 - . D5 A4 - | G4 - C5 - . E5 D5 C5 | . A4 C5 - E5 - G5 E5 | F5 - D5 - . . . . |'
        'Bb4 - . A4 D5 - . F5 | E5 C5 . . G4 Bb4 C5 - | A4 - C5 - F4 - . . | . A4 C5 Eb5 C5 - . .'),
    'openai': Score(103, 'break', 'keys', 'glass',
        'Dm9 Am7 Bbmaj Gm7 Dm9 C6 Bbmaj A7 Gm7 Am7 Dm9 Fmaj Bbmaj Gm7 A7 A7',
        'A4 - - D5 - . F5 E5 | C5 - - . . G4 A4 C5 | D5 - - A4 - - . F4 | G4 - - - . . . . |'
        '. A4 - D5 - E5 F5 A5 | G5 - E5 - . D5 C5 - | A4 - F4 - D4 - . F4 | E4 - - C#4 E4 - . .'),
    'anthropic': Score(98, 'coast', 'reed', 'nylon',
        'Gm7 Cm9 F9 Bbmaj Ebmaj Dm9 Cm9 D7 Ebmaj F6 Dm9 Gm7 Cm9 Dm9 Ebmaj D7',
        '. . D4 F4 G4 - Bb4 D5 | C5 - G4 - . Eb4 - . | F4 - A4 C5 Eb5 - C5 - | D5 - - - . . . . |'
        '. G4 Bb4 - F5 - Eb5 D5 | A4 - - . F4 - . . | Eb4 - C5 - Bb4 - G4 A4 | F#4 - - - . . . .'),
    'upper': Score(124, 'house', 'nylon', 'glass',
        'Em9 Cmaj Gmaj D6 Em9 Cmaj Am9 B7 Cmaj D6 Bm7 Em9 Cmaj Am9 B7 B7',
        'B4 E5 - F#5 G5 - F#5 E5 | . G4 B4 - D5 E5 - . | D5 - . A4 B4 D5 - B4 | A4 - - - . . . . |'
        'B4 E5 - F#5 G5 - F#5 E5 | . G4 B4 D5 E5 G5 - . | A5 - E5 - . C5 B4 A4 | F#4 - D#4 - . . . .'),
    'boss': Score(132, 'drive', 'brass', 'keys',
        'Dm9 Dm9 Bbmaj C6 Dm9 Fmaj Gm7 A7 Bbmaj C6 Am7 Dm9 Bbmaj Gm7 A7 A7',
        'D4 - . A4 - D5 C5 A4 | F4 - . D4 . F4 G4 A4 | Bb4 - D5 - . F5 E5 D5 | E5 - - - . . . . |'
        'D4 - . A4 - D5 C5 A4 | C5 - A4 - . C5 F5 - | G5 - F5 D5 Bb4 - G4 - | A4 - - - . E4 F4 E4'),
    'showdown': Score(146, 'break', 'reed', 'brass',
        'Am7 G6 Fmaj E7 Am7 Cmaj Dm9 E7 Fmaj G6 Am9 Em7 Fmaj Dm9 E7 E7',
        'A4 - E5 - C5 B4 A4 - | . D5 B4 G4 D4 - G4 - | A4 - . C5 E5 D5 C5 A4 | B4 - - - . . E4 G#4 |'
        'A4 - E5 - C5 B4 A4 - | . G5 E5 C5 G4 - B4 - | F4 A4 C5 D5 - - E5 F5 | E5 - - B4 - . . .'),
    'blackout': Score(68, 'drone', 'glass', 'keys',
        'Dm9 Dm9 Ebmaj Ebmaj Gm7 Gm7 A7 A7',
        '. . . . . . . . | . . . . . . A3 - | Bb3 - - - . . . . | . . . . . . . . |'
        '. . . D4 - . . . | . . . . . . Bb3 - | A3 - - - . . . . | . . . . . . . .'),
    'rescue': Score(106, 'rise', 'keys', 'reed',
        'Fmaj G6 Am9 Em7 Fmaj G6 Cmaj C9 Dm9 Em7 Fmaj G6 Am9 G6 Cmaj C9',
        'A4 - . C5 D5 - C5 - | B4 - G4 - . . D4 E4 | C5 - - . B4 - A4 - | G4 - - - . . . . |'
        'A4 - C5 D5 E5 - A5 - | G5 - - E5 D5 - B4 - | C5 - - - . . G4 - | Bb4 - - - . . . .'),
    'finale': Score(144, 'drive', 'brass', 'reed',
        'Em9 Em9 Cmaj D6 Em9 Gmaj Am9 B7 Cmaj D6 Bm7 Em9 Am9 Cmaj B7 B7',
        'E4 - . B4 - E5 D5 B4 | G4 - - . E4 - F#4 G4 | A4 - . C5 E5 - D5 - | F#5 - - - . . . . |'
        'E5 - B4 - . G4 B4 E5 | D5 - B4 - D5 - G5 - | A5 - E5 - C5 - B4 A4 | B4 - - - . F#4 G4 F#4'),
}
