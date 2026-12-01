# Cuts each animal out of the client's plaque images with rembg.
# Usage: python cut2.py <Casino 1 folder> <out folder> <model> <pylib folder>
import sys, os
sys.path.insert(0, sys.argv[4])
sys.stdout.reconfigure(encoding="utf-8")
import numpy as np
from PIL import Image
from rembg import remove, new_session

root, out, model = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
# folder: (index of the animal file in the folder, crop around the animal as fractions x0, y0, x1, y1, above the name)
SETS = {"Bullock": (2, (0.12, 0.12, 0.95, 0.70)), "Dog": (2, (0.12, 0.14, 0.93, 0.62)), "Elephant": (1, (0.12, 0.08, 0.86, 0.66)),
        "Monkey": (1, (0.08, 0.12, 0.80, 0.61)), "Mouse": (1, (0.10, 0.20, 0.93, 0.60)), "Snake": (1, (0.12, 0.08, 0.80, 0.64))}
sess = new_session(model)
for name, (idx, (x0, y0, x1, y1)) in SETS.items():
    f = sorted(os.listdir(os.path.join(root, name)))[idx]
    im = Image.open(os.path.join(root, name, f)).convert("RGB")
    w, h = im.size
    crop = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    if max(crop.size) < 900:
        s = 900 / max(crop.size)
        crop = crop.resize((round(crop.width * s), round(crop.height * s)), Image.LANCZOS)
    cut = remove(crop, session=sess, post_process_mask=True)
    import cv2
    arr = np.array(cut); n, lab, st, _ = cv2.connectedComponentsWithStats((arr[..., 3] > 12).astype(np.uint8))
    big = st[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < big * 0.01: arr[lab == k, 3] = 0
    cut = Image.fromarray(arr); a = arr[..., 3]
    ys, xs = np.where(a > 12)
    cut = cut.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    cut.save(os.path.join(out, name.lower() + ".png"))
    print(name, "->", cut.size)
