"""Film-order storyboard from v7 shots: python scripts/v7_story.py <dir> <suffix> <out.jpg> <cols> <width>"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw

ORDER = [
    "0-closed",
    "0-door",
    "0-logo-depth",
    "0-logo-read",
    "0-claim-read",
    "0-back",
    "1-build",
    "1-read",
    "1-back",
    "2-build",
    "2-read",
    "2-back",
    "3-build",
    "3-read",
    "3-back",
    "4-build",
    "4-read",
    "4-back",
]
d, suffix, out, cols, tw = (
    Path(sys.argv[1]),
    sys.argv[2],
    sys.argv[3],
    int(sys.argv[4]),
    int(sys.argv[5]),
)
ims = [Image.open(d / f"{n}-{suffix}.png").convert("RGB") for n in ORDER]
th = round(tw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th), (60, 60, 60))
dr = ImageDraw.Draw(sheet)
for k, im in enumerate(ims):
    x, y = (k % cols) * tw, (k // cols) * th
    sheet.paste(im.resize((tw - 4, th - 4), Image.LANCZOS), (x + 2, y + 2))
    dr.rectangle([x + 6, y + th - 30, x + 40, y + th - 8], fill=(255, 255, 255))
    dr.text((x + 12, y + th - 26), str(k + 1), fill=(0, 0, 0))
sheet.save(out, quality=88)
print(out)
