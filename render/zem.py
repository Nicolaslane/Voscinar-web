"""Zem pre filmový render: vrstvy (ornica, hlina, piesok, štrk, íl), tvrdé, rozkopané a mokré miesta,
kaluže, hrudy, kamienky, praskliny a odtlačky pásov a pneumatík. Všetko v metroch, súradnice x, y hore, z ku kamere."""
import numpy as np
f4 = np.float32
kr = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)).astype(f4)
mix = lambda a, b, t: a + (b - a) * t

# ---------- šumy ----------
def _h(ix, iy, iz, s):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1103515245 + 12345) & 0xffffffff; n ^= n >> 16; n = (n * 2654435761) & 0xffffffff
    return ((n >> 8) & 0xffffff).astype(f4) / 16777216.
def sum2(x, z, m, s=0):
    X, Z = x * m, z * m; i, j = np.floor(X), np.floor(Z); f, g = X - i, Z - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); o = np.zeros_like(i)
    return mix(mix(_h(i, o, j, s), _h(i + 1, o, j, s), f), mix(_h(i, o, j + 1, s), _h(i + 1, o, j + 1, s), f), g).astype(f4) - .5
def sum3(p, m, s=0):
    q = p * m; i = np.floor(q); f = q - i; f = f * f * (3 - 2 * f); v = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): v = v + _h(i[:, 0] + a, i[:, 1] + b, i[:, 2] + c, s) * np.abs(1 - a - f[:, 0]) * np.abs(1 - b - f[:, 1]) * np.abs(1 - c - f[:, 2])
    return v.astype(f4) - .5
def fbm2(x, z, m, n=4, s=0): return sum(sum2(x + 13.7 * k, z - 9.1 * k, m * 2 ** k, s + k) / 2 ** k for k in range(n))
def fbm3(p, m, n=4, s=0): return sum(sum3(p + 7.3 * k, m * 2 ** k, s + k) / 2 ** k for k in range(n))
def bunky(x, z, m, s=0):
    """vzdialenosť k najbližšiemu a druhému jadru bunky + náhodné číslo bunky"""
    X, Z = x * m, z * m; i, j = np.floor(X), np.floor(Z); a = np.full(X.shape, 9, f4); b = a.copy(); r = np.zeros(X.shape, f4); o = np.zeros_like(i)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            I, J = i + di, j + dj; d = np.hypot(I + _h(I, o, J, s) - X, J + _h(I, o + 1, J, s) - Z).astype(f4); n = d < a; b = np.where(n, a, np.minimum(b, d)); r = np.where(n, _h(I, o + 2, J, s), r); a = np.where(n, d, a)
    return a, b, r
def hrudy2(x, z, m, s, podiel=.6):
    """zaoblené hrudy: výška 0–1"""
    a, b, r = bunky(x, z, m, s); v = np.sqrt(np.clip(1 - (a / (.36 + .28 * r)) ** 2, 0, 1)); return np.where(r < podiel, v * (.5 + .5 * r / podiel), 0).astype(f4)

# ---------- vrstvy pôdy (farby lineárne, podľa Munsellovej škály) ----------
F = dict(ornica=(.058, .038, .023), hlina=(.250, .138, .058), svetla=(.330, .215, .115), piesok=(.470, .335, .175), strk=(.250, .205, .155), il=(.172, .150, .112), modry=(.128, .124, .100), hrdza=(.300, .105, .024))
F = {k: np.array(v, f4) for k, v in F.items()}
# (hĺbka spodku vrstvy, druh, podiel kameňa)
PROFIL = [(.32, "ornica", .02), (1.05, "hlina", .05), (1.55, "svetla", .05), (2.15, "piesok", .12), (3.05, "strk", .95), (4.1, "svetla", .1), (4.9, "il", .03), (5.7, "strk", .8), (99, "modry", .05)]
def vrstvy(p, top, mierka=1.):
    """farba, podiel kameňa a drsnosť podľa hĺbky pod pôvodným povrchom"""
    x, y, z = p.T; vl = fbm2(x + z * .3, z - x * .3, .13, 3, 5) * .55 + sum3(p * np.array([1, 2.2, 1], f4), 1.1, 6) * .16 + sum3(p, 4.5, 7) * .07
    d = (top - y) / mierka + vl; n = len(p); C = np.zeros((n, 3), f4); K = np.zeros(n, f4); pred = np.full(n, 1., f4); ost = .035; zac = -99
    for i, (kon, druh, kam) in enumerate(PROFIL):
        w = kr(zac - ost, zac + ost, d) * (1 - kr(kon - ost, kon + ost, d)); C += F[druh] * w[:, None]; K += kam * w; zac = kon
        if druh in ("il", "modry"): h = kr(.13, .3, sum3(p, 2.6, 21) + sum3(p, 9., 22) * .5) * w; C += (F["hrdza"] - F[druh]) * (h * .55)[:, None]
        if druh == "piesok": C *= (1 + w * np.sin(d * 46 + vl * 22) * .10)[:, None]
    return C, K, d

# ---------- odtlačky ----------
def stopy(x, z, telesa, tvrd, sila=1.):
    """zmena výšky od pásov a pneumatík, maska stopy"""
    H = np.zeros(x.shape, f4); MA = np.zeros(x.shape, f4)
    for q in telesa:
        M = np.array(q["M"]).reshape(4, 4).T; c = M[[0, 2], 3]; v = M[[0, 2], 2]; v = v / np.hypot(*v); lat0 = (x - c[0]) * v[1] - (z - c[1]) * v[0]; s0 = (x - c[0]) * v[0] + (z - c[1]) * v[1]; zak = q.get("zakr", 0.)
        for prejazd in range(q.get("prejazdy", 2)):
            lat = lat0 - (0 if prejazd == 0 else .35 * (-1) ** prejazd * prejazd) - zak * np.clip(np.abs(s0) - 3, 0, None) ** 2 * (1 if prejazd % 2 else .6); s = s0 + prejazd * .061; w = (1. if prejazd == 0 else .45) * kr(q.get("dlz", 14), q.get("dlz", 14) - 5, np.abs(s0 + q.get("pos", 0)))
            if q["typ"] == "pasovy":
                for o in (-1.125, 1.125):
                    u = lat - o; m = kr(.325, .285, np.abs(u)); f = (s / .1717) % 1; r = np.zeros(x.shape, f4)
                    for g in (.10, .5, .90): r = np.maximum(r, kr(.085, .025, np.abs(f - g)))
                    kont = kr(-.32, .02, sum2(x, z, 2.1, 31) + sum2(x, z, 7, 32) * .5 + .12); okr = kr(.30, .33, np.abs(u)) * kr(.44, .35, np.abs(u))
                    H += w * m * (-.010 - .020 * (1 - tvrd) - r * (.014 + .020 * (1 - tvrd)) * kont) + w * okr * .012 * (sum2(x, z, 9, 33) + .6); MA = np.maximum(MA, m * w * (.55 + .45 * r * kont))
            else:
                for o in ((-1.14, -.80, .80, 1.14) if q["typ"] == "kolesovy" else (-1.03, .0, 1.03)[::2]):
                    u = (lat - o) / .135; m = kr(1.06, .94, np.abs(u)); rad = np.where(u > 0, 0., .5); f = (s / .118 + rad + np.abs(u) * .35) % 1; b = kr(.02, .10, f) * kr(.70, .62, f) * kr(.05, .14, np.abs(u)); kont = kr(-.34, .0, sum2(x, z, 2.4, 35) + sum2(x, z, 8, 36) * .5 + .12)
                    H += w * m * (-.007 - .016 * (1 - tvrd) - b * (.011 + .016 * (1 - tvrd)) * kont); MA = np.maximum(MA, m * w * (.5 + .5 * b * kont))
    return H * sila, MA

# ---------- povrch ----------
def zony(x, z, sx, seed):
    """tvrdá zem je základ; rozkopané a mokré miesta tvoria nepravidelné škvrny"""
    X = x + sx; a = fbm2(X, z, .16, 3, 40 + seed); b = fbm2(X + 90, z - 40, .13, 3, 60 + seed); r = kr(.08, .22, a); m = kr(.02, .26, b) * (1 - r * .6); return r, m
def detail(x, z, r, m, strk, sx, jemne=1.):
    """drobný reliéf podľa druhu povrchu (len vo vodorovných miestach)"""
    X = x + sx; tv = np.clip(1 - r - m, 0, 1)
    h = fbm2(X, z, 1.3, 5, 3) * (.030 * tv + .07 * r + .03 * m) + fbm2(X, z, 9, 3, 9) * .006
    a, b, q = bunky(X + sum2(X, z, 3, 2) * .2, z, 3.1, 8); pr = kr(.055, .0, b - a) * kr(.0, .25, sum2(X, z, .33, 12) + .05) * tv; h -= pr * .014  # vyschnuté praskliny
    # rozrytá zem: hranaté hrudy veľmi rôznych veľkostí v drobnej drvi
    wx, wz = X + sum2(X, z, 6, 81) * .16 + sum2(X, z, 15, 83) * .05, z + sum2(X, z, 6, 82) * .16 + sum2(X, z, 15, 84) * .05; hr = lambda m, s, p: np.minimum(1, hrudy2(wx, wz, m, s, p) * 1.7) ** .85 * (.35 + 1.1 * _h(np.floor(X * m * .6), 0 * X, np.floor(z * m * .6), s + 5))
    h += r * (np.maximum(hr(2.6, 70, .22) * .115, hr(5.2, 71, .38) * .085) + hr(11, 72, .55) * .034 + hr(26, 78, .7) * .016 + fbm2(X, z, 4, 4, 79) * .05)
    h += (1 - m * .7) * (hrudy2(X, z, 15, 73, .10) * .016 + hrudy2(X, z, 34, 74, .16) * .008)  # vtlačené kamienky
    h += strk * (hrudy2(X, z, 11, 75, .9) * .06 + hrudy2(X, z, 23, 76, .9) * .03)
    return h.astype(f4), pr

def rozdel(P, T, dl, extra=None, kol=9):
    """delí hrany dlhšie než dl(stred) – sieť ostáva súvislá aj na zvislých stenách výkopu"""
    E = extra
    for _ in range(kol):
        e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); s = np.sort(e, 1).astype(np.int64); kl = s[:, 0] * len(P) + s[:, 1]; u, inv = np.unique(kl, return_inverse=True); a, b = (u // len(P)), (u % len(P)); d = P[a] - P[b]; st = (P[a] + P[b]) / 2; del_ = np.sqrt((d ** 2).sum(1)) > dl(st)
        if not del_.any(): break
        nove = np.full(len(u), -1, np.int64); nove[del_] = len(P) + np.arange(del_.sum()); P = np.concatenate([P, st[del_]]).astype(f4); E = None if E is None else np.concatenate([E, (E[a[del_]] + E[b[del_]]) / 2]).astype(f4)
        N = nove[inv].reshape(3, -1).T; k = (N >= 0) @ np.array([1, 2, 4]); A, B, C = T.T; X, Y, Z = N.T; von = [T[k == 0]]; S = lambda m, *t: von.extend(np.stack([q[m] for q in w], 1) for w in t)
        S(k == 7, (A, X, Z), (X, B, Y), (Z, Y, C), (X, Y, Z)); S(k == 1, (A, X, C), (X, B, C)); S(k == 2, (A, B, Y), (A, Y, C)); S(k == 4, (A, B, Z), (Z, B, C))
        S(k == 3, (X, B, Y), (A, X, Y), (A, Y, C)); S(k == 6, (Z, Y, C), (A, B, Y), (A, Y, Z)); S(k == 5, (A, X, Z), (X, B, C), (X, C, Z)); T = np.concatenate(von)
    return P, T, E
def normaly(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for i in range(3):
        for c in range(3): N[:, c] += np.bincount(T[:, i], n[:, c], len(P)).astype(f4)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def mriezka(X, Z, Y, von=None):
    n, k = len(X), len(Z); P = np.stack([np.tile(X, k), Y.ravel(), np.repeat(Z, n)], 1).astype(f4); a = (np.arange(k - 1)[:, None] * n + np.arange(n - 1)).ravel()
    if von is not None: a = a[~von.ravel()]
    T = np.concatenate([np.stack([a, a + n, a + 1], 1), np.stack([a + 1, a + n, a + n + 1], 1)]); return P, T.astype(np.int64)

def ofarbi(P, N, sc, r, m, strk, trava, stopa=0, prask=0, cerstva=0.):
    """farba, drsnosť, podiel štrkovej textúry pre každý vrchol"""
    x, y, z = P.T; sx = sc["sx"]; L, K, d = vrstvy(P * np.array([1, 1, 1], f4) + np.array([sx, 0, 0], f4), sc["top"]); L = L.copy(); ny = N[:, 1]
    # ušliapaný povrch: zmes hliny, prachu a štrku; na dne výkopu presvitá vrstva
    sk = fbm2(x + sx, z, .55, 4, 14); po = mix(F["hlina"], F["svetla"], (kr(-.4, .5, sk + r * -.3) * .75)[:, None]) * (1 + sum2(x + sx, z, 2.3, 15) * .22)[:, None]
    rov = kr(.80, .95, ny) * (1 - cerstva); vk = kr(.25, .8, d) * kr(-.3, -.8, y - sc["dno"]) if sc["vykop"] else 0 * y; C = mix(L, po, (rov * (1 - .72 * vk))[:, None]); K = mix(K, .22 + .25 * kr(.1, .5, sk), rov * (1 - .72 * vk))
    if sc["kopa"] is not None: # vysypaná zemina: zmes vrstiev
        q = kr(.06, .22, y - sc["kopa"]); a = kr(-.1, .1, sum3(P, 1.4, 50)); b = kr(.05, .2, sum3(P, 2.1, 51)); g = kr(.12, .24, sum3(P, 1.7, 52)); Z = mix(mix(mix(F["hlina"], F["svetla"], a[:, None]), F["il"], (b * .7)[:, None]), F["ornica"], (g * .7)[:, None]); C = mix(C, Z, q[:, None]); K = mix(K, .15, q)
    C = C * mix(1., .60, r * rov)[:, None]                                        # čerstvo rozrytá je vlhkejšia a tmavšia
    prach = np.clip(ny, 0, 1) * (1 - r) * (1 - m); C = C * (1 + .16 * prach * (sum2(x + sx, z, 5, 16) + .4))[:, None]
    C = C * (1 - .30 * np.asarray(stopa) * (1 - .4 * m))[..., None]; C = C * (1 - .45 * np.asarray(prask))[..., None]
    C = mix(C, F["strk"] * 1.15 * (1 + sum2(x, z, 13, 17)[:, None] * .5), kr(.3, .7, strk + sum2(x, z, 4, 18) * .4)[:, None]); K = np.maximum(K, strk)
    st = 1 - rov; stek = kr(.0, .4, sum3(P * np.array([1.3, .3, 1.3], f4), 1., 54)) * st; C = C * (1 - .16 * stek)[:, None] * (1 + st * (sum3(P * np.array([.5, 7, .5], f4), 1., 55) * .22 + sum3(P, 6., 56) * .25))[:, None] # zatečené pásy na stenách
    vlhk = np.clip(m * 1.15, 0, 1); 
    if sc["voda"] is not None: vlhk = np.maximum(vlhk, kr(.45, .02, y - sc["voda"]))
    if sc["vykop"]: vlhk = np.maximum(vlhk, .75 * kr(1.6, 4.8, d) * (1 - .5 * rov))
    C = C * mix(1., .50, vlhk)[:, None]; dr = mix(.95, .34, vlhk ** 1.5)
    tr = trava * kr(.75, .9, ny) * kr(-.28, .1, fbm2(x + sx, z, .5, 3, 19) + .12); C = mix(C, np.array([.085, .092, .026], f4) * (1 + sum2(x, z, 1.7, 20)[:, None] * .9), tr[:, None]); dr = mix(dr, .95, tr)
    return np.clip(C, .004, .9).astype(f4), dr.astype(f4), np.clip(K, 0, 1).astype(f4)

def kaluze(x0, x1, z0, z1, sx, seed, vyska, zakaz, n=26):
    """miesta s vodou: stred, polomery, natočenie a hladina"""
    g = np.random.default_rng(seed); o = []
    for _ in range(900):
        if len(o) >= n: break
        x, z = g.uniform(x0, x1), g.uniform(z0, z1); R = .35 + g.random() ** 2 * 1.5; a = np.linspace(0, 6.28, 9)[:-1]; X = np.r_[x, x + np.cos(a) * R]; Z = np.r_[z, z + np.sin(a) * R]
        if zony(np.array([x], f4), np.array([z], f4), sx, seed)[1][0] < .45 or zakaz(X, Z) or any(np.hypot(x - q[0], z - q[1]) < (R + q[2]) * 1.1 for q in o): continue
        y = vyska(X, Z)
        if np.ptp(y) > .16: continue
        o.append((x, z, R, .45 + g.random() * .4, g.random() * 3.14, float(y.mean()) - .012))
    return o
def tvar_kaluze(x, z, q, sx):
    cx, cz, R, s, a, y = q; c, k = np.cos(a), np.sin(a); u = ((x - cx) * c + (z - cz) * k) / R; v = (-(x - cx) * k + (z - cz) * c) / (R * s); return np.hypot(u, v) + fbm2(x + sx, z, 1.1 / R ** .5, 3, 77) * .9
