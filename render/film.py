"""Fyzikálny render záberov úvodného filmu (Blender Cycles ako knižnica bpy).
python film.py EXPORT PODKLADY VON scena kam|mobil SIRKAxVYSKA vzorky co   co: 'plan' (statické pozadie), 'test:5' (celý snímok), 'film:0:96:2' (od:do:krok)"""
import sys, os, json, math, time, numpy as np, bpy
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import zem as Z
from zem import kr, mix, f4
EX, PO, VON, SC, KAM, RES, SPP, CO = sys.argv[1:9]; SC = int(SC); RX, RY = map(int, RES.split("x")); SPP = int(SPP); T0 = time.time()
log = lambda *a: print(f"[{time.time() - T0:6.1f}]", *a, flush=True)
J = json.load(open(f"{EX}/{SC}.json")); B = open(f"{EX}/{SC}.bin", "rb").read()
def cast(i): c = J["casti"][i]; return np.frombuffer(B, {"f4": "<f4", "u4": "<u4", "u1": "u1"}[c["t"]], c["l"], c["o"])
kp, kc = np.array(J[KAM]["poz"], float), np.array(J[KAM]["ciel"], float); N_F = J["nast"]["n"]; px = 0.
KAMERY = {(1, 'kam'): ((11.6, 5.9, 19.4), (.5, 2.5, -1.5)), (1, 'mobil'): ((8.6, 6.8, 24.0), (-1.1, 2.4, -2)), (2, 'mobil'): ((4.6, 3.6, 14.2), (-.6, 1.9, -2.2)), (0, 'mobil'): ((21, 2.6, 8.6), (.9, 3.0, -.6))}  # doladené zábery
if (SC, KAM) in KAMERY: kp, kc = (np.array(q, float) for q in KAMERY[SC, KAM])
if SC == 0: px = float(cast(next(o for o in J["obj"] if "Podvozok" in o["cesta"])["M"]).reshape(-1, 16)[int(N_F * .6), 12]) - 1.
kp[0] += px; kc[0] += px; ck = np.array([kp], f4)
OS = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); osy = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype(f4)
HORE = .457 * 8
NAST = [dict(top=.35, dno=-9, vykop=False, kopa=.35, voda=None, slnko=(-.62, .27, -.60)),
        dict(top=HORE + .1, dno=0, vykop=False, kopa=None, voda=None, slnko=(-.80, .34, .28)),
        dict(top=.35, dno=-9, vykop=False, kopa=.55, voda=None, slnko=(-.82, .34, .22)),
        dict(top=6.7, dno=0, vykop=False, kopa=None, voda=None, slnko=(-.80, .32, .10)),
        dict(top=HORE + .1, dno=0, vykop=False, kopa=None, voda=-.75, slnko=(-.80, .30, .05)),
        dict(top=.12, dno=0, vykop=True, kopa=.28, voda=None, slnko=(-.55, .42, .50)),
        dict(top=.15, dno=0, vykop=True, kopa=.45, voda=None, slnko=(-.78, .42, .30))][SC]
sc = dict(NAST, sx=J["sx"]); seed = SC + 1; SL = np.array(sc["slnko"], float); SL /= np.linalg.norm(SL)
S = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------- materiály ----------
class Uz:
    def __init__(s, meno): s.m = bpy.data.materials.new(meno); s.t = s.m.node_tree; s.t.nodes.clear(); s.von = s.n("OutputMaterial")
    def n(s, typ, _v=None, **k):
        q = s.t.nodes.new("ShaderNode" + typ)
        for a, b in k.items(): setattr(q, a, b)
        for i, v in (_v or {}).items():
            if v is None: continue
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, q.inputs[i])
            else: q.inputs[i].default_value = v
        return q
    def mat(s, op, a, b=0., c=None, cl=False): return s.n("Math", {0: a, 1: b, **({2: c} if c is not None else {})}, operation=op, use_clamp=cl).outputs[0]
    def at(s, n): return s.n("Attribute", attribute_name=n)
    def ramp(s, v, a, b, c=0., d=1.): return s.n("MapRange", {"Value": v, "From Min": a, "From Max": b, "To Min": c, "To Max": d}, interpolation_type="SMOOTHSTEP").outputs[0]
    def farba(s, f, a, b, typ="MIX"): q = s.n("Mix", data_type="RGBA", blend_type=typ); [s.t.links.new(v, q.inputs[i]) if isinstance(v, bpy.types.NodeSocket) else setattr(q.inputs[i], "default_value", v) for i, v in ((0, f), (6, a), (7, b))]; return q.outputs[2]
    def sum(s, m, d=4., vec=None, r=.55): return s.n("TexNoise", {"Vector": vec, "Scale": m, "Detail": d, "Roughness": r}).outputs[0]
    def obr(s, cesta, m, vec, farba=True):
        i = bpy.data.images.load(cesta, check_existing=True); i.colorspace_settings.name = "sRGB" if farba else "Non-Color"; v = s.n("VectorMath", {0: vec, 3: m}, operation="SCALE").outputs[0]
        q = s.n("TexImage", {"Vector": v}, projection="BOX", projection_blend=.3); q.image = i; return q.outputs[0]
    def hotovo(s, sh): s.t.links.new(sh, s.von.inputs[0]); return s.m
v4 = lambda *c: (*c, 1.)
def m_kov(spin):
    u = Uz("kov" + str(spin)); g = u.n("NewGeometry"); o = u.n("TexCoord").outputs["Object"]; c = u.at("farba").outputs["Color"]; p = u.n("SeparateColor", {0: u.at("lesk").outputs["Color"]}); nz = u.n("SeparateXYZ", {0: g.outputs["Normal"]}).outputs[2]; wz = u.n("SeparateXYZ", {0: g.outputs["Position"]}).outputs[2]
    ao = u.n("AmbientOcclusion", {"Distance": .16}, samples=3).outputs[1]; sk = u.ramp(ao, .85, .35); n1 = u.sum(1.7, 6, o); n2 = u.sum(14, 5, o); n3 = u.sum(95, 2, o)
    # prach sadá zhora, v škárach a pri zemi; prerušovaný šumom
    zd = u.mat("ADD", u.mat("MULTIPLY", u.ramp(nz, .2, .95), .30 + .3 * spin), u.mat("MULTIPLY", sk, .50 + .3 * spin)); zd = u.mat("ADD", zd, u.mat("MULTIPLY", u.ramp(wz, 1.5 + spin, .1), .20 + .28 * spin)); zd = u.mat("ADD", zd, .04 + .16 * spin)
    d = u.mat("MULTIPLY", zd, u.mat("ADD", u.ramp(n1, .32, .68), u.mat("MULTIPLY", n2, .55)), cl=True); d = u.mat("MULTIPLY", d, u.ramp(n3, .1, .55, .6, 1.), cl=True)
    pf = u.farba(n2, v4(.21, .135, .078), v4(.37, .27, .175)); f = u.farba(d, c, pf); dr = u.n("MapRange", {"Value": d, "To Min": p.outputs[0], "To Max": .93}).outputs[0]; dr = u.mat("ADD", dr, u.mat("MULTIPLY", u.mat("SUBTRACT", n1, .5), .10), cl=True); ne = u.mat("SUBTRACT", 1., d)
    b = u.n("Bump", {"Height": u.mat("ADD", u.mat("MULTIPLY", n3, .10), u.mat("MULTIPLY", d, u.mat("MULTIPLY", n2, .5))), "Strength": .22, "Distance": .004}).outputs[0]
    return u.hotovo(u.n("BsdfPrincipled", {"Base Color": f, "Roughness": dr, "Metallic": u.mat("MULTIPLY", p.outputs[1], ne), "Coat Weight": u.mat("MULTIPLY", p.outputs[2], ne), "Coat Roughness": .045, "Normal": b}).outputs[0])
def m_sklo():
    u = Uz("Sklo"); fr = u.n("Fresnel", {"IOR": 1.52}).outputs[0]; o = u.n("TexCoord").outputs["Object"]; pr = u.mat("MULTIPLY", u.ramp(u.sum(2.2, 6, o), .5, .85), .16)
    a = u.n("MixShader", {0: u.mat("MULTIPLY", fr, 1.7, cl=True), 1: u.n("BsdfTransparent", {0: v4(.50, .56, .54)}).outputs[0], 2: u.n("BsdfGlossy", {"Color": v4(1, 1, 1), "Roughness": .008}).outputs[0]}).outputs[0]
    return u.hotovo(u.n("MixShader", {0: pr, 1: a, 2: u.n("BsdfDiffuse", {0: v4(.36, .27, .18)}).outputs[0]}).outputs[0])
def m_zem(meno="zem", bump=1.):
    u = Uz(meno); g = u.n("NewGeometry").outputs["Position"]; c = u.at("farba").outputs["Color"]; p = u.n("SeparateColor", {0: u.at("lesk").outputs["Color"]}); dr, ka = p.outputs[0], p.outputs[1]
    rot = u.n("Mapping", {"Vector": g, "Rotation": (0, 0, .7)}).outputs[0]
    h1, h2 = u.obr(f"{PO}/tx/z_brown_mud_dry_diff.jpg", .45, g), u.obr(f"{PO}/tx/z_brown_mud_03_diff.jpg", .31, rot); s1 = u.obr(f"{PO}/tx/z_rocky_trail_diff.jpg", .55, g); d1, d2 = u.obr(f"{PO}/tx/z_brown_mud_dry_disp.jpg", .45, g, False), u.obr(f"{PO}/tx/z_brown_mud_03_disp.jpg", .31, rot, False); e1 = u.obr(f"{PO}/tx/z_rocky_trail_disp.jpg", .55, g, False)
    bw = lambda q: u.n("RGBToBW", {0: q}).outputs[0]; ab = u.ramp(u.sum(.8, 3, g), .42, .58)
    j = lambda q, s: u.mat("DIVIDE", bw(q), s); jh = u.n("MapRange", {"Value": ab, "To Min": j(h1, JAS["dry"]), "To Max": j(h2, JAS["03"])}).outputs[0]; kk = u.ramp(u.mat("ADD", ka, u.mat("MULTIPLY", u.mat("SUBTRACT", bw(e1), .5), .7)), .35, .62)
    jj = u.n("MapRange", {"Value": kk, "To Min": jh, "To Max": j(s1, JAS["trail"])}).outputs[0]; jj = u.mat("ADD", u.mat("MULTIPLY", jj, .85), .15); f = u.n("VectorMath", {0: c, 3: jj}, operation="SCALE").outputs[0]
    hh = u.n("MapRange", {"Value": ab, "To Min": bw(d1), "To Max": bw(d2)}).outputs[0]; hv = u.n("MapRange", {"Value": kk, "To Min": hh, "To Max": u.mat("MULTIPLY", bw(e1), 1.6)}).outputs[0]; hv = u.mat("ADD", hv, u.mat("MULTIPLY", u.sum(60, 4, g), .22))
    b = u.n("Bump", {"Height": hv, "Strength": .75 * bump, "Distance": .022}).outputs[0]; zr = u.mat("ADD", dr, u.mat("MULTIPLY", u.mat("SUBTRACT", jj, 1.), .12), cl=True)
    return u.hotovo(u.n("BsdfPrincipled", {"Base Color": f, "Roughness": zr, "Normal": b, "Specular IOR Level": .35}).outputs[0])
def m_kamen(): # voľné kamene a hrudy
    u = Uz("kamene"); g = u.n("NewGeometry").outputs["Position"]; f = u.n("VectorMath", {0: u.at("farba").outputs["Color"], 3: u.ramp(u.sum(38, 5, g), .2, .8, .65, 1.35)}, operation="SCALE").outputs[0]; b = u.n("Bump", {"Height": u.sum(70, 5, g), "Strength": .5, "Distance": .01}).outputs[0]
    return u.hotovo(u.n("BsdfPrincipled", {"Base Color": f, "Roughness": .92, "Normal": b, "Specular IOR Level": .3}).outputs[0])
def m_blok():
    u = Uz("blok"); q = u.n("TexCoord").outputs["Object"]; oi = u.n("ObjectInfo").outputs["Random"]; g = u.n("NewGeometry").outputs["Position"]; n1, n2 = u.sum(5, 6, g), u.sum(28, 6, g); c = u.at("farba").outputs["Color"]
    z = u.farba(u.ramp(n1, .3, .7), v4(.33, .295, .25), v4(.50, .46, .40)); f = u.farba(1., z, c, "MULTIPLY"); f = u.n("HueSaturation", {"Color": f, "Value": u.n("MapRange", {"Value": oi, "To Min": .82, "To Max": 1.12}).outputs[0]}).outputs[0]; f = u.farba(u.mat("MULTIPLY", u.ramp(u.n("SeparateXYZ", {0: g}).outputs[2], .55, .0), u.ramp(n1, .3, .6, .3, .9)), f, v4(.20, .13, .075))
    vor = u.n("TexVoronoi", {"Vector": g, "Scale": 60.}, feature="F1").outputs[0]; b = u.n("Bump", {"Height": u.mat("ADD", u.mat("ADD", u.mat("MULTIPLY", n1, 1.2), n2), u.mat("MULTIPLY", u.ramp(vor, .0, .25), .25)), "Strength": .8, "Distance": .022}).outputs[0]
    return u.hotovo(u.n("BsdfPrincipled", {"Base Color": f, "Roughness": .9, "Normal": b, "Specular IOR Level": .3}).outputs[0])
VODA_CAS = []
def m_voda(jazero):
    u = Uz("voda" + str(jazero)); g = u.n("NewGeometry").outputs["Position"]; w = []
    for m, sila, r in (((1.1, 1., 0.), (3.2, .5, 1.), (9., .16, 2.)) if jazero else ((2.4, .10, 0.), (11., .03, 1.))):
        q = u.n("TexNoise", {"Vector": g, "Scale": m, "Detail": 2., "Roughness": .5, "Distortion": .4}, noise_dimensions="4D"); VODA_CAS.append((q.inputs["W"], .55 + .5 * r)); w.append(u.mat("MULTIPLY", q.outputs[0], sila))
    h = w[0]; [h := u.mat("ADD", h, q) for q in w[1:]]; b = u.n("Bump", {"Height": h, "Strength": .55 if jazero else .22, "Distance": .035 if jazero else .008}).outputs[0]
    hl = u.at("hlbka").outputs["Fac"]; kal = u.farba(u.ramp(hl, .0, .55), v4(.19, .135, .08), v4(.062, .058, .036) if jazero else v4(.105, .078, .05))
    telo = u.n("BsdfPrincipled", {"Base Color": kal, "Roughness": .02, "IOR": 1.333, "Normal": b, "Specular IOR Level": .5}).outputs[0]; plyt = u.n("MixShader", {0: u.n("Fresnel", {"IOR": 1.333, "Normal": b}).outputs[0], 1: u.n("BsdfTransparent", {0: v4(.93, .88, .80)}).outputs[0], 2: u.n("BsdfGlossy", {"Roughness": .01, "Normal": b}).outputs[0]}).outputs[0]
    return u.hotovo(u.n("MixShader", {0: u.ramp(hl, .0, .30 if jazero else .05), 1: plyt, 2: telo}).outputs[0])
def m_prosty(meno, farba, drs, kov=0., vc=False, ziara=0., prach=.25):
    u = Uz(meno); c = u.at("farba").outputs["Color"] if vc else v4(*farba); q = u.n("TexCoord").outputs["Object"]; n = u.sum(6, 6, q); d = u.mat("MULTIPLY", u.ramp(n, .35, .75), prach); f = u.farba(d, c, v4(.30, .21, .135)); k = {"Base Color": f, "Roughness": u.mat("ADD", u.mat("MULTIPLY", d, .5), drs, cl=True), "Metallic": kov, "Normal": u.n("Bump", {"Height": u.sum(40, 4, q), "Strength": .25, "Distance": .004}).outputs[0]}
    if ziara: k |= {"Emission Color": v4(*farba), "Emission Strength": ziara}
    return u.hotovo(u.n("BsdfPrincipled", k).outputs[0])
def m_nalepka(meno):
    u = Uz(meno); i = bpy.data.images.load(f"{PO}/diely/{meno}.png", check_existing=True); q = u.n("TexImage", {"Vector": u.n("UVMap", uv_map="uv").outputs[0]}, extension="CLIP"); q.image = i; b = u.n("BsdfPrincipled", {"Base Color": q.outputs[0], "Roughness": .3, "Coat Weight": .6}).outputs[0]
    return u.hotovo(u.n("MixShader", {0: q.outputs[1], 1: u.n("BsdfTransparent").outputs[0], 2: b}).outputs[0])
from PIL import Image; Image.MAX_IMAGE_PIXELS = None
def jas(n): a = np.asarray(Image.open(f"{PO}/tx/z_{n}_diff.jpg").convert("RGB").resize((256, 256), Image.BOX)) / 255.; return float(((((a + .055) / 1.055) ** 2.4) @ [.2126, .7152, .0722]).mean())
JAS = {"dry": jas("brown_mud_dry"), "03": jas("brown_mud_03"), "trail": jas("rocky_trail")}

# ---------- siete ----------
def siet(meno, P, T, mat, farba=None, lesk=None, uv=None, N=None, hladka=True, hodn=None, obj=True):
    m = bpy.data.meshes.new(meno); T = np.asarray(T, np.int32); n = len(T); m.from_pydata(np.ascontiguousarray(P, f4), [], T, shade_flat=not hladka)
    for k, a in (("farba", farba), ("lesk", lesk)):
        if a is not None: q = m.attributes.new(k, "FLOAT_COLOR", "POINT"); q.data.foreach_set("color", np.concatenate([a, np.ones((len(a), 4 - a.shape[1]), f4)], 1).astype(f4).ravel())
    if hodn is not None: m.attributes.new("hlbka", "FLOAT", "POINT").data.foreach_set("value", hodn.astype(f4))
    if uv is not None: m.uv_layers.new(name="uv").data.foreach_set("uv", uv[T.ravel()].astype(f4).ravel())
    if N is not None: m.validate(); m.update(); m.normals_split_custom_set_from_vertices(np.nan_to_num(N).astype(f4).tolist())
    m.materials.append(mat)
    if not obj: return m
    o = bpy.data.objects.new(meno, m); S.collection.objects.link(o); return o
def novy(m, M=None): o = bpy.data.objects.new(m.name, m); S.collection.objects.link(o); o.matrix_world = M or Matrix(); return o
m4 = lambda a: Matrix(np.array(a, float).reshape(4, 4).T.tolist())

# ---------- stroje a ostatné telesá ----------
KOV, SPINA, SKLO = m_kov(0.), m_kov(1.), m_sklo(); ZEM = m_zem(); BLOK = m_blok(); PAS = json.load(open(f"{PO}/diely/pas.json"))
mats = {}
def material(o):
    n = o["mat"]
    if n == "blok": return BLOK
    if n in ("zemina", "strk"): return ZEM
    if n == "voda": return None
    if n == "Sklo" or o["drs"] == .03: return SKLO
    if n == "cisty": return KOV
    if n == "spinavy": return SPINA
    if n == "Majak": return mats.setdefault(n, m_prosty(n, (1., .22, .0), .15, ziara=1.2, prach=.1))
    if os.path.exists(f"{PO}/diely/{n}.png"): return mats.setdefault(n, m_nalepka(n))
    k = str((o["farba"], o["drs"], o["kov"], o["vc"])); return mats.setdefault(k, m_prosty("p" + str(len(mats)), o["farba"], o["drs"], o["kov"], o["vc"], prach=.35))
siete = {}
def geom(o):
    k = o["geo"] + o["mat"] + (o["mat"] in ("cisty",) and "c" or "")
    if k in siete: return siete[k]
    g = J["geo"][o["geo"]]; P = cast(g["pos"]).reshape(-1, 3); T = (cast(g["ix"]) if g["ix"] >= 0 else np.arange(len(P), dtype=np.uint32)).reshape(-1, 3); N = cast(g["nor"]).reshape(-1, 3) if g["nor"] >= 0 else None; c = cast(g["col"]).reshape(-1, g["cn"])[:, :3].copy() if g["col"] >= 0 else None; l = None; uv = cast(g["uv"]).reshape(-1, 2) * np.array([1, -1], f4) + np.array([0, 1], f4) if g["uv"] >= 0 else None
    if o["mat"] in ("cisty", "spinavy"):
        r = cast(g["rm"]).reshape(-1, 2); zl = (c[:, 0] - c[:, 2] > .12) & (c[:, 1] > .1) & (r[:, 1] < .5); bi = c.min(1) > .6; ci = (r[:, 0] < .24) & (r[:, 1] < .5); c[zl] = (.87, .40, .006) if o["mat"] == "cisty" else (.072, .077, .083); mo = c[:, 2] > c[:, 0] * 1.8; mo &= c[:, 2] > .06; c[mo] = (.062, .064, .068); guma = (c.max(1) < .02) & (r[:, 0] > .7)
        l = np.stack([np.where(zl, .30, r[:, 0]), r[:, 1], np.where(zl | (bi & (r[:, 1] < .5)) | ci, 1., 0.) * (1 if o["mat"] == "cisty" else .4)], 1).astype(f4); c[guma] = (.017, .016, .015)
    if o["mat"] in ("zemina", "strk"): # kopy: jemná sieť s hrudami
        uv = None; _, a, b = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True); T = b.ravel()[T]; P = P[a]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
        P, T, _ = Z.rozdel(P.copy(), T.astype(np.int64), lambda s: np.full(len(s), .055 if len(P) < 3000 else .08)); N = Z.normaly(P, T); st = o["mat"] == "strk"; h = np.clip(Z.fbm3(P, 5, 3, 5), -.4, .6) * (.05 if not st else .02) + Z.hrudy2(P[:, 0] + P[:, 1], P[:, 2] - P[:, 1] * .6, 9 if not st else 14, 6, .8) * .05; P = (P + N * h[:, None]).astype(f4); N = Z.normaly(P, T)
        if st: c = Z.F["strk"] * (1.05 + Z.sum3(P, 7, 3)[:, None] * .7); l = np.stack([np.full(len(P), .9), np.ones(len(P)), 0 * P[:, 0]], 1)
        else: a = kr(-.15, .15, Z.sum3(P, 2.4, 50)); b = kr(.05, .25, Z.sum3(P, 3.1, 51)); c = mix(mix(Z.F["hlina"], Z.F["svetla"], a[:, None]), Z.F["il"], (b * .6)[:, None]) * .72; l = np.stack([np.full(len(P), .85), .15 + 0 * a, 0 * a], 1)
    siete[k] = siet(o["mat"], P, T, material(o), None if c is None else c.astype(f4), None if l is None else l.astype(f4), uv, N, obj=False); return siete[k]
clan = [siet("clanok" + str(i), np.array(PAS[k]["pos"], f4).reshape(-1, 3)[:, [2, 1, 0]] * np.array([-1, 1, 1], f4), np.array(PAS[k]["ix"]).reshape(-1, 3), SPINA, np.tile(np.array([c], f4), (len(PAS[k]["pos"]) // 3, 1)), np.tile(np.array([[r, 1., 0]], f4), (len(PAS[k]["pos"]) // 3, 1)), N=np.array(PAS[k]["nor"], f4).reshape(-1, 3)[:, [2, 1, 0]] * np.array([-1, 1, 1], f4), obj=False) for i, (k, c, r) in enumerate((("clanok", (.115, .10, .088), .42), ("retaz", (.10, .092, .085), .5)))]
hybe = []  # (objekt, funkcia(snímok))
for o in J["obj"]:
    if o["mat"] == "voda": continue
    Mf = cast(o["M"]).reshape(-1, 16); V = cast(o["vid"]); poh = bool(np.ptp(Mf, 0).max() > 1e-4 or np.ptp(V))
    if not V.any(): continue
    if o["druh"] == "inst":
        I = cast(o["inst"]).reshape(o["ni"], o["poc"], 16); pas = o["poc"] == 94; poh = poh or (o["ni"] > 1 and np.ptp(I, 0).max() > 1e-4)
        for i in range(o["poc"]):
            for me in (clan if pas else [geom(o)]):
                q = novy(me); f = (lambda t, q=q, i=i, I=I, Mf=Mf, me=me: setattr(q, "matrix_world", OS @ m4(Mf[t]) @ m4(I[min(t, len(I) - 1), i]))); f(0); poh and hybe.append((q, f))
        continue
    me = geom(o)
    if o["druh"] == "dyn":
        D = cast(o["dyn"]).reshape(N_F, -1, 3); me = me.copy(); q = novy(me); me.update()
        def f(t, q=q, me=me, D=D, Mf=Mf, V=V): me.vertices.foreach_set("co", np.ascontiguousarray(D[t]).ravel()); me.update(); q.matrix_world = OS @ m4(Mf[t]); q.hide_render = not V[t]
        f(0); (poh or np.ptp(D, 0).max() > 1e-4) and hybe.append((q, f)); continue
    q = novy(me)
    def f(t, q=q, Mf=Mf, V=V): q.matrix_world = OS @ m4(Mf[t]); q.hide_render = not V[t]
    f(0); poh and hybe.append((q, f))
log("telesá", len(bpy.data.objects), "pohyblivé", len(hybe))

# ---------- terén ----------
tel = [dict(q) for q in J["telesa"]]
for i, q in enumerate(tel):
    M = np.array(q["M"]); q["prejazdy"] = 3 if SC == 0 else 2; q["dlz"] = 90 if SC == 0 else {"auto": 30}.get(q["typ"], 13); q["zakr"] = 0 if SC == 0 or q["typ"] == "auto" else (.018 if i % 2 else -.022); q["pos"] = 0 if SC == 0 or q["typ"] == "auto" else 5; q["yy"] = M[13]
t = J["teren"]; X, Zz, H, G = cast(t["X"]), cast(t["Z"]), cast(t["H"]), cast(t["G"]); nx, nz = len(X), len(Zz); H = H.reshape(nz, nx).copy(); G = G.reshape(nz, nx); gx, gz = np.meshgrid(X, Zz)
mr = cast(J["maska"]).reshape(J["maskX"][3] - J["maskX"][2], -1)
def maska(x, z, bit): i = np.clip(np.round(x - J["maskX"][0]).astype(int), 0, mr.shape[1] - 1); j = np.clip(np.round(z - J["maskX"][2]).astype(int), 0, mr.shape[0] - 1); return (mr[j, i] & bit) > 0
from scipy.ndimage import gaussian_filter
trm = gaussian_filter(((mr & 2) > 0).astype(f4), 1.5); trav = lambda x, z: trm[np.clip(np.round(z - J["maskX"][2]).astype(int), 0, mr.shape[0] - 1), np.clip(np.round(x - J["maskX"][0]).astype(int), 0, mr.shape[1] - 1)]
JD = J["nast"]["jadro"]; JK = J["nast"]["krok"]
zap = []
for q in J["zap"]:
    zx, zz, M = cast(q["X"]), cast(q["Z"]), np.array(q["M"]).reshape(4, 4).T; zap.append(dict(X=zx + M[0, 3], Z=zz + M[2, 3], f=cast(q["f"]).reshape(-1, len(zz), len(zx)) + M[1, 3], strk=cast(q["strk"]).reshape(len(zz), len(zx)), vnutri=SC in (2, 5)))
from scipy.interpolate import RegularGridInterpolator
def vyskaH(x, z): return RegularGridInterpolator((Zz, X), H, bounds_error=False, fill_value=0.)(np.stack([z, x], -1)).astype(f4)
def dno_telesa(x, z, y): # rovné miesto pod strojmi, stopy len v ich výške
    m = np.zeros(x.shape, f4)
    for q in tel: c = np.array(q["M"])[12:15]; m = np.maximum(m, kr(4.2, 2.6, np.hypot(x - c[0], z - c[2])) * kr(.9, .5, np.abs(y - c[1])))
    return m
def vyzdob(x, z, y, strk, rk=None, sikmo=None):
    """reliéf + zóny pre body terénu"""
    r, m = Z.zony(x, z, J["sx"], seed); pod = dno_telesa(x, z, y)
    if SC == 0: ja = np.zeros(x.shape, f4); [ja := np.maximum(ja, kr(2.1, 1.6, np.abs(z - c))) for c in (-2.6, 2.7)]; pod = np.maximum(pod, ja)
    r = r * (1 - pod); m = m * (1 - .5 * pod) if SC != 4 else m
    if rk is not None: r = np.maximum(r, rk); m = m * (1 - rk)
    r, m = r * (1 - strk), m * (1 - strk); d, pr = Z.detail(x, z, r, m, strk, J["sx"]); tv = np.clip(1 - r - m, 0, 1); st, ms = np.zeros_like(d), np.zeros_like(d)
    for q in tel:
        a, b = Z.stopy(x, z, [q], tv, 1.15); w = kr(.8, .3, np.abs(y - q["yy"])) * (1 - strk); st = np.minimum(st, a * w) + np.maximum(a * w, 0) * .5; ms = np.maximum(ms, b * w)
    d = d * (1 - .75 * ms) * (1 - .55 * pod) + st; return d.astype(f4), r, m, ms, pr * (1 - ms)
svah = np.hypot(np.gradient(H, X, axis=1), np.gradient(H, Zz, axis=0)); rov = kr(1.1, .5, svah); vzd = np.maximum.reduce([JD[0] - gx, gx - JD[1], JD[2] - gz, gz - JD[3], 0 * gx]); bl = kr(9, 0, vzd)
d, r, m, ms, pr = vyzdob(gx.ravel(), gz.ravel(), H.ravel(), G.ravel()); d = d.reshape(H.shape) * bl * mix(.35, 1, rov)
def zakaz(x, z): y = vyskaH(x, z); return bool(any(((x > q["X"][0] - .4) & (x < q["X"][-1] + .4) & (z > q["Z"][0] - .4) & (z < q["Z"][-1] + .4)).any() for q in zap) or (dno_telesa(x, z, y) > .1).any() or (sc["voda"] is not None and (y < .1).any()) or trav(x, z).max() > .3 or RegularGridInterpolator((Zz, X), G, bounds_error=False, fill_value=1.)(np.stack([z, x], -1)).max() > .2)
kal = Z.kaluze(JD[0] - 4, JD[1] + 4, JD[2] - 8, JD[3] + 3, J["sx"], seed, vyskaH, zakaz) if SC != 4 else []
H2 = H + d; mm = m.reshape(H.shape); kpl = []
for q in kal:
    R = q[2] * 2.2; i = (np.abs(X - q[0]) < R).nonzero()[0]; j = (np.abs(Zz - q[1]) < R).nonzero()[0]
    if len(i) < 4 or len(j) < 4: continue
    s_ = np.ix_(j, i); tv = Z.tvar_kaluze(gx[s_], gz[s_], q, J["sx"]); w = kr(1.5, 1.05, tv); y = q[5]; ciel = np.where(tv < 1, y - .055 * kr(1, .45, tv) + (H2[s_] - H[s_]) * .25, y + .05 * (tv - 1) + (H2[s_] - H[s_]) * .4); H2[s_] = mix(H2[s_], ciel, w); mm[s_] = np.maximum(mm[s_], kr(1.7, 1.05, tv)); kpl.append((gx[s_], gz[s_], np.where(tv < 1.3, y - H2[s_], -9), y, 0))
log("kaluže", len(kpl)); von = np.zeros((nz - 1, nx - 1), bool); cx, cz = (X[1:] + X[:-1]) / 2, (Zz[1:] + Zz[:-1]) / 2
for q in zap:
    if q["vnutri"]: von |= ((cz > q["Z"][0]) & (cz < q["Z"][-1]))[:, None] & ((cx > q["X"][0]) & (cx < q["X"][-1]))
P, T = Z.mriezka(X, Zz, H2, von); E = np.stack([r, mm.ravel(), G.ravel(), ms, pr], 1).astype(f4)
dl = lambda s: np.maximum(.075 if SC != 6 else .10, np.linalg.norm(s - ck, axis=1) * .009)
velke = (vzd.ravel()[T[:, 0]] < 16); Pn, Tn, En = Z.rozdel(P, T[velke], dl, E); T = np.concatenate([Tn, T[~velke]]); P, E = Pn, En
N = Z.normaly(P, T); st = kr(.86, .6, N[:, 1]) * kr(16, 6, np.maximum.reduce([JD[0] - P[:, 0], P[:, 0] - JD[1], JD[2] - P[:, 2], P[:, 2] - JD[3]])) * (1 - E[:, 2])
s_ = st > .02; Ps = P[s_]; bz = kr(26, 11, np.linalg.norm(Ps - ck, axis=1)); h = Z.fbm3(Ps, 1.1, 3, 11) * .22 + bz * Z.fbm3(Ps * np.array([1, .8, 1], f4), 3.6, 5, 12) * .13; K = Z.vrstvy(Ps + np.array([J["sx"], 0, 0], f4), sc["top"])[1]; h += bz * K * (Z.hrudy2(Ps[:, 0] + Ps[:, 2], Ps[:, 1] * 1.15 + Ps[:, 2] * .2, 9, 13, .75) * .06 + Z.hrudy2(Ps[:, 0] - Ps[:, 2] * 1.1, Ps[:, 1], 21, 14, .8) * .025); P[s_] += N[s_] * (h * st[s_])[:, None]
N = Z.normaly(P, T); C, D, K = Z.ofarbi(P, N, sc, E[:, 0], E[:, 1], E[:, 2], trav(P[:, 0], P[:, 2]), E[:, 3], E[:, 4]); log("terén", len(P), len(T))
siet("teren", osy(P), T, ZEM, C, np.stack([D, K, 0 * D], 1))
# voda
if kpl:
    PP, TT, HH, o0 = [], [], [], 0
    for a, b, hl, y, _ in kpl: p, q = Z.mriezka(a[0], b[:, 0], np.full(a.shape, y, f4)); q = q[(hl.ravel()[q] > -.012).all(1)]; PP.append(p); TT.append(q + o0); HH.append(np.clip(hl.ravel(), 0, 9)); o0 += len(p)
    siet("kaluze", osy(np.concatenate(PP)), np.concatenate(TT), m_voda(False), hodn=np.concatenate(HH)).visible_shadow = False
if sc["voda"] is not None:
    ix = np.arange(0, nx, 3)[(X[::3] > -16) & (X[::3] < 21)]; iz = np.arange(0, nz, 3)[(Zz[::3] > -7) & (Zz[::3] < 17)]; hl = np.clip(sc["voda"] - H2[np.ix_(iz, ix)], 0, 9); p, q = Z.mriezka(X[ix], Zz[iz], np.full(hl.shape, sc["voda"], f4)); siet("jazero", osy(p), q, m_voda(True), hodn=hl.ravel()).visible_shadow = False

# odkopávané plochy – každý snímok nová sieť
from scipy.ndimage import zoom
def zaplata(q, k):
    kr_ = .03 if q["vnutri"] else .05
    if q["vnutri"]: x = X[(X >= q["X"][0] - 1e-3) & (X <= q["X"][-1] + 1e-3)]; z = Zz[(Zz >= q["Z"][0] - 1e-3) & (Zz <= q["Z"][-1] + 1e-3)]; x = x if SC == 2 else np.unique(np.concatenate([x, q["X"]]))
    else: x = np.arange(q["X"][0], q["X"][-1], kr_); z = np.arange(q["Z"][0], q["Z"][-1], kr_)
    a, b = np.meshgrid(x, z)
    if "d" not in q:
        s = RegularGridInterpolator((q["Z"], q["X"]), q["strk"], method="nearest")(np.stack([b, a], -1)).astype(f4).ravel(); y0 = np.zeros(a.size, f4); r_ = kr(0, .8, np.minimum.reduce([a - x[0], x[-1] - a, b - z[0], z[-1] - b])).ravel() * (.95 if SC == 2 else .5) if q["vnutri"] else np.zeros(a.size, f4); q["d"] = vyzdob(a.ravel(), b.ravel(), y0, s, r_); q["s"] = s
    d, r, m, ms, pr = q["d"]; F_ = q["f"][k]; y = RegularGridInterpolator((q["Z"], q["X"]), F_)(np.stack([b, a], -1)).astype(f4)
    if SC == 2: y = gaussian_filter(y, 1.2); rk = kr(.02, .16, y).ravel()
    else: rk = 1.
    r = r * rk if SC == 2 else r; y = y + d.reshape(y.shape) * (mix(.35, 1., rk).reshape(y.shape) if SC == 2 else 1.)
    if q["vnutri"]: # okraj presne nadväzuje na terén
        ob = RegularGridInterpolator((Zz, X), H2)(np.stack([b, a], -1)); e = np.minimum.reduce([a - x[0], x[-1] - a, b - z[0], z[-1] - b]); y = np.where(e < 1e-4, ob, y).astype(f4)
        y[[0, -1]] = H2[np.searchsorted(Zz, z[0] - 1e-3)][None, np.clip(np.searchsorted(X, x - 1e-3), 0, nx - 1)] if False else y[[0, -1]]
    P, T = Z.mriezka(x, z, y); E = np.stack([r, m, q["s"], ms * (0 if SC == 5 else 1), pr], 1).astype(f4)
    if SC == 5: P, T, E = Z.rozdel(P, T, lambda s: np.full(len(s), .07), E)
    N = Z.normaly(P, T)
    if SC == 5: w = kr(.86, .5, N[:, 1]); P = (P + N * ((Z.fbm3(P, 1.6, 3, 11) * .12 + Z.fbm3(P, 6, 3, 12) * .06 + Z.hrudy2(P[:, 2], P[:, 1] * 1.2, 12, 13, .5) * .03) * w)[:, None]).astype(f4); N = Z.normaly(P, T)
    C, D, K = Z.ofarbi(P, N, sc, E[:, 0], E[:, 1], E[:, 2], 0 * P[:, 0], E[:, 3], E[:, 4], cerstva=.0)
    return osy(P), T, C, np.stack([D, K, 0 * D], 1)
for i, q in enumerate(zap):
    o = siet(f"zaplata{i}", *(lambda a: (a[0], a[1], ZEM, a[2], a[3]))(zaplata(q, 0)))
    def f(t, o=o, q=q, st=[0]):
        if np.array_equal(q["f"][t], q["f"][st[0]]): return
        st[0] = t; a = zaplata(q, t); n = siet("z", a[0], a[1], ZEM, a[2], a[3], obj=False); s = o.data; o.data = n; bpy.data.meshes.remove(s)
    if np.ptp(q["f"], 0).max() > 1e-4: hybe.append((o, f))
log("záplaty", len(zap))

# ---------- voľné kamene a hrudy ----------
def ihlan(n):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1.); v = np.array([q.co[:] for q in b.verts], f4); t_ = np.array([[w.index for w in q.verts] for q in b.faces]); b.free(); return v, t_
g = np.random.default_rng(seed); tvary = {n: [] for n in (1, 2, 3)}
for n in tvary:
    v, t_ = ihlan(n)
    for k in range(10):
        q = v * (1 + Z.sum3(v + 9 * k, 1.3, k)[:, None] * .75 + Z.sum3(v + 5 * k, 3., k)[:, None] * .3) * np.array([1, .6 + .3 * g.random(), .7 + .3 * g.random()], f4)
        for _ in range(11): # lomové plochy namiesto guľatých tvarov
            m_ = g.normal(size=3); m_ = (m_ / np.linalg.norm(m_)).astype(f4); e_ = (q @ m_) - (.38 + .38 * g.random()); q = q - np.where(e_ > 0, e_ * .93, 0)[:, None] * m_
        tvary[n].append((q.astype(f4), t_))
def sypanie(n, zr=None):
    x = g.uniform(JD[0] - 3, JD[1] + 3, n); z = g.uniform(JD[2] - 6, JD[3] + 1, n); y = RegularGridInterpolator((Zz, X), H2, bounds_error=False, fill_value=-99)(np.stack([z, x], -1)); r, m = Z.zony(x.astype(f4), z.astype(f4), J["sx"], seed); sv = RegularGridInterpolator((Zz, X), svah, bounds_error=False, fill_value=9)(np.stack([z, x], -1)); hr = r > .35
    s = np.where(hr, .006 + g.random(n) ** 7 * .15, .004 + g.random(n) ** 12 * .060); ok = (sv < 1.0) & (y > -20) & np.where(hr, g.random(n) < .5, g.random(n) < kr(-.25, .35, Z.fbm2(x + J['sx'], z, .45, 3, 88)) * .8) & (dno_telesa(x, z, y) < .5) & (y > (sc["voda"] or -99))
    for q in zap:
        if q["vnutri"]: ok &= ~((x > q["X"][0]) & (x < q["X"][-1]) & (z > q["Z"][0]) & (z < q["Z"][-1]))
    if SC in (1, 4): z0 = 0 if SC == 1 else -14; ok &= ~((z < z0 + .5) & (z > z0 - 5.4))
    if SC == 0: ok &= (np.abs(z + 2.6) > 1.9) & (np.abs(z - 2.7) > 1.7) | (s < .012)
    x, z, y, s, hr = x[ok], z[ok], y[ok], s[ok], hr[ok]; vz = np.linalg.norm(np.stack([x, y, z], 1) - ck, axis=1); ok = s / vz > .00055; x, z, y, s, hr, vz = x[ok], z[ok], y[ok], s[ok], hr[ok], vz[ok]; PP, TT, CC, NN, o0 = [], [], [], [], 0; an, bn = g.random(len(x)) * 6.28, (g.random(len(x)) - .5) * 1.2; w = Z.ofarbi(np.stack([x, y, z], 1).astype(f4), np.tile(np.array([[0, 1, 0]], f4), (len(x), 1)), sc, r[:0] if False else np.where(hr, 1., 0).astype(f4), 0 * x.astype(f4), 0 * x.astype(f4), 0 * x.astype(f4))[0]
    for i in range(len(x)):
        vel = s[i] / vz[i]; v, t_ = tvary[1 if vel < .002 else 2 if vel < .006 else 3][i % 10]; c, k, a, b = math.cos(an[i]), math.sin(an[i]), math.cos(bn[i]), math.sin(bn[i]); R = np.array([[c, 0, k], [0, 1, 0], [-k, 0, c]], f4) @ np.array([[1, 0, 0], [0, a, -b], [0, b, a]], f4); PP.append((v @ R.T) * s[i] + np.array([x[i], y[i] + s[i] * (.22 if hr[i] else -.25 + .5 * g.random()), z[i]], f4)); TT.append(t_ + o0); o0 += len(v)
        CC.append(np.broadcast_to(w[i] * 1.05 if hr[i] else (w[i] * .55 + np.array(((.23, .19, .145), (.30, .25, .19), (.16, .145, .12), (.27, .19, .12))[i % 4], f4) * .45) * (.8 + .5 * ((i * 37) % 10) / 10), (len(v), 3)))
    log("kamene", len(x), o0); siet("kamene", osy(np.concatenate(PP)), np.concatenate(TT), m_kamen(), np.concatenate(CC).astype(f4), hladka=True)
sypanie(90000)

# ---------- zeleň ----------
RAST = {}
def rastlina(n):
    if n not in RAST: RAST[n] = rastlina_(n)
    return RAST[n]
def rastlina_(n):
    pred = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PO}/tx/mo/{n}/{n}.gltf"); nove = [o for o in bpy.data.objects if o not in pred]; o_ = []
    for o in nove:
        if o.type == "MESH": o_.append((o.data, o.matrix_world.copy()))
    for me, _ in o_:
        for ma in me.materials:
            for q in ma.node_tree.nodes:
                if q.type == "BSDF_PRINCIPLED":
                    q.inputs["Specular IOR Level"].default_value = .25
                    if any(k in ma.name for k in ("leaves", "twig", "grass", "searsia", "shrub")) and q.inputs["Base Color"].links:
                        z_ = q.inputs["Base Color"].links[0].from_socket; hs = ma.node_tree.nodes.new("ShaderNodeHueSaturation"); hs.inputs["Value"].default_value = 1.7 if "tree" in ma.name or "twig" in ma.name else 1.; hs.inputs["Saturation"].default_value = .95; ma.node_tree.links.new(z_, hs.inputs["Color"]); ma.node_tree.links.new(hs.outputs[0], q.inputs["Base Color"])
    v = max((M @ Vector(c)).z for o in nove if o.type == "MESH" for c in o.bound_box for M in [o.matrix_world])
    for o in nove: bpy.data.objects.remove(o)
    return o_, v
def sad(o_, x, y, z, s, a): 
    M = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Scale(s, 4)
    me, m = o_[int(g.integers(len(o_)))]; m = m.copy(); m.translation = (0, 0, 0); novy(me, M @ m)
stro = [rastlina(n) for n in ("jacaranda_tree", "tree_small_02", "fir_sapling_medium", "jacaranda_tree", "fir_sapling_medium")]; krik = [rastlina(n) for n in ("searsia_lucida", "shrub_02")]; tr = rastlina("grass_medium_01"); log("rastliny", [(len(a), round(v, 2)) for a, v in stro + krik + [tr]])
def vidno(x, z, y): # len to, čo kamera uvidí
    v = np.stack([x, y, z], 1) - ck; c = kc - ck[0]; c /= np.linalg.norm(c); d = np.linalg.norm(v, axis=1); return (v @ c) / d > math.cos(math.radians(33 if RX > RY else 38))
for n, z0, z1, kde in ((900, -170, 5, "s"), (170, -58, -30, "s"), (1500, -150, 0, "k"), (9000 if SC != 6 else 3000, -60, 12, "t")):
    x = kp[0] + (g.uniform(-150, 150, n) if kde != "t" else g.uniform(-45, 45, n)); z = g.uniform(z0, z1, n); y = np.nan_to_num(RegularGridInterpolator((Zz, X), H2, bounds_error=False, fill_value=0.)(np.stack([z, x], -1))); ok = (maska(x, z, 1) | (np.hypot(x, z * 1.1) > 72) & ((SC != 6) | (z < -56)) if kde != "t" else trav(x, z) * g.random(n) > .28) & vidno(x, z, y)
    for a, b, c in zip(x[ok], z[ok], y[ok]):
        if kde == "s": o_, v = stro[(k_ := int(g.integers(5)))]; sad(o_, a, c - .1, b, (11 + g.random() * 7 if k_ in (0, 3) else 5 + g.random() * 2.5 if k_ == 1 else 7 + g.random() * 7) / v, g.random() * 6.28)
        elif kde == "k": o_, v = krik[int(g.integers(2))]; sad(o_, a, c - .05, b, (1.2 + g.random() * 2.2) / v, g.random() * 6.28)
        else: sad(tr[0], a, c - .01, b, (.18 + g.random() * .45) / tr[1], g.random() * 6.28)
log("objekty", len(bpy.data.objects))

# ---------- svetlo a kamera ----------
w = bpy.data.worlds.new("w"); S.world = w; nt = w.node_tree; nt.nodes.clear(); az_im = 2 * math.pi * (1 - SLNKO_U) if (SLNKO_U := float(open(f"{PO}/tx/slnko_u.txt").read())) else 0
sb = Vector((SL[0], -SL[2], SL[1])); a = nt.nodes; tc = a.new("ShaderNodeTexCoord"); mp = a.new("ShaderNodeMapping"); mp.vector_type = "POINT"; mp.inputs["Rotation"].default_value = (0, 0, az_im - math.atan2(sb.y, sb.x)); en = a.new("ShaderNodeTexEnvironment"); en.image = bpy.data.images.load(f"{PO}/tx/sky_bez.hdr"); bg = a.new("ShaderNodeBackground"); bg.inputs[1].default_value = .92; ov = a.new("ShaderNodeOutputWorld")
for p, q in ((tc.outputs["Generated"], mp.inputs[0]), (mp.outputs[0], en.inputs[0]), (en.outputs[0], bg.inputs[0]), (bg.outputs[0], ov.inputs[0])): nt.links.new(p, q)
l = bpy.data.lights.new("slnko", "SUN"); l.energy = 10.; l.color = (1., .70, .44); l.angle = math.radians(.9); lo = bpy.data.objects.new("slnko", l); S.collection.objects.link(lo); lo.rotation_mode = "QUATERNION"; lo.rotation_quaternion = sb.to_track_quat("Z", "Y")
c = bpy.data.cameras.new("k"); ko = bpy.data.objects.new("k", c); S.collection.objects.link(ko); S.camera = ko; kp[1] = max(kp[1], float(vyskaH(kp[:1], kp[2:])[0]) + 1.); kb, cb = Vector((kp[0], -kp[2], kp[1])), Vector((kc[0], -kc[2], kc[1])); ko.location = kb; ko.rotation_mode = "QUATERNION"; ko.rotation_quaternion = (cb - kb).to_track_quat("-Z", "Y"); c.sensor_fit = "VERTICAL"; FOV = 38 if RX > RY else 50; c.angle = math.radians(FOV); c.clip_end = 2000; c.clip_start = .05
json.dump(dict(poz=list(kb), M=[list(r) for r in ko.rotation_quaternion.to_matrix()], fov=FOV, slnko=list(sb), px=float(px), rx=RX, ry=RY), open(f"{VON}/kam.json", "w"))
R = S.render; R.engine = "CYCLES"; R.resolution_x, R.resolution_y = RX, RY; R.film_transparent = True; R.use_persistent_data = True; y = S.cycles; y.device = "CPU"; y.samples = SPP; y.use_adaptive_sampling = True; y.adaptive_threshold = .035; y.use_denoising = True; y.denoiser = "OPENIMAGEDENOISE"; y.denoising_input_passes = "RGB_ALBEDO_NORMAL"; y.denoising_prefilter = "ACCURATE"; y.max_bounces = 3; y.diffuse_bounces = 2; y.glossy_bounces = 3; y.transmission_bounces = 3; y.transparent_max_bounces = 8; y.use_light_tree = False; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 4.; y.pixel_filter_type = "BLACKMAN_HARRIS"; y.use_fast_gi = False
R.threads_mode = "FIXED"; R.threads = int(os.environ.get("JADRA", 4)); V_ = S.view_layers[0]; V_.use_pass_z = True; R.image_settings.media_type = "MULTI_LAYER_IMAGE" if hasattr(R.image_settings, "media_type") else R.image_settings.file_format; R.image_settings.file_format = "OPEN_EXR_MULTILAYER"; R.image_settings.color_depth = "16"; R.image_settings.exr_codec = "DWAA"
def snimka(k): [f(k) for _, f in hybe]; [setattr(s, "default_value", k / J["nast"]["fps"] * v) for s, v in VODA_CAS]
def rend(meno, sem): y.seed = sem; R.filepath = f"{VON}/{meno}"; t = time.time(); bpy.ops.render.render(write_still=True); log(meno, round(time.time() - t, 1), "s")
druh, *cis = CO.split(":")
if druh == "test": snimka(int(cis[0])); rend(f"test{cis[0]}.exr", 1)
stroje_ = [q for q, _ in hybe if not q.name.startswith("zaplata")]
if druh == "film" and not os.path.exists(f"{VON}/plan.exr"): # pozadie bez pohyblivých častí, vo vysokej kvalite
    skryte = [q.hide_render for q in stroje_]; snimka(0); [setattr(q, "hide_render", True) for q in stroje_]; y.samples = SPP * 5; y.adaptive_threshold = .008; rend("cast.exr", 7); os.replace(f"{VON}/cast.exr", f"{VON}/plan.exr"); y.samples = SPP; y.adaptive_threshold = .035; [setattr(q, "hide_render", h) for q, h in zip(stroje_, skryte)]
if druh == "film":
    a, b, k = map(int, cis[:3]); Mi = ko.matrix_basis.inverted(); ty = math.tan(math.radians(FOV / 2)); tx = ty * RX / RY
    def vyrez(): # časť obrazu, v ktorej sa niečo hýbe (vrátane tieňov)
        B_ = []
        def okno(b_):
            b_ = np.array(b_)
            if len(b_): lo, hi = np.clip(b_.min(0) * .5 + .49, 0, 1), np.clip(b_.max(0) * .5 + .51, 0, 1); B_.append((*lo, *hi)) if (hi - lo > .004).all() else None
        for q in stroje_:
            if q.hide_render: continue
            hr = []; C_ = np.array([list(q.matrix_basis @ Vector(c)) for c in q.bound_box]); zz_ = max(float(vyskaH(np.array([C_[:, 0].mean()], f4), np.array([-C_[:, 1].mean()], f4))[0]), -6.2)
            for c in np.concatenate([C_] + [C_ - np.array(sb)[None] * (np.maximum(C_[:, 2:] - zz_, 0) / sb.z) * u for u in (.5, 1.)]):
                v = Mi @ Vector(c)
                if v.z < -.5: hr.append((v.x / -v.z / tx, v.y / -v.z / ty))
            okno(hr)
        for q in zap: # čerstvo odkopané miesta
            d = np.abs(q["f"][min(t + 6, N_F - 1)] - q["f"][0]) > .01
            if d.any():
                hr = []; j, i = d.nonzero()
                for c in ((q["X"][i.min()], q["Z"][j.min()]), (q["X"][i.max()], q["Z"][j.min()]), (q["X"][i.min()], q["Z"][j.max()]), (q["X"][i.max()], q["Z"][j.max()])): v = Mi @ Vector((c[0], -c[1], 0.)); hr.append((v.x / -v.z / tx, v.y / -v.z / ty))
                okno(hr)
        # prekrývajúce sa časti patria k sebe; najviac dva samostatné výrezy, a len ak sa to oplatí
        sp = lambda a_, b_: (min(a_[0], b_[0]), min(a_[1], b_[1]), max(a_[2], b_[2]), max(a_[3], b_[3])); pl_ = lambda a_: (a_[2] - a_[0]) * (a_[3] - a_[1])
        while len(B_) > 1:
            c_, i, j = min((pl_(sp(B_[i], B_[j])) - pl_(B_[i]) - pl_(B_[j]), i, j) for i in range(len(B_)) for j in range(i))
            if len(B_) <= 2 and c_ > .1: break
            n_ = sp(B_[i], B_[j]); B_ = [q for u, q in enumerate(B_) if u not in (i, j)] + [n_]
        return B_
    R.use_border = True; R.use_crop_to_border = False
    for t in range(a, b, k):
        if os.path.exists(f"{VON}/f{t:03d}.exr"): continue
        snimka(t); v_ = vyrez(); log("výrezy", [[round(float(u), 2) for u in q] for q in v_], round(float(sum((q[2] - q[0]) * (q[3] - q[1]) for q in v_)), 2))
        for i in range(len(v_) - 1, -1, -1): # druhý výrez sa uloží prvý, f000.exr značí hotovú snímku
            R.border_min_x, R.border_min_y, R.border_max_x, R.border_max_y = v_[i]; rend("cast.exr", 100 + t); os.replace(f"{VON}/cast.exr", f"{VON}/{'fg'[i]}{t:03d}.exr")
