"""Vyrobí opakovateľné textúry (kameň, dym); zem a zeleň robí priroda-film.py pre filmovú úvodnú stránku."""
import numpy as np
from PIL import Image
rng = np.random.default_rng(7); n = 1024
def fbm(b, lo=1, hi=400, seed=0):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(n, n))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n))
    a = np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** b, 0); v = np.fft.ifft2(f * a).real; return (v - v.mean()) / v.std()
yy, xx = np.mgrid[0:n, 0:n] / n
def svetlo(h, s): gy, gx = np.gradient(np.pad(h, 4, mode="wrap")); return (1 + s * (-gx - gy))[4:-4, 4:-4]
def uloz(a, m, q=82): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"public/film/{m}.webp", quality=q)
# lámaný betónový kameň
h = fbm(1.25, 3, 500, 31) * .5 + fbm(1.9, 1, 30, 32) * .5; L = svetlo(h * 1.6, .35)
uloz((np.array([.66, .62, .56]) * (1 + .07 * fbm(1.8, 1, 20, 33))[..., None] * np.clip(L, .5, 1.4)[..., None]), "kamen")
# obláčik prachu
n0 = n; r2 = np.hypot(xx - .5, yy - .5) * 2; v = np.clip((1 - r2), 0, 1) ** 1.3 * np.clip(.62 + .3 * fbm(1.7, 2, 60, 41), 0, 1.3)
im = Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS); im.save("public/film/dym.webp", quality=85)
