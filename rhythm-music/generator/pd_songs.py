"""
Public-domain melodies for the rhythm-reel factory.

Only traditional / long-out-of-copyright tunes. Everything here is a fresh arrangement:
the melody is written out by hand below, and the generator synthesizes all sound.

Melody format: space-separated NOTE:BEATS tokens, bars separated by "|".
NOTE is like C4, F#4, Bb3 (C4 = middle C) or R for a rest; BEATS may be fractional.
`chords` has one chord per bar (C, Am, G7, F#m, Bb, ...). Each melody loops; a pickup
note is written at the end of the last bar so the loop flows into bar 1.
"""

SONGS = {
    "jingle-bells": dict(
        title="Jingle Bells", origin="James Lord Pierpont, 1857",
        meter=4, bpm=120, transpose=12, theme="xmas",
        melody="""
        E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:0.5 | E4:4 |
        F4:1 F4:1 F4:1.5 F4:0.5 | F4:1 E4:1 E4:1 E4:0.5 E4:0.5 | E4:1 D4:1 D4:1 E4:1 | D4:2 G4:2 |
        E4:1 E4:1 E4:2 | E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:0.5 | E4:4 |
        F4:1 F4:1 F4:1.5 F4:0.5 | F4:1 E4:1 E4:1 E4:0.5 E4:0.5 | G4:1 G4:1 F4:1 D4:1 | C4:4
        """,
        chords="C C C C F C D7 G7 C C C C F C G7 C",
    ),
    "deck-the-halls": dict(
        title="Deck the Halls", origin="traditional Welsh",
        meter=4, bpm=110, transpose=12, theme="xmas",
        melody="""
        G4:1.5 F4:0.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 | C4:1 B3:1 C4:2 |
        G4:1.5 F4:0.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | D4:0.5 E4:0.5 F4:0.5 D4:0.5 E4:1.5 D4:0.5 | C4:1 B3:1 C4:2 |
        D4:1.5 E4:0.5 F4:1 D4:1 | E4:1.5 F4:0.5 G4:1 D4:1 | E4:0.5 F#4:0.5 G4:1 A4:0.5 B4:0.5 C5:1 | B4:1 A4:1 G4:2 |
        G4:1.5 F4:0.5 E4:1 D4:1 | C4:1 D4:1 E4:1 C4:1 | A4:0.5 A4:0.5 A4:0.5 A4:0.5 G4:1.5 F4:0.5 | E4:1 D4:1 C4:2
        """,
        chords="C C G7 C C C G7 C G7 C D7 G C C F C",
    ),
    "we-wish-you-a-merry-christmas": dict(
        title="We Wish You a Merry Christmas", origin="traditional English",
        meter=3, bpm=150, transpose=12, theme="xmas",
        melody="""
        G4:1 G4:0.5 A4:0.5 G4:0.5 F#4:0.5 | E4:1 E4:1 E4:1 | A4:1 A4:0.5 B4:0.5 A4:0.5 G4:0.5 | F#4:1 D4:1 D4:1 |
        B4:1 B4:0.5 C5:0.5 B4:0.5 A4:0.5 | G4:1 E4:1 D4:0.5 D4:0.5 | E4:1 A4:1 F#4:1 | G4:2 D4:1
        """,
        chords="G C A7 D B7 Em D7 G",
    ),
    "carol-of-the-bells": dict(
        title="Carol of the Bells", origin="Mykola Leontovych, \"Shchedryk\", 1916",
        meter=3, bpm=130, transpose=0, theme="ice",
        melody="""
        Bb4:1 A4:0.5 Bb4:0.5 G4:1 | Bb4:1 A4:0.5 Bb4:0.5 G4:1 | Bb4:1 A4:0.5 Bb4:0.5 G4:1 | Bb4:1 A4:0.5 Bb4:0.5 G4:1 |
        D5:1 C5:0.5 D5:0.5 Bb4:1 | D5:1 C5:0.5 D5:0.5 Bb4:1 | D5:1 C5:0.5 D5:0.5 Bb4:1 | D5:1 C5:0.5 D5:0.5 Bb4:1 |
        G5:0.5 G5:0.5 G5:0.5 F5:0.5 Eb5:0.5 D5:0.5 | C5:0.5 C5:0.5 C5:0.5 Bb4:0.5 A4:0.5 G4:0.5 |
        F4:0.5 G4:0.5 A4:0.5 Bb4:0.5 C5:0.5 D5:0.5 | C5:1 Bb4:1 A4:1
        """,
        chords="Gm Gm Gm Gm Gm Gm Gm Gm Eb Cm F D",
    ),
    "god-rest-ye-merry-gentlemen": dict(
        title="God Rest Ye Merry Gentlemen", origin="traditional English",
        meter=4, bpm=112, transpose=0, theme="neon",
        melody="""
        E4:1 B4:1 B4:1 A4:1 | G4:1 F#4:1 E4:1 D4:1 | E4:1 F#4:1 G4:1 A4:1 | B4:3 E4:1 |
        E4:1 B4:1 B4:1 A4:1 | G4:1 F#4:1 E4:1 D4:1 | E4:1 F#4:1 G4:1 A4:1 | B4:3 B4:1 |
        C5:1 A4:1 B4:1 C5:1 | D5:1 E5:1 B4:1 A4:1 | G4:1 E4:1 F#4:1 G4:1 | A4:3 G4:0.5 A4:0.5 |
        B4:2 C5:1 B4:1 | B4:1 A4:1 G4:1 F#4:1 | E4:2 G4:0.5 F#4:0.5 E4:1 | A4:2 G4:1 A4:1 |
        B4:1 C5:1 D5:1 E5:1 | B4:1 A4:1 G4:1 F#4:1 | E4:3 E4:1
        """,
        chords="Em Em Em B7 Em Em C B7 C Em Em D G Em Em D G B7 Em",
    ),
    "auld-lang-syne": dict(
        title="Auld Lang Syne", origin="traditional Scottish",
        meter=4, bpm=96, transpose=0, theme="neon",
        melody="""
        F4:1.5 F4:0.5 F4:1 A4:1 | G4:1.5 F4:0.5 G4:1 A4:1 | F4:1.5 F4:0.5 A4:1 C5:1 | D5:3 D5:1 |
        C5:1.5 A4:0.5 A4:1 F4:1 | G4:1.5 F4:0.5 G4:1 A4:0.5 G4:0.5 | F4:1.5 D4:0.5 D4:1 C4:1 | F4:3 D5:1 |
        C5:1.5 A4:0.5 A4:1 F4:1 | G4:1.5 F4:0.5 G4:1 D5:1 | C5:1.5 A4:0.5 A4:1 C5:1 | D5:3 D5:1 |
        C5:1.5 A4:0.5 A4:1 F4:1 | G4:1.5 F4:0.5 G4:1 A4:0.5 G4:0.5 | F4:1.5 D4:0.5 D4:1 C4:1 | F4:3 C4:1
        """,
        chords="F C F Bb F C Dm F F C F Bb F C Dm F",
    ),
    "ode-to-joy": dict(
        title="Ode to Joy", origin="Ludwig van Beethoven, 1824",
        meter=4, bpm=120, transpose=12, theme="candy",
        melody="""
        E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | E4:1.5 D4:0.5 D4:2 |
        E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:0.5 C4:2 |
        D4:1 D4:1 E4:1 C4:1 | D4:1 E4:0.5 F4:0.5 E4:1 C4:1 | D4:1 E4:0.5 F4:0.5 E4:1 D4:1 | C4:1 D4:1 G3:2 |
        E4:1 E4:1 F4:1 G4:1 | G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 | D4:1.5 C4:0.5 C4:2
        """,
        chords="C G C G C G C G7 G C G C C G C G7",
    ),
}

NOTE_BASE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def note_to_midi(n):
    if n == "R":
        return None
    pc = NOTE_BASE[n[0]]
    i = 1
    while n[i] in "#b":
        pc += 1 if n[i] == "#" else -1
        i += 1
    return pc + 12 * (int(n[i:]) + 1)


def parse(song):
    """-> (events [(start_beat, midi|None, beats)], chords [(root_midi, intervals)] per bar, loop_beats)"""
    meter = song["meter"]
    events, t = [], 0.0
    bars = [b.split() for b in song["melody"].split("|")]
    for bi, bar in enumerate(bars):
        bar_start = t
        for tok in bar:
            name, beats = tok.split(":")
            m = note_to_midi(name)
            events.append((t, None if m is None else m + song.get("transpose", 0), float(beats)))
            t += float(beats)
        if abs((t - bar_start) - meter) > 1e-6:
            raise ValueError(f"{song['title']}: bar {bi + 1} has {t - bar_start} beats, expected {meter}")
    chords = []
    for c in song["chords"].split():
        root = NOTE_BASE[c[0]]
        rest = c[1:]
        if rest[:1] in ("#", "b"):
            root += 1 if rest[0] == "#" else -1
            rest = rest[1:]
        minor = rest.startswith("m")
        ints = [0, 3 if minor else 4, 7] + ([10] if rest.endswith("7") else [])
        chords.append((root, ints))
    if len(chords) != len(bars):
        raise ValueError(f"{song['title']}: {len(bars)} bars but {len(chords)} chords")
    return events, chords, t


if __name__ == "__main__":
    for k, s in SONGS.items():
        ev, ch, n = parse(s)
        print(f"{k:32s} {len(ch):2d} bars  {len([e for e in ev if e[1] is not None]):3d} notes  {n:.0f} beats")
