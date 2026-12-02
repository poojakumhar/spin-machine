# Cuts the 8 remaining pictures out of the client's Gemini sheet (8 pictures with captions) with rembg.
# Each crop stops above its caption so the text stays out.
# Usage: python cut_final2.py <sheet png> <out folder> <model> <pylib folder>
import sys, os
sys.path.insert(0, sys.argv[4])
sys.stdout.reconfigure(encoding="utf-8")
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

sheet, out, model = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
# name: crop box in sheet px (x0, y0, x1, y1), sheet is 1376 x 768
BOXES = {"ant": (15, 35, 395, 316), "spider": (380, 35, 718, 322), "bird": (715, 45, 1005, 300), "cat": (1060, 15, 1360, 340),
         "tortoise": (25, 480, 390, 726), "narki": (400, 365, 670, 726), "lion": (755, 350, 1012, 726), "manushya": (992, 380, 1370, 726)}
im = Image.open(sheet).convert("RGB")
sess = new_session(model)
for name, box in BOXES.items():
    crop = im.crop(box)
    s = 900 / max(crop.size)
    crop = crop.resize((round(crop.width * s), round(crop.height * s)), Image.LANCZOS)
    arr = np.array(remove(crop, session=sess, post_process_mask=True))
    n, lab, st, _ = cv2.connectedComponentsWithStats((arr[..., 3] > 12).astype(np.uint8))
    big = st[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < big * 0.03: arr[lab == k, 3] = 0
    ys, xs = np.where(arr[..., 3] > 12)
    cut = Image.fromarray(arr).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    cut.save(os.path.join(out, name + ".png"))
    print(name, "->", cut.size, "pieces kept:", sum(1 for k in range(1, n) if st[k, cv2.CC_STAT_AREA] >= big * 0.03))
