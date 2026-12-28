// Zmenší vlastné modely strojov pre filmovú úvodnú stránku. Použitie: node scripts/stroje-film.mjs priecinok_3d-modely
// Zachová pohyblivé uzly, ostatné diely v nich zlúči; farba je vo vrcholoch, drsnosť a kov v TEXCOORD_1.
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, simplify, weld, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import fs from "fs";
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const Z = process.argv[2], io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const POHYB = /^(Podvozok|Nadstavba|Vyloznik(_\d|_koniec)?|Nasada|Kyvne_tahlo|Spojovacie_tahlo|Lyzica_kyv|Lyzica_hlbkova|Tiltrotator|Naklon|Rotacia|(Vyloznik_[LP]|Nasada|Lyzica|Rameno_2)_(valec|piest)|Koleso_\w+?_[LP]|Korba|Zadne_celo|Piest_\d|Pas_(Lavy|Pravy)|(Hnacie|Napinacie)_koleso_(Lavy|Pravy))$/;
const VYHOD = /^(Sedadlo|Displej|Interier|Motor|Znacka)$/;
const nas = (a, b) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const JED = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
async function sprav(subor, von, koren, podiel = 0.22, chyba = 0.0016) {
  const src = await io.read(`${Z}/${subor}`), d = new Document(), buf = d.createBuffer(), sc = d.createScene(), mat = new Map(); let pred = 0;
  const kov = d.createMaterial("kov"), maj = d.createMaterial("Majak").setBaseColorFactor([1, 0.254, 0, 1]);
  const dajMat = async (m) => {
    if (m.getName() === "Majak") return maj; const t = m.getBaseColorTexture(); if (!t) return kov; if (mat.has(m)) return mat.get(m);
    const n = d.createMaterial(m.getName()).setBaseColorTexture(d.createTexture(m.getName()).setMimeType("image/webp").setImage(await sharp(Buffer.from(t.getImage())).resize({ width: 900, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer())).setAlphaMode("BLEND").setRoughnessFactor(0.4).setMetallicFactor(0); mat.set(m, n); return n;
  };
  const zber = async (n, M, sk) => {
    const me = n.getMesh(); if (me && !/^(Clanky|Retaz)_/.test(n.getName())) for (const p of me.listPrimitives()) if (!VYHOD.test(p.getMaterial().getName())) { const m = await dajMat(p.getMaterial()); if (!sk.has(m)) sk.set(m, []); sk.get(m).push([p, M]); }
    for (const c of n.listChildren()) if (!POHYB.test(c.getName()) && !/^(Clanky|Retaz)_/.test(c.getName())) await zber(c, nas(M, c.getMatrix()), sk);
  };
  const kopiruj = async (n, rodic) => {
    const u = d.createNode(n.getName()).setMatrix(n === src.getRoot().listNodes().find((q) => q.getName() === koren) ? JED : n.getMatrix()); rodic.addChild(u); const sk = new Map(); await zber(n, JED, sk);
    let k = 0; for (const [m, l] of sk) {
      const P = [], N = [], C = [], R = [], U = [], I = []; let o = 0;
      for (const [p, M] of l) { const a = p.getAttribute("POSITION"), b = p.getAttribute("NORMAL"), t = p.getAttribute("TEXCOORD_0"), q = p.getMaterial(), f = q.getBaseColorFactor(), v = [];
        for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); P.push(...[0, 1, 2].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r])); b.getElement(i, v); const w = [0, 1, 2].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2]), h = Math.hypot(...w) || 1; N.push(...w.map((x) => x / h)); if (m === kov) { C.push(f[0], f[1], f[2]); R.push(q.getRoughnessFactor(), q.getMetallicFactor()); } else if (t) { t.getElement(i, v); U.push(v[0], v[1]); } }
        const x = p.getIndices(); if (x) for (const e of x.getArray()) I.push(e + o); else for (let i = 0; i < a.getCount(); i++) I.push(i + o); o += a.getCount(); }
      pred += I.length / 3; const A = (t, arr) => d.createAccessor().setType(t).setArray(arr).setBuffer(buf), p = d.createPrimitive().setMaterial(m).setIndices(A("SCALAR", new Uint32Array(I))).setAttribute("POSITION", A("VEC3", new Float32Array(P))).setAttribute("NORMAL", A("VEC3", new Float32Array(N)));
      if (m === kov) p.setAttribute("COLOR_0", A("VEC3", new Float32Array(C))).setAttribute("TEXCOORD_1", A("VEC2", new Float32Array(R))); else if (U.length === (P.length / 3) * 2) p.setAttribute("TEXCOORD_0", A("VEC2", new Float32Array(U)));
      u.addChild(d.createNode(`${n.getName()}__${k++}`).setMesh(d.createMesh(n.getName()).addPrimitive(p)));
    }
    const dalej = async (x, M) => { for (const c of x.listChildren()) if (POHYB.test(c.getName())) { const w = await kopiruj(c, u); w.setMatrix(nas(M, c.getMatrix())); } else await dalej(c, nas(M, c.getMatrix())); }; await dalej(n, JED); return u;
  };
  await kopiruj(src.getRoot().listNodes().find((n) => n.getName() === koren), sc);
  await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: podiel, error: chyba }), prune({ keepLeaves: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(von, d); let n = 0, k = 0; d.getRoot().listMeshes().forEach((m) => m.listPrimitives().forEach((p) => { n += p.getIndices().getCount() / 3; k++; })); console.log(von, Math.round(pred), "->", n, "diely", k, fs.statSync(von).size);
}
await sprav("pasovy-bager-20t/bager-20t.glb", "public/models/film-pasovy.glb", "Bager");
await sprav("kolesovy-bager/kolesovy-bager.glb", "public/models/film-kolesovy.glb", "Bager", 0.13, 0.002);
await sprav("pasovy-bager-20t/bager-20t-rototilt.glb", "public/models/film-rotator.glb", "Tiltrotator", 0.35);
await sprav("sklapac-6x6/sklapac-6x6.glb", "public/models/film-sklapac.glb", "Sklapac", 0.14, 0.002);
