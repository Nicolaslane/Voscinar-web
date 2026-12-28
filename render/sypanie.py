"""Zemina a štrk padajúce z lyžice: samostatná priehľadná vrstva pri plnej frekvencii, zakrytá tým, čo je pred ňou.
python sypanie.py EXPORT PRIECINOK scena vystup.mkv [krok]"""
import sys, os, json, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sklad import nacitaj
from PIL import Image, ImageDraw
EX, D, SC, VON = sys.argv[1:5]; SC = int(SC); KR = int(sys.argv[5]) if len(sys.argv) > 5 else 2
J = json.load(open(f"{EX}/{SC}.json")); K = json.load(open(f"{D}/kam.json")); W, H = K["rx"], K["ry"]; FPS = J["nast"]["fps"]; N = 3
Mi = np.array(K["M"]).T; kp = np.array(K["poz"]); fy = H / 2 / np.tan(np.radians(K["fov"] / 2))
def premiet(p): q = (p - kp) @ Mi.T; return q[:, 0] / -q[:, 2] * fy + W / 2, H / 2 - q[:, 1] / -q[:, 2] * fy, -q[:, 2]
zr = J["prachy"]; R = np.random.default_rng(SC + 11)
def zdroje(k): return [q for q in zr[min(k, len(zr) - 1)] if q[5] == 1 and abs(q[4] - .55) < 1e-3]  # vysýpanie z lyžice
if not any(zdroje(k) for k in range(len(zr))): sys.exit(print("nic sa nesype"))
A = dict(p=np.zeros((0, 3)), v=np.zeros((0, 3)), r=np.zeros(0), c=np.zeros((0, 3)), t=np.zeros(0)); dlz = 0; pl, pz = nacitaj(D + "/plan.exr")
sn = sorted(int(f[1:4]) for f in os.listdir(D) if f[0] == "f" and f.endswith(".exr") and int(f[1:4]) % KR == 0)
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "ffv1", "-pix_fmt", "bgra", VON], stdin=subprocess.PIPE)
def hlbka(n):
    z = pz.copy()
    for d in "gf":
        if os.path.exists(f"{D}/{d}{n:03d}.exr"): a_, z_ = nacitaj(f"{D}/{d}{n:03d}.exr"); r = ~((a_[..., 3] <= 0) & (z_ > 1e9)); z[r] = z_[r]
    return z
z = None; TV = R.uniform(.7, 1.25, (64, 8)); q = np.array(K["slnko"]) @ Mi.T; SX, SY = q[:2] / np.hypot(*q[:2])
for k in range(-30, sn[-1] + KR):
    zd = zdroje(k % len(zr)) if k < 0 else zdroje(k)
    dlz = dlz + 1 if zd else 0
    for x, y, zz, sila, roz, _ in zd:
        # najprv sa odtrhne masa, potom už len dosypáva; prietok kolíše
        m = int(1150 * np.clip((dlz - 5) / 6, 0, 1) * np.exp(-max(0, dlz - 15) / 7) * R.uniform(.55, 1.25)); kam = sila > .8
        s = R.normal(size=(m, 3)) * [.2, .2, .22]; r = .005 + .0065 * R.pareto(1.9, m); r = np.where(r > (.05 if kam else .065), R.uniform(.02, .05, m), r)
        baz = np.array([136, 114, 90.] if kam else [112, 76, 45.]); c = baz * R.uniform(.45, 1.05, (m, 1)) * (1 + R.normal(size=(m, 3)) * .03)
        A["p"] = np.vstack([A["p"], np.array([x, -zz, y + .55]) + s]); A["v"] = np.vstack([A["v"], R.normal(size=(m, 3)) * [.16, .16, .3] - [0, 0, .9]]); A["r"] = np.r_[A["r"], r]; A["c"] = np.vstack([A["c"], c]); A["t"] = np.r_[A["t"], R.random(m) / FPS]
        A["p"][-m:] += A["v"][-m:] * A["t"][-m:, None] if m else 0
    odpor = .35 + .02 / np.maximum(A["r"], .008); st = A["p"].copy(); A["v"] -= A["v"] * np.minimum(.9, odpor / FPS)[:, None]; A["v"][:, 2] -= 9.81 / FPS; A["p"] += A["v"] / FPS; A["t"] += 1 / FPS
    o = A["t"] < 1.5; st = st[o]; A = {q: w[o] for q, w in A.items()}
    if k < 0: continue
    if k % KR == 0 and k <= sn[-1] and os.path.exists(f"{D}/f{k:03d}.exr"): z = hlbka(k) if len(A["p"]) else None
    if len(A["p"]) and z is None: z = hlbka(k - k % KR)
    ob = np.zeros((H, W, 4), "uint8")
    if len(A["p"]):
        x1, y1, d = premiet(A["p"]); x0, y0, _ = premiet(A["p"] - (A["p"] - st) * .5); i, j = np.clip(x1, 0, W - 1).astype(int), np.clip(y1, 0, H - 1).astype(int)
        vid = (x1 >= 0) & (x1 < W) & (y1 >= 0) & (y1 < H) & (z[j, i] > d - .05); im = Image.new("RGBA", (W * N, H * N)); g = ImageDraw.Draw(im)
        for q in np.argsort(-d):
            if not vid[q]: continue
            r = A["r"][q] * fy / d[q] * N; c = tuple(int(v) for v in np.clip(A["c"][q], 0, 255)); al = int(255 * min(1, r / 1.0 + .25)); w = max(1, int(round(2 * r)))
            g.line([x0[q] * N, y0[q] * N, x1[q] * N, y1[q] * N], fill=c + (al,), width=w)
            if w > 4: # hruda: tmavé telo a osvetlená strana k slnku
                g.polygon([(x1[q] * N + np.cos(f) * r * u, y1[q] * N + np.sin(f) * r * u) for f, u in zip(np.arange(8) * .785, TV[q % 64])], fill=tuple(int(v * .5) for v in c) + (al,)); g.polygon([(x1[q] * N + SX * r * .3 + np.cos(f) * r * .66 * u, y1[q] * N - SY * r * .3 + np.sin(f) * r * .66 * u) for f, u in zip(np.arange(8) * .785, TV[(q * 7 + 3) % 64])], fill=tuple(min(255, int(v * 1.22)) for v in c) + (al,))
        q = np.asarray(im, "f4").reshape(H, N, W, N, 4) / 255; al = q[..., 3:]; s = (q[..., :3] * al).mean((1, 3)); al = al.mean((1, 3)); ob = (np.dstack([s / np.maximum(al, 1e-4), al * .95]) * 255 + .5).clip(0, 255).astype("uint8")
    ff.stdin.write(ob.tobytes())
ff.stdin.close(); ff.wait(); print("sypanie hotové")
