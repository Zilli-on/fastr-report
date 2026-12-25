"""Contact sheet of v7 review shots: python scripts/v7_sheet.py <dir> <suffix> <out.jpg> [cols] [width]"""

import sys
from pathlib import Path

from PIL import Image

d, suffix, out = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 3
tw = int(sys.argv[5]) if len(sys.argv) > 5 else 480
files = sorted(d.glob(f"*{suffix}.png"))
ims = [Image.open(f).convert("RGB") for f in files]
th = round(tw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th), (40, 40, 40))
for k, im in enumerate(ims):
    sheet.paste(im.resize((tw, th), Image.LANCZOS), ((k % cols) * tw, (k // cols) * th))
sheet.save(out, quality=88)
print(out, [f.name for f in files])
