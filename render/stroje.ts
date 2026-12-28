import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Pomocné funkcie */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const hladko = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const krok = (a: number, b: number, v: number) => hladko((v - a) / (b - a));
/** jednoduchý opakovateľný náhodný generátor */
export function nahoda(seed: number) {
  let s = seed * 7919 + 13;
  return () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0x10000000; };
}

export type Podklady = {
  // vlastné modely z public/models/film-*.glb (vyrába ich scripts/stroje-film.mjs)
  pasovy: THREE.Object3D; kolesovy: THREE.Object3D; rotator: THREE.Object3D; sklapac: THREE.Object3D;
  zemina: THREE.Material;
  strk: THREE.Material;
};

const TMAVA = new THREE.MeshStandardMaterial({ color: "#17181a", metalness: 0.55, roughness: 0.5 });
const PAS = new THREE.MeshStandardMaterial({ color: "#4b4845", metalness: 0.7, roughness: 0.52 });
const RETAZ = new THREE.MeshStandardMaterial({ color: "#8d8f93", metalness: 0.95, roughness: 0.35 });

const tien = <T extends THREE.Object3D>(o: T) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { const p = ((m as THREE.Mesh).material as THREE.Material).transparent; m.castShadow = !p; m.receiveShadow = true; } }); return o; };
const GUMA = new THREE.MeshStandardMaterial({ color: "#0d0d0e", metalness: 0, roughness: 0.42 });
const SKLO = new THREE.MeshPhysicalMaterial({ color: "#0b1210", metalness: 0, roughness: 0.03, transparent: true, opacity: 0.34, envMapIntensity: 1.7, specularIntensity: 1, depthWrite: false });
const OBSLUHA = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** Lak a kov strojov: farba z vrcholov, drsnosť a kov z druhého UV, navrch prach a blato. */
export function lak(hlina: THREE.Texture, spina: number) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.35, clearcoat: 1, clearcoatRoughness: 0.06 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tH = { value: hlina };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aRM; varying vec2 vRM; varying vec3 vL; varying vec3 vLN; varying float vHore;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vRM=aRM; vL=position; vLN=normal; vHore=normalize(mat3(modelMatrix)*normal).y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRM; varying vec3 vL; varying vec3 vLN; varying float vHore; uniform sampler2D tH; float spin; float lesk; float skara;")
      .replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>\n").replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.clearcoat*=lesk;")
      // zapečené tienenie: škáry nevidia oblohu
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=skara; reflectedLight.indirectSpecular*=skara*skara; reflectedLight.directDiffuse*=mix(.55,1.,skara); clearcoatSpecularIndirect*=smoothstep(.15,.8,skara);")
      .replace("#include <color_fragment>", `#include <color_fragment>
        skara=smoothstep(.0,.92,vColor.a); diffuseColor.a=1.;
        vec3 w3=pow(abs(vLN),vec3(4.)); w3/=(w3.x+w3.y+w3.z+1e-4); float q1=texture2D(tH,vL.zy*.23).g*w3.x+texture2D(tH,vL.xz*.23).g*w3.y+texture2D(tH,vL.xy*.23).g*w3.z, q2=texture2D(tH,vL.xy*1.1+vL.z).g;
        spin=clamp(smoothstep(.62,.18,(q1*.7+q2*.3)*1.15-${spina.toFixed(2)}*.35)*${(0.2 + spina * 0.75).toFixed(2)}+max(vHore,0.)*${(0.04 + spina * 0.4).toFixed(2)}+(1.-skara)*(.25+q2*.5)*${(0.12 + spina * 0.5).toFixed(2)},0.,.9); float sklo=(1.-smoothstep(.16,.24,vRM.x))*(1.-step(.5,vRM.y))*(1.-step(.1,diffuseColor.g)); spin*=1.-sklo*.92; float zlta=smoothstep(.12,.35,diffuseColor.r-diffuseColor.b)*smoothstep(.1,.3,diffuseColor.g); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.40,.004),zlta*.85);${spina > 0.5 ? " diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.09,.095),zlta); zlta=0.;" : ""} if(sklo>.5) diffuseColor.rgb=vec3(.012,.016,.018); lesk=max(max(zlta,smoothstep(.5,.75,min(diffuseColor.r,diffuseColor.b))),sklo)*(1.-spin); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.215,.145)*(.55+q2),spin);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(clamp(vRM.x+.06,.06,1.),.95,spin);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vRM.y*(1.-spin);");
  };
  m.customProgramCacheKey = () => "lak5" + spina;
  return m;
}
/** priradí materiály načítanému modelu */
export function nalakuj(o: THREE.Object3D, cisty: THREE.Material, spinavy: THREE.Material, auto = false) {
  const S = auto ? /^Koleso/ : /^(Podvozok|Koleso|Hnacie|Napinacie|Lyzica_hlb|Rotacia|Naklon|Pas_)/;
  o.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.name === "kov") { m.geometry.setAttribute("aRM", m.geometry.attributes.uv1); m.material = S.test(m.name || m.parent!.name) || S.test(m.parent!.name) ? spinavy : cisty; }
    else if (mat.name === "Majak") { mat.emissive.set("#ff7a10"); mat.name = "Majak"; }
    else if (mat.name === "Sklo") { m.material = SKLO; m.renderOrder = 2; }
    else { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.depthWrite = false; }
  });
}

/** hrudkovitá kopa (náklad, lyžica) */
export function hrudka(rx: number, ry: number, rz: number, seed = 1, detail = 26) {
  const g = new THREE.SphereGeometry(1, detail, Math.round(detail / 2), 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position, r = nahoda(seed), f = Array.from({ length: 6 }, () => [r() * 9 + 2, r() * 9 + 2, r() * 6]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let n = 0; f.forEach(([a, b, c], k) => (n += Math.sin(x * a + z * b + c) / (k + 2)));
    p.setXYZ(i, x * rx * (1 + n * 0.03), Math.max(0, y ** 1.15 + n * 0.09 * y) * ry, z * rz * (1 + n * 0.03));
  }
  g.computeVertexNormals();
  return g;
}

/** ohybná hydraulická hadica medzi dvoma bodmi s danými smermi */
class Hadica {
  g = new THREE.BufferGeometry(); private static N = 14; private static K = 6;
  constructor(private r: number) {
    const { N, K } = Hadica, ix: number[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + ((k + 1) % K); ix.push(a, b, a + K, b, b + K, a + K); }
    this.g.setIndex(ix); this.g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3)); this.g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((N + 1) * K * 3), 3));
  }
  /** a, b sú konce, ta a tb sú smery von z príchytiek (dĺžka = tuhosť) */
  daj(a: V3, ta: V3, b: V3, tb: V3) {
    const { N, K } = Hadica, P = this.g.attributes.position, O = this.g.attributes.normal, c1 = a.map((v, i) => v + ta[i]), c2 = b.map((v, i) => v + tb[i]);
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t, p = a.map((v, k) => u * u * u * v + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k]), d = a.map((v, k) => u * u * (c1[k] - v) + 2 * u * t * (c2[k] - c1[k]) + t * t * (b[k] - c2[k])), l = Math.hypot(d[0], d[1], d[2]) || 1, dx = d[0] / l, dy = d[1] / l, dz = d[2] / l;
      // n1 kolmo na smer v rovine ramena, n2 dopočítaný
      const h = Math.hypot(dx, dy) || 1, n1 = [-dy / h, dx / h, 0], n2 = [dy * n1[2] - dz * n1[1], dz * n1[0] - dx * n1[2], dx * n1[1] - dy * n1[0]];
      for (let k = 0; k < K; k++) { const f = (k / K) * Math.PI * 2, q = Math.cos(f), s = Math.sin(f), X = n1[0] * q + n2[0] * s, Y = n1[1] * q + n2[1] * s, Z = n1[2] * q + n2[2] * s; O.setXYZ(i * K + k, X, Y, Z); P.setXYZ(i * K + k, p[0] + X * this.r, p[1] + Y * this.r, p[2] + Z * this.r); }
    }
    P.needsUpdate = O.needsUpdate = true;
  }
}
/** obsluha v kabíne: reflexná vesta, prilba, ruky na pákach (súradnice nadstavby) */
function obsluha() {
  const f = (g: THREE.BufferGeometry, c: string) => { const q = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); return q; };
  const cap = (a: V3, b: V3, r: number, c: string) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), v = B.clone().sub(A), g = new THREE.CapsuleGeometry(r, v.length(), 5, 12); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); const m = A.add(B).multiplyScalar(0.5); return f(g.translate(m.x, m.y, m.z), c); };
  const z = -0.85, V = "#ff5a0a", T = "#1d2530", diely = [cap([0.12, 0.86, z], [0.1, 1.2, z], 0.17, V), cap([0.1, 1.2, z - 0.13], [0.1, 1.2, z + 0.13], 0.09, V), f(new THREE.SphereGeometry(0.105, 18, 14).scale(1, 1.2, 0.92).translate(0.14, 1.49, z), "#b98263"), f(new THREE.SphereGeometry(0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 1, 1).translate(0.135, 1.53, z), "#e9e9e4"), f(new THREE.CylinderGeometry(0.17, 0.17, 0.014, 20).scale(1.05, 1, 0.85).translate(0.16, 1.53, z), "#e9e9e4"), f(new THREE.CylinderGeometry(0.176, 0.176, 0.05, 18).translate(0.115, 0.98, z), "#dfe2d2")];
  for (const s of [-1, 1]) diely.push(cap([0.1, 1.2, z + s * 0.21], [0.2, 0.96, z + s * 0.25], 0.055, V), cap([0.2, 0.96, z + s * 0.25], [0.45, 0.97, z + s * 0.23], 0.045, T), cap([0.16, 0.76, z + s * 0.1], [0.55, 0.78, z + s * 0.12], 0.08, T), cap([0.55, 0.78, z + s * 0.12], [0.68, 0.42, z + s * 0.12], 0.06, T), f(new THREE.SphereGeometry(0.05, 10, 8).translate(0.5, 0.98, z + s * 0.23), "#b98263"));
  return new THREE.Mesh(mergeGeometries(diely)!, OBSLUHA);
}

export type Poza = { uhol: number; r: number; y: number; n: number; rot: number };
type V2 = [number, number]; type V3 = [number, number, number];
const oto = (p: V2, a: number): V2 => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const plus = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];

/** príchytky hadíc na jednotlivých dieloch */
const HAD = {
  kolesovy: { start: [-0.12, 0.95] as V2, pata: [0.95, 0.5] as V2, kon: [3.95, 0.3] as V2, nas: [0.6, 0.3] as V2, pad: -0.32, pad2: -0.35, z: 0.2, zn: 0.2 },
  pasovy: { start: [-0.12, 0.95] as V2, pata: [0.95, 0.5] as V2, kon: [3.95, 0.3] as V2, nas: [0.6, 0.3] as V2, pad: -0.32, pad2: -0.35, z: 0.2, zn: 0.2 },
};

/** Bager s kĺbmi. Čelom ide v smere +Z. Ramená počíta spätne z polohy závesu lyžice (r od osi otáčania, y nad zemou). */
export class Bager extends THREE.Group {
  lyz = new THREE.Object3D(); hak = new THREE.Object3D(); spicka = new THREE.Object3D(); naklad: THREE.Mesh;
  private u: Record<string, THREE.Object3D> = {}; private k: number; private AK: number; private L1: number; private L2: number; private a1: number; private koleno: number; private P: V2; private zub: number;
  private clanky?: THREE.InstancedMesh; private tocia: { o: THREE.Object3D; r: number; l: boolean }[] = []; private drahaL = 0; private drahaP = 0; private majak: THREE.MeshStandardMaterial[] = []; private hadice: Hadica[] = [];
  poza: Poza = { uhol: 0, r: 6, y: 2.4, n: 0.2, rot: 0 };
  /** natočenie lyžice pri n = 0 (drží náklad) */
  private static B0 = -2.225;

  constructor(p: Podklady, private volba: { kolesovy?: boolean; hak?: boolean; rotator?: boolean } = {}) {
    super();
    const telo = (volba.kolesovy ? p.kolesovy : p.pasovy).clone(true), u = this.u; telo.traverse((o) => { if (o.name && !u[o.name]) u[o.name] = o; });
    this.k = volba.kolesovy ? 1.15 : 1; telo.rotation.y = -Math.PI / 2; telo.scale.setScalar(this.k); this.add(telo);
    const V = (u.Vyloznik ??= u.Vyloznik_1), kon = u.Vyloznik_koniec ?? u.Vyloznik_2, N = u.Nasada; u.koniec = kon;
    this.AK = V.scale.x; this.koleno = 2 * Math.atan2(kon.quaternion.z, kon.quaternion.w); kon.rotation.set(0, 0, this.koleno);
    const kb = plus([kon.position.x, kon.position.y], oto([N.position.x, N.position.y], this.koleno));
    this.L1 = Math.hypot(...kb) * this.AK; this.a1 = Math.atan2(kb[1], kb[0]); this.L2 = u.Lyzica_kyv.position.x * this.AK; this.P = [V.position.x, u.Nadstavba.position.y + V.position.y];
    for (const o of Object.values(u)) if (/_(valec|piest|tahlo)$|_tahlo$|^(Vyloznik|Vyloznik_1|Nasada|Lyzica_kyv|Nadstavba)$/.test(o.name)) { const z = 2 * Math.atan2(o.quaternion.z, o.quaternion.w); if (o.name !== "Nadstavba") o.rotation.set(0, 0, z); else o.rotation.set(0, 0, 0); }
    const kyv = u.Lyzica_kyv; this.zub = 1.46;
    this.naklad = new THREE.Mesh(hrudka(0.56, 0.34, 0.5, 5, 18).rotateX(Math.PI), p.zemina); this.naklad.position.set(0.66, -0.1, 0); kyv.add(this.naklad);
    this.lyz.position.set(0.9, -0.1, 0); this.hak.position.set(0.55, 0, 0); kyv.add(this.lyz, this.hak);
    if (volba.rotator) { u.Lyzica_hlbkova.visible = false; const r = p.rotator.clone(true); r.traverse((o) => { if (o.name && !u[o.name]) u[o.name] = o; }); kyv.add(r); this.zub = 1.63; this.naklad.position.set(1.1, -0.02, 0); this.naklad.scale.z = 1.5; u.Rotacia.rotation.order = "XYZ"; u.Rotacia.add(this.naklad); this.naklad.position.x -= 0.54; this.naklad.position.y -= 0.19; }
    if (volba.hak) {
      u.Lyzica_hlbkova.visible = false; this.naklad.visible = false; const g = (q: THREE.BufferGeometry) => (q.index ? q.toNonIndexed() : q);
      kyv.add(new THREE.Mesh(mergeGeometries([box(0.34, 0.62, 0.05, 0.1, 0.18, -0.14), box(0.34, 0.62, 0.05, 0.1, 0.18, 0.14), box(0.1, 0.5, 0.36, 0.27, 0.15, 0), box(0.22, 0.16, 0.05, 0.38, 0, 0), new THREE.TorusGeometry(0.085, 0.026, 8, 18).translate(0.5, 0, 0)].map(g))!, TMAVA));
    }
    this.spicka.position.set(this.zub * 0.99, -0.19, 0); kyv.add(this.spicka);
    telo.traverse((o) => { const m = o as THREE.Mesh; if (/^Koleso_/.test(o.name) && !o.name.includes("__")) this.tocia.push({ o, r: 0.525 * this.k, l: o.name.endsWith("L") }); if (/^(Hnacie|Napinacie)_koleso_\w+$/.test(o.name) && !o.name.includes("__")) this.tocia.push({ o, r: 0.41, l: o.name.endsWith("Lavy") }); if (m.isMesh && (m.material as THREE.Material).name === "Majak") { m.material = (m.material as THREE.Material).clone(); this.majak.push(m.material as THREE.MeshStandardMaterial); } });
    this.tocia.forEach((t) => t.o.rotation.set(0, 0, 0));
    u.Nadstavba.add(obsluha());
    for (let i = 0; i < 12; i++) { const h = new Hadica(i < 4 ? 0.026 : 0.019); this.hadice.push(h); const m = new THREE.Mesh(h.g, GUMA); m.frustumCulled = false; u.Nadstavba.add(m); }
    if (!volba.kolesovy) this.pasy();
    tien(this); this.nastav(this.poza);
  }

  private pasy() {
    const g = mergeGeometries([box(0.6, 0.024, 0.172, 0, 0.044, 0), ...[-0.068, 0, 0.068].map((z) => box(0.6, 0.036, 0.018, 0, 0.068, z)), box(0.03, 0.062, 0.185, -0.075, 0, 0), box(0.03, 0.062, 0.185, 0.075, 0, 0)])!;
    this.clanky = new THREE.InstancedMesh(g, PAS, 94); this.clanky.frustumCulled = false; this.add(this.clanky); this.posunPasy(0, 0);
  }
  private static m = new THREE.Matrix4(); private static q = new THREE.Quaternion(); private static e = new THREE.Euler(); private static p = new THREE.Vector3(); private static s = new THREE.Vector3(1, 1, 1);
  private posunPasy(l: number, pr: number) {
    if (!this.clanky) return;
    const R = 0.366, Y = 0.456, B = 1.6775, rovno = 2 * B, n = 47, obvod = 2 * rovno + 2 * Math.PI * R;
    for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) {
      let d = (((i / n) * obvod - (s ? pr : l)) % obvod + obvod) % obvod, y: number, z: number, a: number;
      if (d < rovno) { z = -B + d; y = Y - R; a = Math.PI; } // spodok leží na zemi
      else if ((d -= rovno) < Math.PI * R) { a = Math.PI - d / R; z = B + Math.sin(a) * R; y = Y + Math.cos(a) * R; }
      else if ((d -= Math.PI * R) < rovno) { z = B - d; y = Y + R; a = 0; }
      else { d -= rovno; a = -d / R; z = -B + Math.sin(a) * R; y = Y + Math.cos(a) * R; }
      Bager.p.set(s ? -1.125 : 1.125, y, z); Bager.q.setFromEuler(Bager.e.set(a, 0, 0)); this.clanky.setMatrixAt(s * n + i, Bager.m.compose(Bager.p, Bager.q, Bager.s));
    }
    this.clanky.instanceMatrix.needsUpdate = true;
  }
  /** posun podvozku o vzdialenosť (pásy / kolesá sa točia) */
  chod(d: number) { this.drahaL += d; this.drahaP += d; this.posunPasy(this.drahaL, this.drahaP); this.tocia.forEach((t) => (t.o.rotation.z -= d / t.r)); }

  /** premení bod (v súradniciach rodiča) na natočenie a vyloženie závesu lyžice */
  zBodu(x: number, y: number, z: number, n = 0.2, rot = 0): Poza {
    const dx = x - this.position.x, dz = z - this.position.z; return { uhol: Math.atan2(dx, dz) - this.rotation.y, r: Math.hypot(dx, dz), y: y - this.position.y, n, rot };
  }
  /** ako zBodu, ale zadáva sa poloha zubov lyžice */
  zoSpicky(x: number, y: number, z: number, n = 0, rot = 0): Poza {
    const R = this.zub * this.AK * this.k, a = Bager.B0 - n - 0.13, p = this.zBodu(x, y - R * Math.sin(a), z, n, rot); p.r -= R * Math.cos(a); return p;
  }

  private piest(meno: string, koniec: V2) {
    const v = this.u[meno + "_valec"], q = this.u[meno + "_piest"]; if (!v || !q) return;
    v.rotation.z = q.rotation.z = Math.atan2(koniec[1] - v.position.y, koniec[0] - v.position.x); q.position.x = koniec[0]; q.position.y = koniec[1];
  }
  nastav(p: Poza) {
    this.poza = p; const { L1, L2, AK, u } = this, V = u.Vyloznik;
    u.Nadstavba.rotation.y = p.uhol;
    const dx = p.r / this.k - this.P[0], dy = p.y / this.k - this.P[1], d = clamp(Math.hypot(dx, dy), L1 - L2 + 0.35, L1 + L2 - 0.04), f = Math.atan2(dy, dx);
    const f1 = f + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), boom = f1 - this.a1;
    const nas = Math.atan2(Math.sin(f) * d - Math.sin(f1) * L1, Math.cos(f) * d - Math.cos(f1) * L1), nr = nas - boom - this.koleno;
    let b = (this.volba.hak ? -Math.PI / 2 : Bager.B0 - p.n) - nas; b = clamp(Math.atan2(Math.sin(b), Math.cos(b)), -2.2, 0.85);
    V.rotation.z = boom; u.Nasada.rotation.z = nr; u.Lyzica_kyv.rotation.z = b; if (u.Rotacia) u.Rotacia.rotation.x = p.rot;
    // hadice: 0–3 nadstavba→výložník, 4–9 výložník→násada, 10–11 násada→rýchloupínač
    const K = u.koniec, N = u.Nasada, uV = (q: V2): V2 => plus([V.position.x, V.position.y], oto([q[0] * AK, q[1] * AK], boom)), uK = (q: V2) => uV(plus([K.position.x, K.position.y], oto(q, this.koleno))), uN = (q: V2) => uK(plus([N.position.x, N.position.y], oto(q, nr))), uL = (q: V2) => uN(plus([2.3, 0], oto(q, b)));
    const smer = (f: (q: V2) => V2, o: V2, s: V2): V2 => { const A = f(o), C = f([o[0] + s[0], o[1] + s[1]]); return [C[0] - A[0], C[1] - A[1]]; }, H = this.volba.kolesovy ? HAD.kolesovy : HAD.pasovy;
    this.hadice.forEach((h, i) => {
      if (i < 4) { const z = -0.105 + i * 0.07, e = uV(H.pata), t = smer(uV, H.pata, [-0.45, 0.12]); h.daj([H.start[0], H.start[1], z * 1.5], [-0.12, 0.62 + (i % 2) * 0.05, 0], [e[0], e[1], z], [t[0], t[1], 0]); }
      else if (i < 10) { const s = i < 7 ? -1 : 1, k = (i - 4) % 3, A: V2 = [H.kon[0] - k * 0.05, H.kon[1] - k * 0.07], B2: V2 = [H.nas[0] + k * 0.05, H.nas[1] - k * 0.07], a = uK(A), t = smer(uK, A, [0.5 + k * 0.05, H.pad - k * 0.05]), e = uN(B2), w = smer(uN, B2, [-0.42 - k * 0.04, H.pad2 - k * 0.04]), z = s * (H.z + k * 0.012); h.daj([a[0], a[1], z], [t[0], t[1], s * 0.1], [e[0], e[1], s * (H.zn + k * 0.012)], [w[0], w[1], s * 0.16]); }
      else { const s = i === 10 ? -1 : 1, a = uN([1.72, 0.2]), t = smer(uN, [1.72, 0.2], [0.4, 0.22]), e = uL([0.1, 0.3]), w = smer(uL, [0.1, 0.3], [-0.24, 0.2]); h.daj([a[0], a[1], s * 0.15], [t[0], t[1], s * 0.14], [e[0], e[1], s * 0.12], [w[0], w[1], s * 0.12]); }
    });
    // hydraulika a pákový mechanizmus
    const bm = plus([V.position.x, V.position.y], oto([1.72 * AK, 0.66 * AK], boom)); this.piest("Vyloznik_L", bm); this.piest("Vyloznik_P", bm);
    this.piest("Nasada", plus([u.Nasada.position.x, u.Nasada.position.y], oto([-0.56, 0.24], nr)));
    const G: V2 = [1.92, 0.04], B = plus([2.3, 0], oto([-0.05, 0.38], b)), ex = B[0] - G[0], ey = B[1] - G[1], e = Math.hypot(ex, ey), q = (0.42 ** 2 - 0.43 ** 2 + e * e) / (2 * e), h = Math.sqrt(Math.max(0, 0.42 ** 2 - q * q)), R: V2 = [G[0] + (ex * q - ey * h) / e, G[1] + (ey * q + ex * h) / e];
    this.piest("Lyzica", R); u.Kyvne_tahlo.rotation.z = Math.atan2(R[1] - G[1], R[0] - G[0]); u.Spojovacie_tahlo.position.set(R[0], R[1], 0); u.Spojovacie_tahlo.rotation.z = Math.atan2(B[1] - R[1], B[0] - R[0]);
  }
  /** 0 – prázdna, 1 – plná lyžica */
  napln(f: number) { this.naklad.visible = f > 0.03 && !this.volba.hak; const s = Math.max(0.05, f); this.naklad.scale.set(s, s, s * (this.volba.rotator ? 1.5 : 1)); }
  blikaj(t: number) { for (const m of this.majak) m.emissiveIntensity = 0.5 + 5 * Math.max(0, Math.sin(t * 7)) ** 8; }
}

/** kľúčové snímky pohybu bagra */
export type Kluc = { t: number; poza: Poza; plna?: number };
export function vzorka(k: Kluc[], t: number): Poza & { plna: number } {
  let i = 0;
  while (i < k.length - 2 && t >= k[i + 1].t) i++;
  const a = k[i], b = k[i + 1], f = hladko((t - a.t) / (b.t - a.t));
  let du = b.poza.uhol - a.poza.uhol; du = Math.atan2(Math.sin(du), Math.cos(du));
  return { uhol: a.poza.uhol + du * f, r: mix(a.poza.r, b.poza.r, f), y: mix(a.poza.y, b.poza.y, f), n: mix(a.poza.n, b.poza.n, f), rot: mix(a.poza.rot, b.poza.rot, f), plna: mix(a.plna ?? 0, b.plna ?? 0, f) };
}

/** Sklápač. Čelom ide v smere +Z. */
export class Sklapac extends THREE.Group {
  private u: Record<string, THREE.Object3D> = {}; private kolesa: THREE.Object3D[] = []; private kopa = new THREE.Group();
  constructor(p: Podklady, material: THREE.Material) {
    super();
    const m = p.sklapac.clone(true); m.rotation.y = -Math.PI / 2; this.add(m);
    m.traverse((o) => { if (o.name && !this.u[o.name]) this.u[o.name] = o; if (/^Koleso_\d_[LP]$/.test(o.name)) { o.rotation.set(0, 0, 0); this.kolesa.push(o); } });
    const hore = new THREE.Mesh(hrudka(2.3, 0.62, 1.08, 9, 32), material), dno = new THREE.Mesh(new THREE.BoxGeometry(4.72, 1, 2.2).translate(0, -0.5, 0), material); hore.position.y = -0.04;
    this.kopa.add(hore, dno); this.kopa.position.set(2.04, 1, 0); this.u.Korba.add(this.kopa); this.u.Korba.rotation.set(0, 0, 0); this.u.Zadne_celo.rotation.set(0, 0, 0);
    tien(this); this.vyklop(0);
  }
  chod(d: number) { this.kolesa.forEach((k) => (k.rotation.z -= d / 0.54)); }
  naplnene(f: number) { this.kopa.visible = f > 0.03; this.kopa.position.y = 0.28 + f * 0.82; this.kopa.children[1].scale.y = 0.1 + f * 0.8; this.kopa.children[0].scale.y = 0.35 + 0.65 * f; }
  vyklop(f: number) {
    const t = f * 0.88, u = this.u; u.Korba.rotation.z = t; u.Zadne_celo.rotation.z = -t;
    const q = oto([1.32 + 3.3, 2.12 - 1.2], t), dx = q[0] - 3.3 - 1.4, dy = q[1] + 1.2 - 0.98, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    for (let i = 0; i < 5; i++) { const s = ((l - 1.12) * i) / 4, n = u["Piest_" + (i + 1)]; n.position.set(1.4 + Math.cos(a) * s, 0.98 + Math.sin(a) * s, 0); n.rotation.set(0, 0, a); }
  }
}

// ---------- veľké betónové bloky (lícom +Z) ----------
export const BLOK = { d: 1.17, v: 0.457, h: 0.8 };
export function blokGeometria(seed: number) {
  const { d, v, h } = BLOK, r = nahoda(seed), nx = 22, ny = 9, g = new THREE.PlaneGeometry(d, v, nx, ny), p = g.attributes.position;
  // líce rozdelené na „lámané kamene“
  const kam: [number, number, number, number, number][] = [];
  let x = 0;
  while (x < 1) { const w = Math.min(1 - x, 0.16 + r() * 0.24), s = 1 - x - w < 0.12 ? 1 - x : w; if (r() < 0.4) kam.push([x, x + s, 0, 1, r()]); else { const m = 0.36 + r() * 0.28; kam.push([x, x + s, 0, m, r()], [x, x + s, m, 1, r()]); } x += s; }
  const farby = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) / d + 0.5, Y = p.getY(i) / v + 0.5, k = kam.find((k) => X >= k[0] - 1e-6 && X <= k[1] + 1e-6 && Y >= k[2] - 1e-6 && Y <= k[3] + 1e-6) ?? kam[0];
    const kraj = Math.min((X - k[0]) * d, (k[1] - X) * d, (Y - k[2]) * v, (k[3] - Y) * v), o = hladko(kraj / 0.045);
    const sum = Math.sin(X * 31 + seed) * Math.sin(Y * 17 + seed * 2) * 0.012 + Math.sin(X * 73 + k[4] * 30) * Math.cos(Y * 41) * 0.006;
    p.setZ(i, h / 2 - 0.02 + o * (0.035 + k[4] * 0.05 + sum));
    const f = (0.42 + 0.58 * o) * (0.82 + k[4] * 0.3), teplo = r() * 0.02 + k[4] * 0.08;
    farby.set([f * (1 + teplo), f, f * (1 - teplo)], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(farby, 3));
  const telo = new THREE.BoxGeometry(d - 0.012, v - 0.008, h - 0.02).translate(0, 0, -0.012);
  telo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(telo.attributes.position.count * 3).fill(0.8), 3));
  const vystupky = [-0.29, 0.29].map((x) => { const c = new THREE.CylinderGeometry(0.1, 0.13, 0.08, 14).translate(x, v / 2 + 0.035, -0.05); c.setAttribute("color", new THREE.BufferAttribute(new Float32Array(c.attributes.position.count * 3).fill(0.75), 3)); return c; });
  const uvNaMetre = (q: THREE.BufferGeometry) => { const P = q.attributes.position, U = q.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) * 0.6 + P.getZ(i) * 0.35 + seed * 0.37, P.getY(i) * 0.6 + P.getZ(i) * 0.5); return q; };
  g.computeVertexNormals();
  return mergeGeometries([g, telo, ...vystupky].map(uvNaMetre))!;
}

/** záves: krúžok a dve reťaze k bloku. Počiatok je hák, blok visí `dlzka` pod ním. */
export function zaves(dlzka: number, rozpat = 0.29) {
  const diely: THREE.BufferGeometry[] = [], clanok = new THREE.TorusGeometry(0.036, 0.011, 6, 10).scale(0.8, 1.45, 1);
  const retaz = (a: THREE.Vector3, b: THREE.Vector3) => {
    const v = b.clone().sub(a), n = Math.round(v.length() / 0.078), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
    for (let i = 0; i < n; i++) { const g = clanok.clone(); if (i % 2) g.rotateY(Math.PI / 2); g.applyQuaternion(q); const c = a.clone().addScaledVector(v, (i + 0.5) / n); g.translate(c.x, c.y, c.z); diely.push(g); }
  };
  const vrch = new THREE.Vector3(0, -0.12, 0);
  retaz(vrch, new THREE.Vector3(-rozpat, -dlzka, 0)); retaz(vrch, new THREE.Vector3(rozpat, -dlzka, 0));
  diely.push(new THREE.TorusGeometry(0.1, 0.02, 8, 18).translate(0, -0.06, 0));
  const m = new THREE.Mesh(mergeGeometries(diely)!, RETAZ); m.castShadow = true;
  return m;
}
