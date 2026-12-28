"""Vyrobí opakovateľné textúry (hlina, štrk, kameň, dym) pre filmovú úvodnú stránku."""
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
rng = np.random.default_rng(7); n = 1024
def fbm(b, lo=1, hi=400, seed=0):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(n, n))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n))
    a = np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** b, 0); v = np.fft.ifft2(f * a).real; return (v - v.mean()) / v.std()
yy, xx = np.mgrid[0:n, 0:n] / n
def kamene(pocet, seed, skres=.004):
    r = np.random.default_rng(seed); p = r.random((pocet, 2)); q = np.vstack([p + [i, j] for i in (-1, 0, 1) for j in (-1, 0, 1)])
    w = np.c_[(yy + skres * fbm(1.4, 3, 60, seed + 1)).ravel(), (xx + skres * fbm(1.4, 3, 60, seed + 2)).ravel()]
    d, i = cKDTree(q).query(w, 2, workers=-1); return ((d[:, 1] - d[:, 0]) * np.sqrt(pocet)).reshape(n, n), (i[:, 0] % pocet).reshape(n, n), r
def svetlo(h, s): gy, gx = np.gradient(np.pad(h, 4, mode="wrap")); return (1 + s * (-gx - gy))[4:-4, 4:-4]
def uloz(a, m, q=82): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"public/film/{m}.webp", quality=q)
# hlina: hrudky rôznej veľkosti
h = .5 * fbm(1.5, 2, 500, 1)
for c, s, v in ((260, 11, 1.0), (1800, 12, .55), (9000, 13, .3)):
    e, i, r = kamene(c, s); m = (r.random(c) ** 2)[i]; h += v * m * np.minimum(e * 2.2, 1) ** .5 * 2
h = (h - h.min()) / np.ptp(h); L = svetlo(gaussian_filter(h, .7, mode="wrap") * 22, .55)
t = np.clip(.5 + .16 * fbm(1.7, 1, 40, 5), 0, 1)[..., None]
f = (np.array([.40, .285, .19]) * (1 - t) + np.array([.60, .45, .31]) * t) * (.55 + .75 * h[..., None]) * np.clip(L, .35, 1.6)[..., None]
uloz(f * 1.15, "hlina")
# štrk
e, i, r = kamene(1500, 21, .003); e2, i2, _ = kamene(7000, 22, .002)
dom = np.minimum(e * 2.4, 1) ** .6; malo = np.minimum(e2 * 2.4, 1) ** .6 * .5; vel = (r.random(1500) > .35)[i]
h = np.where(vel, .35 + .65 * dom, malo); L = svetlo(gaussian_filter(h, .8, mode="wrap") * 16, .4)
fa = np.array([[.62, .58, .53], [.5, .48, .46], [.70, .64, .55], [.44, .40, .37], [.58, .5, .42]]); g = np.where(vel[..., None], fa[r.integers(0, 5, 1500)][i], fa[r.integers(0, 5, 7000)][i2] * .8)
uloz(g * (.3 + .8 * h[..., None]) * np.clip(L, .4, 1.5)[..., None], "strk")
# lámaný betónový kameň
h = fbm(1.25, 3, 500, 31) * .5 + fbm(1.9, 1, 30, 32) * .5; L = svetlo(h * 1.6, .35)
uloz((np.array([.66, .62, .56]) * (1 + .07 * fbm(1.8, 1, 20, 33))[..., None] * np.clip(L, .5, 1.4)[..., None]), "kamen")
# obláčik prachu
n0 = n; r2 = np.hypot(xx - .5, yy - .5) * 2; v = np.clip((1 - r2), 0, 1) ** 1.3 * np.clip(.62 + .3 * fbm(1.7, 2, 60, 41), 0, 1.3)
im = Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS); im.save("public/film/dym.webp", quality=85)
