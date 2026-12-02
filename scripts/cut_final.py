# Cuts the animal out of each of the client's photos (white background) with rembg, for the final set.
# Usage: python cut_final.py <Images folder> <out folder> <model> <pylib folder>
import sys, os
sys.path.insert(0, sys.argv[4])
sys.stdout.reconfigure(encoding="utf-8")
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

root, out, model = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
FILES = {"IMG_8948": "honeybee", "IMG_8949": "scorpion", "IMG_8950": "pig", "IMG_8951": "fish", "IMG_8952": "butterfly",
         "IMG_8953": "dev", "IMG_8954": "snake", "IMG_8955": "dog", "IMG_8956": "mouse", "IMG_8957": "deer",
         "IMG_8958": "elephant", "IMG_8959": "monkey"}
sess = new_session(model)
for f, name in FILES.items():
    im = Image.open(os.path.join(root, f + ".JPG.jpeg")).convert("RGB")
    cut = remove(im, session=sess, post_process_mask=True)
    arr = np.array(cut); n, lab, st, _ = cv2.connectedComponentsWithStats((arr[..., 3] > 12).astype(np.uint8))
    big = st[1:, cv2.CC_STAT_AREA].max()
    for k in range(1, n):
        if st[k, cv2.CC_STAT_AREA] < big * 0.01: arr[lab == k, 3] = 0
    ys, xs = np.where(arr[..., 3] > 12)
    cut = Image.fromarray(arr).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    cut.save(os.path.join(out, name + ".png"))
    print(name, "->", cut.size)
