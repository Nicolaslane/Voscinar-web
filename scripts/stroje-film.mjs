// Zmenší vlastné modely strojov pre filmovú úvodnú stránku. Použitie: node scripts/stroje-film.mjs priecinok_3d-modely priecinok_z_bager/zostav.mjs [priecinok_plny_detail]
// Do priehľadnosti farby vrcholov zapečie tienenie v škárach (AO), aby stroje sedeli aj bez drahých efektov na telefóne.
// Zachová pohyblivé uzly, ostatné diely v nich zlúči; farba je vo vrcholoch, drsnosť a kov v TEXCOORD_1.
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, simplify, weld, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import fs from "fs"; import path from "path";
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
// tretí parameter = priečinok pre modely v plnom detaile (pre filmový render)
const Z = process.argv[2], BAGRE = process.argv[3], PLNE = process.argv[4], io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const POHYB = /^(Podvozok|Nadstavba|Vyloznik(_\d|_koniec)?|Nasada|Kyvne_tahlo|Spojovacie_tahlo|Lyzica_kyv|Lyzica_hlbkova|Tiltrotator|Naklon|Rotacia|(Vyloznik_[LP]|Nasada|Lyzica|Rameno_2)_(valec|piest)|Koleso_\w+?_[LP]|Korba|Zadne_celo|Piest_\d|Pas_(Lavy|Pravy)|(Hnacie|Napinacie)_koleso_(Lavy|Pravy))$/;
const VYHOD = /^Motor$/;
const nas = (a, b) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const JED = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** rozdelí dlhé hrany, aby mal tieň na veľkých plechoch kde ležať */
function zjemni(d, buf, L) {
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    if (p.getMaterial().getName() !== "kov") continue; const at = p.listSemantics().map((s) => ({ s, a: p.getAttribute(s), n: p.getAttribute(s).getElementSize(), v: Array.from(p.getAttribute(s).getArray()) }));
    let I = Array.from(p.getIndices().getArray()); const P = at.find((q) => q.s === "POSITION").v, dl = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    for (let k = 0; k < 4; k++) {
      const st = new Map(), novy = [], str = (a, b) => { if (dl(a, b) < L) return -1; const c = a < b ? a * 1e7 + b : b * 1e7 + a; let i = st.get(c); if (i === undefined) { i = P.length / 3; for (const q of at) for (let e = 0; e < q.n; e++) q.v.push((q.v[a * q.n + e] + q.v[b * q.n + e]) / 2); st.set(c, i); } return i; };
      for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = str(a, b), y = str(b, c), z = str(c, a), n = (x >= 0) + (y >= 0) + (z >= 0);
        if (!n) novy.push(a, b, c); else if (n === 3) novy.push(a, x, z, x, b, y, z, y, c, x, y, z);
        else { const o = [a, x, b, y, c, z].filter((q) => q >= 0); if (n === 1) { const j = o.indexOf(Math.max(x, y, z)), r = [...o.slice(j), ...o.slice(0, j)]; novy.push(r[0], r[1], r[2], r[0], r[2], r[3]); } else { const j = x < 0 ? 4 : y < 0 ? 0 : 2, V = [a, x, b, y, c, z], q = (e) => V[(j + e) % 6]; novy.push(q(0), q(1), q(5), q(1), q(2), q(4), q(1), q(4), q(5)); } } }
      I = novy; if (!st.size) break;
    }
    for (const q of at) q.a.setArray(new Float32Array(q.v)); p.getIndices().setArray(new Uint32Array(I));
  }
}
/** koľko oblohy vidí každý vrchol (0 škára, 1 voľná plocha) */
function tienenie(d) {
  const sv = []; const w = (n) => { const M = new THREE.Matrix4().fromArray(n.getWorldMatrix()); if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) sv.push([p, M]); n.listChildren().forEach(w); }; d.getRoot().listScenes()[0].listChildren().forEach(w);
  const poz = []; const v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3();
  for (const [p, M] of sv) { if (p.getMaterial().getName() !== "kov") continue; const a = p.getAttribute("POSITION").getArray(); for (const i of p.getIndices().getArray()) { v.fromArray(a, i * 3).applyMatrix4(M); poz.push(v.x, v.y, v.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(poz), 3)); const bvh = new MeshBVH(g), K = 40, D = 1.1, r = new THREE.Ray(), t = new THREE.Vector3(), b = new THREE.Vector3();
  const sm = Array.from({ length: K }, (_, i) => { const u = (i + 0.5) / K, f = i * 2.39996, s = Math.sqrt(u); return [Math.cos(f) * s, Math.sin(f) * s, Math.sqrt(1 - u)]; });
  for (const [p, M] of sv) { if (p.getMaterial().getName() !== "kov") continue; N.getNormalMatrix(M); const a = p.getAttribute("POSITION").getArray(), o = p.getAttribute("NORMAL").getArray(), c = p.getAttribute("COLOR_0"), C = c.getArray();
    for (let i = 0; i < a.length / 3; i++) { v.fromArray(a, i * 3).applyMatrix4(M); n.fromArray(o, i * 3).applyMatrix3(N).normalize(); t.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, t); let s = 0; r.origin.copy(v).addScaledVector(n, 0.006);
      for (const [x, y, z] of sm) { r.direction.set(0, 0, 0).addScaledVector(t, x).addScaledVector(b, y).addScaledVector(n, z); const h = bvh.raycastFirst(r, THREE.DoubleSide, 0, D); let q = h ? Math.sqrt(h.distance / D) : 1; if (r.direction.y < -0.05 && !h) q = Math.min(1, 0.45 + (v.y / -r.direction.y) * 0.12); s += q; }
      C[i * 4 + 3] = Math.max(0.04, s / K); } c.setArray(C); }
}
async function sprav(subor, von, koren, podiel = 0.22, chyba = 0.0016) {
  const src = await io.read(subor.startsWith("/") ? subor : `${Z}/${subor}`), d = new Document(), buf = d.createBuffer(), sc = d.createScene(), mat = new Map(); let pred = 0;
  const kov = d.createMaterial("kov"), sklo = d.createMaterial("Sklo").setBaseColorFactor([0.02, 0.03, 0.03, 0.3]).setAlphaMode("BLEND"), maj = d.createMaterial("Majak").setBaseColorFactor([1, 0.254, 0, 1]);
  const dajMat = async (m) => {
    if (m.getName() === "Majak") return maj; if (m.getName() === "Sklo") return sklo; const t = m.getBaseColorTexture(); if (!t) return kov; if (mat.has(m)) return mat.get(m);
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
        for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); P.push(...[0, 1, 2].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r])); b.getElement(i, v); const w = [0, 1, 2].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2]), h = Math.hypot(...w) || 1; N.push(...w.map((x) => x / h)); if (m === kov) { C.push(f[0], f[1], f[2], 1); R.push(q.getRoughnessFactor(), q.getMetallicFactor()); } else if (t) { t.getElement(i, v); U.push(v[0], v[1]); } }
        const x = p.getIndices(); if (x) for (const e of x.getArray()) I.push(e + o); else for (let i = 0; i < a.getCount(); i++) I.push(i + o); o += a.getCount(); }
      pred += I.length / 3; const A = (t, arr) => d.createAccessor().setType(t).setArray(arr).setBuffer(buf), p = d.createPrimitive().setMaterial(m).setIndices(A("SCALAR", new Uint32Array(I))).setAttribute("POSITION", A("VEC3", new Float32Array(P))).setAttribute("NORMAL", A("VEC3", new Float32Array(N)));
      if (m === kov) p.setAttribute("COLOR_0", A("VEC4", new Float32Array(C))).setAttribute("TEXCOORD_1", A("VEC2", new Float32Array(R))); else if (U.length === (P.length / 3) * 2) p.setAttribute("TEXCOORD_0", A("VEC2", new Float32Array(U)));
      u.addChild(d.createNode(`${n.getName()}__${k++}`).setMesh(d.createMesh(n.getName()).addPrimitive(p)));
    }
    const dalej = async (x, M) => { for (const c of x.listChildren()) if (POHYB.test(c.getName())) { const w = await kopiruj(c, u); w.setMatrix(nas(M, c.getMatrix())); } else await dalej(c, nas(M, c.getMatrix())); }; await dalej(n, JED); return u;
  };
  await kopiruj(src.getRoot().listNodes().find((n) => n.getName() === koren), sc);
  if (PLNE) von = path.join(PLNE, path.basename(von));
  await d.transform(weld(), ...(PLNE ? [] : [simplify({ simplifier: MeshoptSimplifier, ratio: podiel, error: chyba })]), prune({ keepLeaves: true, keepAttributes: true }));
  if (!PLNE) { zjemni(d, buf, 0.34); tienenie(d); await d.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" })); }
  await io.write(von, d); let n = 0, k = 0; d.getRoot().listMeshes().forEach((m) => m.listPrimitives().forEach((p) => { n += p.getIndices().getCount() / 3; k++; })); console.log(von, Math.round(pred), "->", n, "diely", k, fs.statSync(von).size);
}
await sprav(path.resolve(BAGRE, "pasovy.glb"), "public/models/film-pasovy.glb", "Bager", 0.42, 0.0007);
await sprav(path.resolve(BAGRE, "kolesovy.glb"), "public/models/film-kolesovy.glb", "Bager", 0.3, 0.0008);
await sprav("pasovy-bager-20t/bager-20t-rototilt.glb", "public/models/film-rotator.glb", "Tiltrotator", 0.6, 0.0006);
await sprav("sklapac-6x6/sklapac-6x6.glb", "public/models/film-sklapac.glb", "Sklapac", 0.3, 0.0009);
