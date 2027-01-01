"""Mix a chess episode with the shared Worst Lives mixer (music stems, ducking, -14 LUFS master).
SFX names are looked up in worst-lives/assets/audio first, then chess/assets/audio (clack, capture, check...).
usage: python3 chess/pipeline/mix.py chess/episodes/<ep>"""
import os, sys, runpy
HERE = os.path.dirname(os.path.abspath(__file__))
WL = os.path.join(HERE, "..", "..", "worst-lives", "pipeline")
sys.path.insert(0, WL)
import audio_lib as A
CHESS_AUDIO = os.path.abspath(os.path.join(HERE, "..", "assets", "audio"))
if not os.path.exists(os.path.join(CHESS_AUDIO, "clack.wav")):
    import chess_sfx; chess_sfx.build()
_load = A.load
def load(p):
    if not os.path.exists(p):
        alt = os.path.join(CHESS_AUDIO, os.path.basename(p))
        if os.path.exists(alt):
            p = alt
    return _load(p)
A.load = load
sys.argv = [os.path.join(WL, "mix.py")] + sys.argv[1:]
runpy.run_path(os.path.join(WL, "mix.py"), run_name="__main__")
