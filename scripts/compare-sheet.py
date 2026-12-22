"""Ghép ảnh trước/sau cạnh nhau để duyệt ở cổng (chỉ dùng cho tài liệu spec 003)."""

import sys
from pathlib import Path

from PIL import Image, ImageDraw

BASE = Path("docs/specs/003-ui-ux-standardization/baseline")
before_dir, after_dir, out = BASE / sys.argv[1], BASE / sys.argv[2], BASE / sys.argv[3]
names = sys.argv[4:]
CROP_H = 1700  # chỉ lấy phần đầu trang, đủ thấy nút, chữ, viền ô nhập

rows = []
for name in names:
    pair = [Image.open(d / f"{name}.png").convert("RGB") for d in (before_dir, after_dir)]
    pair = [im.crop((0, 0, im.width, min(CROP_H, im.height))) for im in pair]
    w, h = pair[0].width, max(im.height for im in pair)
    row = Image.new("RGB", (w * 2 + 30, h + 50), "white")
    draw = ImageDraw.Draw(row)
    for i, im in enumerate(pair):
        row.paste(im, (i * (w + 30), 50))
        draw.text((i * (w + 30) + 10, 15), f"{name} - {'TRUOC' if i == 0 else 'SAU'}", fill="black")
    rows.append(row)

sheet = Image.new("RGB", (max(r.width for r in rows), sum(r.height for r in rows)), "white")
y = 0
for r in rows:
    sheet.paste(r, (0, y))
    y += r.height
sheet.thumbnail((1600, 6000))
sheet.save(out, optimize=True)
print(out, sheet.size)
