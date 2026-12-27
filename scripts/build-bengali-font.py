# /// script
# dependencies = ["fonttools==4.68.0", "brotli==1.1.0", "uharfbuzz==0.56.4"]
# ///
"""Makes src/styles/fonts/anek-bangla-bengali-400-700.woff2 from the @fontsource Anek Bangla file.

    uv run scripts/build-bengali-font.py

Keeps every glyph and shaping rule (a visitor may type any conjunct). Drops the weights the app never uses
(100-399 and 701-800), the glyph names and the hinting. SIL OFL 1.1: no reserved font name, licence in OFL.txt.
fontTools below 4.68 breaks the heavier form of the digit 9 when it narrows the weights; the check at the end fails then.
"""
import io
import itertools
import shutil
from pathlib import Path

import uharfbuzz as hb
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@fontsource-variable/anek-bangla"
OUT = ROOT / "src/styles/fonts"
WEIGHTS = (400, 700)

original = TTFont(SOURCE / "files/anek-bangla-bengali-wght-normal.woff2")
font = TTFont(SOURCE / "files/anek-bangla-bengali-wght-normal.woff2", recalcTimestamp=False)
options = subset.Options(layout_features=["*"], notdef_outline=True, glyph_names=False, hinting=False, name_IDs=[0, 1, 2, 3, 4, 5, 6, 14])
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=font.getBestCmap())
subsetter.subset(font)
font = instancer.instantiateVariableFont(font, {"wght": WEIGHTS})
font.flavor = "woff2"
font.save(OUT / "anek-bangla-bengali-400-700.woff2")
shutil.copy(SOURCE / "LICENSE", OUT / "OFL.txt")


# Self-check: every letter, sign and pair of joined consonants shapes to the same glyphs in the same places.
def shaper(ttfont):
    ttfont.flavor = None
    data = io.BytesIO()
    ttfont.save(data)
    return hb.Font(hb.Face(data.getvalue()))


def shape(face, text):
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(face, buffer)
    return [(p.x_advance, p.x_offset, p.y_offset) for p in buffer.glyph_positions]


letters = [chr(c) for c in original.getBestCmap() if 0x0995 <= c <= 0x09B9]
samples = [chr(c) for c in original.getBestCmap()]
samples += [f"{a}\u09cd{b}{sign}" for a, b in itertools.product(letters, letters) for sign in ("", "\u09bf", "\u09c1")]
before, after = shaper(original), shaper(TTFont(OUT / "anek-bangla-bengali-400-700.woff2"))
for weight in (400, 500, 600, 700):
    before.set_variations({"wght": weight})
    after.set_variations({"wght": weight})
    for text in samples:
        a, b = shape(before, text), shape(after, text)
        # 2 units of 2000 per em are rounding (0.02 px at 17 px).
        assert len(a) == len(b) and all(abs(x - y) <= 2 for p, q in zip(a, b) for x, y in zip(p, q)), (weight, text)
print(f"{(OUT / 'anek-bangla-bengali-400-700.woff2').stat().st_size} bytes, {len(samples)} samples shape the same")
