"""Vyrobí zem (farba + normály), stromy, kríky, trávu a pás lesa pre filmovú úvodnú stránku."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
n = 1024
def fbm(b, lo, hi, seed):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.normal(size=(n, n))); k = np.hypot(*np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n))
    v = np.fft.ifft2(f * np.where((k >= lo) & (k <= hi), 1 / np.maximum(k, 1) ** b, 0)).real; return (v - v.mean()) / v.std()
def hrudky(h, id_, pocet, a, b, seed, ostre=.6, vys=1.):
    """natlačí nepravidelné hrudky (hranaté elipsy) do výškovej mapy, veľkosti podľa mocninového rozdelenia"""
    r = np.random.default_rng(seed)
    for q in range(pocet):
        R = a * (b / a) ** (r.random() ** 2.6); c = int(R * 1.5) + 2; x, y = r.integers(0, n, 2); yy, xx = np.mgrid[-c:c + 1, -c:c + 1].astype(float)
        t = r.random() * 6.28; u = (xx * np.cos(t) + yy * np.sin(t)) / R; v = (yy * np.cos(t) - xx * np.sin(t)) / (R * (.55 + .45 * r.random())); d = np.hypot(u, v)
        for _ in range(4): p = r.random() * 6.28; d = np.maximum(d, (u * np.cos(p) + v * np.sin(p)) / (.6 + .3 * r.random()))
        z = np.clip(1 - d ** 2.4, 0, 1) ** ostre * R * vys * (.55 + .4 * r.random()); iy, ix = (y + yy.astype(int)) % n, (x + xx.astype(int)) % n
        s = h[iy, ix]; zak = s.mean() * .55; m = (z > 0) & (z + zak > s); h[iy, ix] = np.where(m, z + zak, s); id_[iy, ix] = np.where(m, r.random(), id_[iy, ix])
    return h, id_
def normaly(h, s, meno):
    g = np.pad(h, 4, mode="wrap"); gy, gx = np.gradient(g); gx, gy = gx[4:-4, 4:-4] * s, gy[4:-4, 4:-4] * s; l = np.sqrt(gx ** 2 + gy ** 2 + 1); v = (h - h.min()) / np.ptp(h)
    Image.fromarray((np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, v], -1) * 255).clip(0, 255).astype(np.uint8)).save(f"public/film/{meno}.webp", quality=88)
def uloz(a, m, q=84): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"public/film/{m}.webp", quality=q)
def tienenie(h, s): return np.clip(1 + (h - gaussian_filter(h, s, mode="wrap")) * .07, .45, 1.35)  # tmavé škáry medzi hrudkami
# hlina
h = 3.2 * fbm(1.5, 2, 300, 1) + .9 * fbm(.9, 40, 500, 2); h -= h.min(); i = np.full((n, n), .5)
h, i = hrudky(h, i, 7500, 1.8, 21, 3); h += .5 * fbm(.6, 100, 512, 4)
f = np.array([.47, .345, .235]) * (1 + .13 * fbm(1.6, 1, 30, 5))[..., None] * (.82 + .36 * i)[..., None] * tienenie(h, 7)[..., None] * tienenie(h, 2)[..., None]
kam = (i > .965)[..., None]; f = np.where(kam, f.mean(-1, keepdims=True) * np.array([1.45, 1.36, 1.24]), f); uloz(f, "hlina"); normaly(gaussian_filter(h, .8, mode="wrap"), .55, "hlina-n")
# štrk
h = fbm(1, 30, 400, 11) * .6; h -= h.min(); i = np.full((n, n), .3); h, i = hrudky(h, i, 7000, 6, 34, 13, .5, .8)
p = np.array([[.60, .57, .53], [.47, .46, .45], [.70, .65, .57], [.40, .38, .37], [.56, .49, .42], [.64, .62, .60]]); f = p[(i * 5.99).astype(int)] * (.85 + .3 * ((i * 37) % 1))[..., None] * (1 + .05 * fbm(.7, 60, 500, 14))[..., None]
uloz(f * tienenie(h, 9)[..., None] * tienenie(h, 3)[..., None], "strk"); normaly(gaussian_filter(h, .8, mode="wrap"), .5, "strk-n")

# ---------- zeleň ----------
def strom(W, H, seed, odtien, druh="list"):
    """koruna z chumáčov lístia: listnáč (ovál od zeme), smrek (kužeľ z poschodí) alebo ker"""
    r = np.random.default_rng(seed); S = 2; im = Image.new("RGBA", (W * S, H * S), (int(odtien[0] * 40), int(odtien[1] * 48), int(odtien[2] * 24), 0)); d = ImageDraw.Draw(im); w, v = W * S, H * S; ch = []
    if druh != "ker": d.polygon([(w * .485, v), (w * .515, v), (w * .505, v * .4), (w * .495, v * .4)], fill=(44, 34, 26, 255))
    if druh == "smrek":
        for t in np.linspace(0, 1, 24):
            s = w * (.02 + .235 * t ** .9) * r.uniform(.85, 1.1)
            for q in range(3 + int(t * 9)): u = r.uniform(-1, 1); ch.append((w / 2 + u * s, v * (.04 + .86 * t) + abs(u) * v * .035, w * .034, .8 - .5 * abs(u) * (u > 0) + r.normal(0, .1)))
    else:
        cy, ry, rx = (.62, .33, .44) if druh == "ker" else (.45, .40, .36); f = r.random(6) * 6.28
        for q in range(125):
            a = r.random() * 6.28; k = np.sqrt(r.random()) * (.86 + .14 * np.sin(a * 3 + f[0]) + .1 * np.sin(a * 5 + f[1])); X, Y = np.cos(a) * k, np.sin(a) * k
            ch.append((w * (.5 + X * rx * (1 - .18 * max(-Y, 0))), v * (cy + Y * ry), w * r.uniform(.05, .095), .52 - .42 * Y - .22 * X + r.normal(0, .1)))
    r.shuffle(ch); ch.sort(key=lambda c: c[3]); sm = druh == "smrek"
    for X, Y, R, sv in ch:
        for _ in range(190 if sm else 260):
            a = r.random() * 6.28; q = R * r.random() ** .45; x, y = X + np.cos(a) * q * (1.5 if sm else 1.1), Y + np.sin(a) * q * (.8 if sm else .9)
            if not (4 < x < w - 4 and 4 < y < v * .99): continue
            s = np.clip(sv - .30 * np.sin(a) * q / R - .1 * np.cos(a) * q / R + r.normal(0, .13), 0, 1); c = (np.array([17, 26, 11]) * (1 - s) + (np.array([84, 102, 52]) if sm else np.array([138, 150, 56])) * s) * odtien; e = r.uniform(2.8, 5.8); t = r.normal(1.2, .5) if sm else r.random() * 3.14; dx, dy = np.cos(t) * e, np.sin(t) * e; o = .5 if not sm else .25
            d.polygon([(x - dx, y - dy), (x + dy * o, y - dx * o), (x + dx, y + dy), (x - dy * o, y + dx * o)], fill=(*[int(np.clip(z, 0, 255)) for z in c], 255))
    return im.resize((W, H), Image.LANCZOS)
def trs(W, H, seed):
    r = np.random.default_rng(seed); S = 2; im = Image.new("RGBA", (W * S, H * S), (70, 80, 35, 0)); d = ImageDraw.Draw(im)
    for q in range(150):
        x = W * S * (.5 + r.normal(0, .15)); l = H * S * r.uniform(.35, .95) * (1 - abs(x / (W * S) - .5)); k = r.normal(0, .3) + (x / (W * S) - .5) * 1.2; y0 = H * S; P = [(x + k * l * t * t, y0 - l * t) for t in np.linspace(0, 1, 7)]; s = r.random()
        c = tuple(int(z) for z in (np.array([62, 78, 30]) * (1 - s) + np.array([170, 160, 82]) * s)); hr = r.uniform(3, 6)
        d.polygon([(p[0] - hr * (1 - t / 6) / 2, p[1]) for t, p in enumerate(P)] + [(p[0] + hr * (1 - t / 6) / 2, p[1]) for t, p in reversed(list(enumerate(P)))], fill=(*c, 255))
    return im.resize((W, H), Image.LANCZOS)
O = [(1, 1, 1), (.86, .98, .9), (1.12, 1.02, .8), (.92, .94, 1)]; S = [strom(512, 512, 40 + k, np.array(o), "smrek" if k == 3 else "list") for k, o in enumerate(O)]
A = Image.new("RGBA", (2048, 768), (60, 66, 30, 0))
for k, s in enumerate(S): A.paste(s, (k * 512, 0))
for k in range(4): A.paste(strom(512, 256, 60 + k, np.array(O[k]), "ker") if k < 2 else trs(512, 256, 70 + k), (k * 512, 512))
A.save("public/film/zelen.webp", quality=82, alpha_quality=90)
# pás lesa dookola
r = np.random.default_rng(9); W, H = 4096, 384; P = Image.new("RGBA", (W, H), (50, 58, 30, 0))
for vrstva in range(4):
    for q in range(70):
        s = S[r.integers(4)]; k = int(r.uniform(150, 265) * (1 - vrstva * .13)); t = s.resize((int(k * r.uniform(.8, 1.15)), k), Image.LANCZOS); t = t.transpose(Image.FLIP_LEFT_RIGHT) if r.random() < .5 else t
        a = np.asarray(t).astype(float); a[..., :3] = a[..., :3] * (.72 + .12 * vrstva) + np.array([150, 125, 105]) * (.24 - .07 * vrstva); t = Image.fromarray(a.clip(0, 255).astype(np.uint8)); x = r.integers(W); y = H - k + int(k * .16)
        for X in (x, x - W): P.alpha_composite(t, (max(X, 0), y), (max(-X, 0), 0)) if X < W and X + t.width > 0 else None
a = np.asarray(P).copy(); a[-70:, :, 3] = np.maximum(a[-70:, :, 3], np.linspace(0, 1, 70)[:, None] ** .3 * 255); Image.fromarray(a).save("public/film/les.webp", quality=80, alpha_quality=85)
