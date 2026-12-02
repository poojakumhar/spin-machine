# Cuts the Dev figure out of the client's photo (IMG_8953) without the pale halo behind the head.
# rembg keeps half the halo, so the halo is removed first: the pale area joined to the white background,
# looked for only inside the halo's circle (the face is ringed by hair and crown, so it is not reached).
# Usage: python cut_dev.py <photo> <out png> <model> <pylib folder>
import sys
sys.path.insert(0, sys.argv[4])
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

src, out, model = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(src).convert("RGB")
rgb = np.array(im).astype(int)
H, W = rgb.shape[:2]
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
yy, xx = np.mgrid[0:H, 0:W]
in_circle = (xx - W * 0.5) ** 2 + (yy - H * 0.25) ** 2 < (W * 0.215) ** 2   # the halo's circle around the head
white = (r > 245) & (g > 245) & (b > 235)                                      # plain background
pale = white | ((r > 238) & (g > 205) & (b > 150) & in_circle)                 # halo colours count only inside the circle
n, lab = cv2.connectedComponents(pale.astype(np.uint8), connectivity=4)
halo = lab == lab[5, 5]                              # the pale area joined to the top-left background
arr = np.array(remove(im, session=new_session(model), post_process_mask=True))
arr[halo, 3] = 0
n, lab, st, _ = cv2.connectedComponentsWithStats((arr[..., 3] > 12).astype(np.uint8))
big = st[1:, cv2.CC_STAT_AREA].max()
for k in range(1, n):
    if st[k, cv2.CC_STAT_AREA] < big * 0.01: arr[lab == k, 3] = 0
ys, xs = np.where(arr[..., 3] > 12)
cut = Image.fromarray(arr).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
cut.save(out)
print("dev ->", cut.size)
