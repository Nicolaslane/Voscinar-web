// Beží v prehliadači: prehrá choreografiu zo sceny.ts a uloží geometriu, polohy a výšky terénu pre render v Blenderi.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Bager, nalakuj, Sklapac } from "./stroje";
import { hrbole, type Prach } from "./prostredie";
import { vyrobSceny } from "./sceny";

type Nast = { scena: number; t0: number; n: number; fps: number; jadro: [number, number, number, number]; krok: number; hrany?: { x?: number[]; z?: number[] }; dosah: number };
const nac = new GLTFLoader(); let mat: Parameters<typeof vyrobSceny>[0];
const M = (n: string) => Object.assign(new THREE.MeshStandardMaterial(), { name: n });
async function priprav() {
  const [a, b, c, d] = await Promise.all(["pasovy", "kolesovy", "rotator", "sklapac"].map((n) => nac.loadAsync(`/hq/film-${n}.glb`)));
  [a, b, c, d].forEach((q, i) => nalakuj(q.scene, M("cisty"), M("spinavy"), i === 3));
  mat = { pasovy: a.scene, kolesovy: b.scene, rotator: c.scene, sklapac: d.scene, zemina: M("zemina"), strk: M("strk"), teren: M("teren"), blok: M("blok"), voda: M("voda") } as never;
}
const casti: { n: string; o: number; l: number; t: string }[] = []; let kusy: ArrayBuffer[] = [], poz = 0;
const uloz = (a: Float32Array | Uint32Array | Uint8Array) => { const b = a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) as ArrayBuffer, id = casti.length; casti.push({ n: "" + id, o: poz, l: a.length, t: a instanceof Float32Array ? "f4" : a instanceof Uint32Array ? "u4" : "u1" }); kusy.push(b); poz += b.byteLength; const z = (4 - (poz % 4)) % 4; if (z) { kusy.push(new ArrayBuffer(z)); poz += z; } return id; };

function os(a: number, b: number, k: number, dosahA: number, dosahB: number, hrany: number[]) {
  const v = new Set<number>(); for (let x = a; x <= b + 1e-6; x += k) v.add(+x.toFixed(4));
  for (let s = k, x = a; x > dosahA; ) { s = Math.min(3, s * 1.07); x -= s; v.add(+Math.max(dosahA, x).toFixed(4)); }
  for (let s = k, x = b; x < dosahB; ) { s = Math.min(3, s * 1.07); x += s; v.add(+Math.min(dosahB, x).toFixed(4)); }
  hrany.forEach((h) => { for (const q of [...v]) if (Math.abs(q - h) < k * 0.6) v.delete(q); v.add(h); }); return [...v].sort((p, q) => p - q);
}
async function rob(o: Nast) {
  casti.length = 0; kusy = []; poz = 0;
  const s = vyrobSceny(mat)[o.scena](), g = s.g, sx = s.x; g.position.x = sx; const prachy: number[][][] = []; let teraz: number[][] = [];
  const prach = { zo: (z: { x: number; y: number; z: number; sila: number; rozptyl?: number; kamen?: boolean }) => { teraz.push([z.x - sx, z.y, z.z, z.sila, z.rozptyl ?? 0.6, z.kamen ? 1 : 0]); } } as unknown as Prach;
  for (let t = 0; t < o.t0; t += 1 / 30) s.krok(t, 1 / 30, prach);
  const geo = new Map<string, object>(), daj = (q: THREE.BufferGeometry) => { if (!geo.has(q.uuid)) { const A = (n: string) => { const a = q.attributes[n]; if (!a) return -1; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k); return uloz(f); }; geo.set(q.uuid, { pos: A("position"), nor: A("normal"), uv: A("uv"), col: A("color"), cn: q.attributes.color?.itemSize ?? 0, rm: A("aRM"), ix: q.index ? uloz(Uint32Array.from(q.index.array)) : -1 }); } return q.uuid; };
  type Z = { m: THREE.Mesh; f: number[]; v: number[]; dyn: Float32Array[]; inst: Float32Array[]; druh: string }; const zoz: Z[] = []; const zap: { z: { X: number[]; Z: number[]; h: Float32Array; povrch: unknown }; m: THREE.Mesh; f: Float32Array[]; fa: Float32Array[] }[] = []; let ter: THREE.Mesh | undefined;
  const w0 = new THREE.Matrix4().makeTranslation(-sx, 0, 0), W = new THREE.Matrix4(), telesa: object[] = [];
  g.updateMatrixWorld(true); g.traverse((q) => { if (q instanceof Bager || q instanceof Sklapac) telesa.push({ typ: q instanceof Sklapac ? "auto" : (q as unknown as { volba: { kolesovy?: boolean } }).volba.kolesovy ? "kolesovy" : "pasovy", M: W.multiplyMatrices(w0, q.matrixWorld).toArray() }); const m = q as THREE.Mesh; if (!m.isMesh) return; if (m.userData.teren) { ter = m; return; } if (m.userData.zaplata) { zap.push({ z: m.userData.zaplata, m, f: [], fa: [] }); return; }
    zoz.push({ m, f: [], v: [], dyn: [], inst: [], druh: (m as THREE.InstancedMesh).isInstancedMesh ? "inst" : m.frustumCulled ? "obj" : "dyn" }); });
  const posun: number[] = [];
  for (let k = 0; k < o.n; k++) {
    teraz = []; s.krok(o.t0 + k / o.fps, 1 / o.fps, prach); prachy.push(teraz); posun.push(s.posun?.(o.t0 + k / o.fps) ?? 0); g.updateMatrixWorld(true);
    for (const z of zoz) { z.f.push(...W.multiplyMatrices(w0, z.m.matrixWorld).toArray()); let v = true; for (let q: THREE.Object3D | null = z.m; q; q = q.parent) v &&= q.visible; z.v.push(v ? 1 : 0); if (z.druh === "dyn") z.dyn.push((z.m.geometry.attributes.position.array as Float32Array).slice()); if (z.druh === "inst" && (k === 0 || (z.m as THREE.InstancedMesh).count === 94)) z.inst.push(((z.m as THREE.InstancedMesh).instanceMatrix.array as Float32Array).slice(0, (z.m as THREE.InstancedMesh).count * 16)); }
    for (const z of zap) { z.f.push(z.z.h.slice()); z.fa.push((z.m.geometry.attributes.aFarba.array as Float32Array).slice()); }
  }
  const spoj = (l: Float32Array[]) => { const a = new Float32Array(l.length * (l[0]?.length ?? 0)); l.forEach((q, i) => a.set(q, i * q.length)); return uloz(a); };
  const obj = zoz.map((z) => { const m = z.m.material as THREE.MeshStandardMaterial, r: string[] = []; for (let q: THREE.Object3D | null = z.m; q; q = q.parent) if (q.name) r.push(q.name); return { druh: z.druh, geo: daj(z.m.geometry), cesta: r, mat: m.name, farba: m.color.toArray(), drs: m.roughness, kov: m.metalness, vc: !!m.vertexColors, M: uloz(new Float32Array(z.f)), vid: uloz(new Uint8Array(z.v)), dyn: z.dyn.length ? spoj(z.dyn) : -1, inst: z.inst.length ? spoj(z.inst) : -1, ni: z.inst.length, poc: (z.m as THREE.InstancedMesh).count ?? 0 }; });
  // terén v jemnej mriežke
  const t = ter!.userData.teren as { h: (x: number, z: number) => number; povrch: (x: number, z: number, y: number, s: number) => { strk?: number }; hranyX?: number[]; hranyZ?: number[] };
  const X = os(o.jadro[0], o.jadro[1], o.krok, Math.max(-o.dosah, o.scena === 6 ? -56 : -200), o.dosah, [...(o.hrany?.x ?? [])]), Zz = os(o.jadro[2], o.jadro[3], o.krok, -o.dosah * 1.4, 60, [...(o.hrany?.z ?? [])]);
  const H = new Float32Array(X.length * Zz.length), G = new Float32Array(H.length); Zz.forEach((z, j) => X.forEach((x, i) => { const y = t.h(x, z), k = j * X.length + i; H[k] = y; G[k] = t.povrch(x, z, y, 0).strk ?? 0; }));
  const mr: number[] = [], maskX = [-130, 130, -190, 60]; for (let z = maskX[2]; z < maskX[3]; z++) for (let x = maskX[0]; x < maskX[1]; x++) { const y = s.zem(x, z), p = s.priroda; mr.push((p.stromy(x, z, y) ? 1 : 0) + (p.trava(x, z, y) ? 2 : 0) + (p.kamene(x, z, y) ? 4 : 0)); }
  const meta = { nast: o, sx, posun, kam: s.kam, mobil: s.mobil, telesa, geo: Object.fromEntries(geo), obj, teren: { X: uloz(new Float32Array(X)), Z: uloz(new Float32Array(Zz)), H: uloz(H), G: uloz(G) }, zap: zap.map((z) => ({ X: uloz(new Float32Array(z.z.X)), Z: uloz(new Float32Array(z.z.Z)), f: spoj(z.f), M: (z.m.updateMatrixWorld(true), W.multiplyMatrices(w0, z.m.matrixWorld).toArray()), strk: uloz(Float32Array.from(z.z.Z.flatMap((b) => z.z.X.map((a) => (z.z.povrch as (x: number, z: number, y: number, s: number) => { strk?: number })(a, b, 0, 0).strk ?? 0)))) })), maska: uloz(new Uint8Array(mr)), maskX, prachy, casti };
  await fetch(`/uloz/${o.scena}.json`, { method: "POST", body: JSON.stringify(meta) }); await fetch(`/uloz/${o.scena}.bin`, { method: "POST", body: new Blob(kusy) });
  return [zoz.length, X.length, Zz.length, poz];
}
Object.assign(window, { priprav, rob, hrbole });
