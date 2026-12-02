# Cuts the cartoon human (Manushya) out of the client's small picture (white background, dark outlines).
# rembg damages the waving hand, so the background is cleared instead: the near-white area joined to the
# picture's edge (eyes and teeth are inside outlines, so they stay), plus the lilac floor shadow under him.
# Enlarged 3x for a sharper result on the reel.
# Usage: python cut_manushya.py <picture> <out png> <pylib folder>
import sys
sys.path.insert(0, sys.argv[3])
import numpy as np, cv2
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
im = im.resize((im.width * 3, im.height * 3), Image.LANCZOS)
rgb = np.array(im).astype(int)
H, W = rgb.shape[:2]
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
light = (r > 228) & (g > 228) & (b > 228)
lilac = (b > g + 4) & (r > 175) & (b > 175) & (np.abs(r - b) < 35)
lilac[: int(H * 0.82)] = False                       # the floor shadow is under the feet only
bg = light | lilac
n, lab = cv2.connectedComponents(bg.astype(np.uint8), connectivity=4)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
outside = np.isin(lab, list(edge))
alpha = np.where(outside, 0, 255).astype(np.uint8)
# soften the edge by one pixel so the outline does not look jagged
alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8), iterations=1)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
arr = np.dstack([np.array(im), alpha])
n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > 12).astype(np.uint8))
big = st[1:, cv2.CC_STAT_AREA].max()
for k in range(1, n):
    if st[k, cv2.CC_STAT_AREA] < big * 0.01: arr[lab == k, 3] = 0
ys, xs = np.where(arr[..., 3] > 12)
cut = Image.fromarray(arr.astype(np.uint8)).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
cut.save(out)
print("manushya ->", cut.size)
