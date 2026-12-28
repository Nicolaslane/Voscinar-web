"""Filmové spracovanie: obloha, opar, prach, tónovanie, žiara, vinetácia."""
import numpy as np, json, OpenEXR, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
Image.MAX_IMAGE_PIXELS = None
f4 = np.float32
def nacitaj(p):
    k = {n: v.pixels for q in OpenEXR.File(p).parts for n, v in q.channels.items()}; al = next(v for n, v in k.items() if "Combined" in n); z = next((v for n, v in k.items() if "Depth" in n), None)
    return al.astype(f4), None if z is None else z.astype(f4)
class Post:
    def __init__(s, kam, nebo, u):
        s.k = json.load(open(kam)); K = s.k; M = np.array(K["M"]); W, H = K["rx"], K["ry"]; t = np.tan(np.radians(K["fov"] / 2)); x, y = np.meshgrid((np.arange(W) + .5) / W * 2 - 1, 1 - (np.arange(H) + .5) / H * 2); d = np.stack([x * t * W / H, y * t, -np.ones_like(x)], -1); s.zk = 1 / np.linalg.norm(d, axis=-1).astype(f4); d /= np.linalg.norm(d, axis=-1, keepdims=True); d = d @ M.T; S = np.array(K["slnko"]); s.sl = np.clip(d @ S, 0, 1).astype(f4)
        az = np.arctan2(d[..., 1], d[..., 0]) - np.arctan2(S[1], S[0]); az = (az + np.pi) % (2 * np.pi) - np.pi; ac = az[H // 2, W // 2]; az = az - (ac - np.clip(ac, -.70, .70)); el = np.degrees(np.arcsin(d[..., 2])); s.nebo = np.asarray(Image.open(nebo).convert("RGB")).astype(f4) / 255; h, w = s.nebo.shape[:2]; s.uv = (az, np.clip(90 - np.maximum(el - 1.5, .4), 0, 89.6) / 180 * h, u, w); s.el = el.astype(f4)
        s.dvz = d.astype(f4)
    def obloha(s, posun=0.):
        az, v, u, w = s.uv; x = ((u - az / (2 * np.pi) + posun) % 1) * w; o = np.stack([map_coordinates(s.nebo[..., c], [v, x], order=1, mode="wrap") for c in range(3)], -1); o = ((o + .055) / 1.055) ** 2.4
        return o * 1.25
    def __call__(s, rgba, z, expo=1.22, prach=None, posun=0., hust=.0034, zrno=0):
        c, a = np.maximum(rgba[..., :3], 0), np.clip(rgba[..., 3:4], 0, 1); g = s.sl[..., None]; op = np.array([.56, .44, .33], f4) * (.50 + 1.15 * g ** 5) + np.array([.55, .26, .08], f4) * g ** 40 * 1.6
        n = s.obloha(posun) + np.array([.9, .42, .13], f4) * g ** 60 * .5; hz = np.exp(-np.maximum(s.el, 0) / 5.)[..., None] * .55; n = n * (1 - hz) + op * hz
        if z is not None: dd = np.where(z > 1e6, 1e6, z); f = (1 - np.exp(-np.maximum(dd - 6, 0) * hust))[..., None]; c = c * (1 - f) + op * f * a
        o = c + n * (1 - a)
        if prach is not None: o = o * (1 - prach[..., 3:4]) + prach[..., :3]
        o = o * expo * np.array([1.045, 1., .93], f4); b = np.maximum(o - 1., 0); H = o.shape[0]; zi = sum(gaussian_filter(b, (H * q, H * q, 0)) * w for q, w in ((.004, .22), (.018, .14), (.06, .10))); o = o + zi
        # filmová krivka (ACES podľa Hilla)
        A = np.array([[.59719, .35458, .04823], [.07600, .90834, .01566], [.02840, .13383, .83777]], f4); B = np.array([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], f4); q = o @ A.T; q = (q * (q + .0245786) - .000090537) / (q * (.983729 * q + .4329510) + .238081); o = np.clip(q @ B.T, 0, 1)
        o = np.where(o <= .0031308, o * 12.92, 1.055 * o ** (1 / 2.4) - .055); h, w = o.shape[:2]; y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; o *= (1 - .16 * np.clip((x ** 2 + y ** 2) / 2, 0, 1) ** 1.3)[..., None]
        return np.clip(o, 0, 1).astype(f4)
if __name__ == "__main__":
    P, exr, von = sys.argv[1:4]; import os; d = os.path.dirname(exr); a, z = nacitaj(exr); p = Post(d + "/kam.json", P + "/tx/h_kloppenheim_06_puresky.jpg", float(open(P + "/tx/slnko_u.txt").read())); Image.fromarray((p(a, z) * 255 + .5).astype("uint8")).save(von)
