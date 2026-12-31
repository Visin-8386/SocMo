"""Convert the rendered comic page PNGs to compact WebP for LeafThrough."""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
dst = Path(sys.argv[2])
dst.mkdir(parents=True, exist_ok=True)
for png in sorted(src.glob("*.png")):
    with Image.open(png) as im:
        im.convert("RGB").save(dst / (png.stem + ".webp"), "WEBP", quality=92, method=6)
