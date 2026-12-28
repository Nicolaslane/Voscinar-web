"""Zloží záber: pohyblivý výrez cez kvalitné pozadie, prach, oblaky v pohybe, tónovanie a kódovanie.
python spoj.py EXPORT PODKLADY PRIECINOK scena vystup.mp4 [krok]"""
import sys, os, json, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sklad import Post, nacitaj, f4
from scipy.ndimage import gaussian_filter, maximum_filter, zoom
EX, PO, D, SC, VON = sys.argv[1:6]; SC = int(SC); KR = int(sys.argv[6]) if len(sys.argv) > 6 else 2
J = json.load(open(f"{EX}/{SC}.json")); K = json.load(open(f"{D}/kam.json")); P = Post(D + "/kam.json", PO + "/tx/h_kloppenheim_06_puresky.jpg", float(open(PO + "/tx/slnko_u.txt").read()))
W, H = K["rx"], K["ry"]; pl, pz = nacitaj(D + "/plan.exr"); sn = sorted(int(f[1:4]) for f in os.listdir(D) if f.startswith("f") and f.endswith(".exr") and int(f[1:4]) % KR == 0); FPS = J["nast"]["fps"]
Mi = np.array(K["M"]).T; kp = np.array(K["poz"]); fy = H / 2 / np.tan(np.radians(K["fov"] / 2)); S = np.array(K["slnko"])
def premiet(p): q = (p - kp) @ Mi.T; return q[:, 0] / -q[:, 2] * fy + W / 2, H / 2 - q[:, 1] / -q[:, 2] * fy, -q[:, 2]
# prach: mäkké obláčiky v priestore, zakryté tým, čo je pred nimi
R = np.random.default_rng(SC + 3); q = R.normal(size=(6, 96, 96)); DYM = []
yy, xx = np.mgrid[-1:1:96j, -1:1:96j]
for k in range(6): s = sum(gaussian_filter(q[k], r) / gaussian_filter(q[k], r).std() * w for r, w in ((12, 1.), (6, .6), (3, .3))); DYM.append((np.clip(1 - np.hypot(xx, yy), 0, 1) ** 1.3 * np.clip(.62 + .28 * s, 0, 1.3)).astype(f4))
cast = []; zr = J["prachy"]
def krok_prach(k):
    for x, y, z, sila, roz, kam in zr[min(k, len(zr) - 1)]:
        if R.random() < min(.9, sila * .75): cast.append(dict(p=np.array([x + (R.random() - .5) * 2 * roz, -(z + (R.random() - .5) * 2 * roz), y + R.random() * .3]), v=np.array([(R.random() - .25) * .7, (R.random() - .4) * .5, .18 + R.random() * .35]), r=.35 + roz * .55 * R.random(), t=0., T=2.2 + R.random() * 2.4, s=sila * .5, k=int(R.integers(6)), o=int(R.integers(4))))
    for c in cast: c["t"] += 1 / FPS; c["p"] += c["v"] / FPS; c["v"][2] *= .985; c["r"] += .42 / FPS
    cast[:] = [c for c in cast if c["t"] < c["T"]]
def prach(z):
    o = np.zeros((H, W, 4), f4)
    if not cast: return o
    x, y, d = premiet(np.array([c["p"] for c in cast]))
    for i in np.argsort(-d):
        c = cast[i]; r = c["r"] * fy / max(d[i], .5)
        if d[i] < 2 or r < 1.5 or r > H * .6: continue
        x0, x1, y0, y1 = int(max(0, x[i] - r)), int(min(W, x[i] + r)), int(max(0, y[i] - r)), int(min(H, y[i] + r))
        if x1 <= x0 or y1 <= y0: continue
        f = c["t"] / c["T"]; a = c["s"] * min(1, f * 7) * (1 - f) ** 1.3 * min(1, (d[i] - 2) / 4); u = ((np.arange(x0, x1) - x[i]) / r * .5 + .5) * 95; v = ((np.arange(y0, y1) - y[i]) / r * .5 + .5) * 95; m = np.rot90(DYM[c["k"]], c["o"])[np.clip(v, 0, 95).astype(int)][:, np.clip(u, 0, 95).astype(int)]
        s_ = np.s_[y0:y1, x0:x1]; m = m * a * np.clip((np.minimum(z[s_], 1e5) - d[i]) / .9 + .5, 0, 1); g = P.sl[s_][..., None]; b = np.array([.42, .30, .20], f4) * .75 + np.array([.95, .50, .20], f4) * g ** 4; o[s_] = o[s_] * (1 - m[..., None]) + np.dstack([b * m[..., None], m])
    o = np.dstack([gaussian_filter(o[..., i], 1.5) for i in range(4)]); return o
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb48le", "-s", f"{W}x{H}", "-r", str(FPS / KR), "-i", "-", "-c:v", "ffv1", VON.replace(".mp4", ".mkv")], stdin=subprocess.PIPE)
for k in range(-40, 0): krok_prach(-k % 40)
pred = -1; ts = os.environ.get("NAHLAD"); lum = lambda c: np.log(c[..., :3].mean(-1) + .02)
for n in sn:
    for k in range(pred + 1, n + 1): krok_prach(k)
    pred = n; a, z, r0 = pl.copy(), pz.copy(), np.zeros((H, W), bool)
    for d in "gf":
        if not os.path.exists(f"{D}/{d}{n:03d}.exr"): continue
        a_, z_ = nacitaj(f"{D}/{d}{n:03d}.exr"); r = np.zeros((H, W), bool); j, i = np.nonzero(a_[..., 3] > .5); r[j.min():j.max() + 1, i.min():i.max() + 1] = True
        r &= ~((a_[..., 3] <= 0) & (z_ > 1e9) & (pz < 1e9)); a[r] = a_[r]; z[r] = z_[r]; r0 |= r # prázdny okraj výrezu patrí pozadiu
    # zmena oproti pozadiu: farba, hĺbka alebo priehľadnosť
    dz = np.abs(np.minimum(z, 500) - np.minimum(pz, 500)) > np.maximum(.03, pz * .004); dc = gaussian_filter(np.abs(lum(a) - lum(pl)), 1.6); m = np.maximum(maximum_filter(dz.astype(f4), 5), np.clip((dc - .045) / .06, 0, 1)); m = gaussian_filter(maximum_filter(m, 5), 1.6); kr = np.zeros((H, W), f4); kr[r0] = 1; ok = np.minimum(1, gaussian_filter(kr, 3) * 2 - 1).clip(0, 1) if not r0.all() else kr
    m = (m * np.maximum(ok, dz * kr))[..., None]; c = pl * (1 - m) + a * m; zz = np.where(m[..., 0] > .5, z, pz); o = P(c, zz, prach=prach(zz), posun=-n / FPS * .00012)
    g = np.random.default_rng(n).normal(size=(H, W, 1)).astype(f4); o = np.clip(o + gaussian_filter(g, (.6, .6, 0)) * .010 * (1 - np.abs(o.mean(-1, keepdims=True) * 2 - 1) * .6), 0, 1); ff.stdin.write((o * 65535).astype("<u2").tobytes())
    if ts: from PIL import Image; Image.fromarray((o * 255 + .5).astype("uint8")).save(f"{D}/n{n:03d}.png")
ff.stdin.close(); ff.wait(); print("hotovo", len(sn))
