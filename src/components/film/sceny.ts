import * as THREE from "three";
import { Bager, BLOK, blokGeometria, clamp, hladko, hrudka, krok, mix, nahoda, Sklapac, vzorka, zaves, type Kluc, type Podklady } from "./stroje";
import { hrbole, Prach, teren, type Miesto, type Povrch, type Vyska } from "./prostredie";

type B3 = [number, number, number];
export type Zaber = { poz: B3; ciel: B3 };
export type Scena = {
  g: THREE.Group; x: number; cyklus: number; t0: number; hustota: number;
  zem: Vyska; // v súradniciach záberu
  kam: Zaber; mobil: Zaber;
  posun?: (t: number) => number; // kamera ide so strojmi
  krok: (t: number, dt: number, prach: Prach) => void;
  reset?: () => void;
  priroda: { stromy: Miesto; trava: Miesto; kamene: Miesto; x?: [number, number]; kx?: [number, number]; kz?: [number, number] };
};
export type Materialy = Podklady & { teren: THREE.Material; blok: THREE.Material; voda: THREE.Material };

const vBoxe = (x: number, z: number, b: number[], o = 0) => x > b[0] + o && x < b[1] - o && z > b[2] + o && z < b[3] - o;
const rad = (a: number, b: number, k: number) => Array.from({ length: Math.round((b - a) / k) + 1 }, (_, i) => a + ((b - a) * i) / Math.round((b - a) / k));

/** kúsok terénu, ktorý sa dá za behu odkopávať a prisýpať */
class Zaplata {
  m: THREE.Mesh; h: Float32Array; private h0: Float32Array; private zmena = false; private f0: Float32Array;
  constructor(private X: number[], private Z: number[], vyska: Vyska, povrch: Povrch, mat: THREE.Material) {
    const n = X.length, k = Z.length, p = new Float32Array(n * k * 3), s = new Float32Array(n * k), f = new Float32Array(n * k * 3), ix: number[] = [];
    this.h = new Float32Array(n * k);
    for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = j * n + i, y = vyska(X[i], Z[j]), o = povrch(X[i], Z[j], y, 0); this.h[q] = y; p.set([X[i], y, Z[j]], q * 3); s[q] = o.strk ?? 0; f.set(o.farba ?? [1, 1, 1], q * 3); }
    for (let j = 0; j < k - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    this.h0 = this.h.slice(); this.f0 = f.slice();
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aStrk", new THREE.BufferAttribute(s, 1)); g.setAttribute("aFarba", new THREE.BufferAttribute(f, 3)); g.setIndex(ix); g.computeVertexNormals();
    this.m = new THREE.Mesh(g, mat); this.m.receiveShadow = true; this.m.castShadow = true; this.m.frustumCulled = false;
  }
  private kazdy(x: number, z: number, r: number, f: (q: number, dx: number, dz: number) => void) {
    const n = this.X.length;
    for (let j = 1; j < this.Z.length - 1; j++) { const dz = this.Z[j] - z; if (Math.abs(dz) > r) continue; for (let i = 1; i < n - 1; i++) { const dx = this.X[i] - x; if (Math.abs(dx) <= r) f(j * n + i, dx, dz); } }
  }
  /** lyžica šírky 2s, natočená o uhol, odreže všetko nad y */
  odrez(x: number, y: number, z: number, uhol: number, s = 0.85, hl = 0.38, tmav = 0.78) {
    const c = Math.cos(uhol), q = Math.sin(uhol), f = this.m.geometry.attributes.aFarba as THREE.BufferAttribute;
    this.kazdy(x, z, s + hl, (i, dx, dz) => { if (Math.abs(dx * c - dz * q) > s || Math.abs(dx * q + dz * c) > hl) return; if (this.h[i] > y) { this.h[i] = Math.max(y, this.h[i] - 0.16); f.setXYZ(i, tmav, tmav * 0.95, tmav * 0.92); f.needsUpdate = true; this.zmena = true; } });
  }
  prisyp(x: number, z: number, r: number, dh: number, max: number) {
    this.kazdy(x, z, r, (i, dx, dz) => { const k = 1 - Math.hypot(dx, dz) / r; if (k > 0 && this.h[i] < max) { this.h[i] = Math.min(max, this.h[i] + dh * hladko(k)); this.zmena = true; } });
  }
  krok() {
    if (!this.zmena) return; this.zmena = false; const p = this.m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.h.length; i++) p.setY(i, this.h[i]); p.needsUpdate = true; this.m.geometry.computeVertexNormals();
  }
  reset() { this.h.set(this.h0); (this.m.geometry.attributes.aFarba as THREE.BufferAttribute).set(this.f0).needsUpdate = true; this.zmena = true; this.krok(); }
}

type Kop = { kde: B3; kam: B3; tah?: number };
const V = new THREE.Vector3();
/** opakované naberanie a vysypanie. kde = zuby v zábere, kam = kĺb nad miestom vysypania */
class Kopanie {
  private k = new Map<number, Kluc[]>(); f = 0; i = 0;
  constructor(private b: Bager, private zoznam: (i: number) => Kop, private T: number, private kamen = false) {}
  private kluce(i: number) {
    let v = this.k.get(i); if (v) return v; const b = this.b, z = this.zoznam(i), d = this.zoznam(i + 1), tah = z.tah ?? 1.9;
    const s = (q: Kop, dy: number, n: number, dr: number) => { const p = b.zoSpicky(q.kde[0], q.kde[1] + dy, q.kde[2], n); p.r += dr; return p; };
    const nad = b.zBodu(...z.kam, 0.42), sype = { ...b.zBodu(...z.kam, -1.45), r: nad.r };
    v = [{ t: 0, poza: s(z, 1.3, -0.75, 0.5) }, { t: 0.1, poza: s(z, 0.35, -0.7, 0.35) }, { t: 0.2, poza: s(z, 0, -0.35, -tah * 0.45), plna: 0.35 }, { t: 0.31, poza: s(z, 0.25, 0.35, -tah), plna: 1 }, { t: 0.43, poza: { ...s(z, 2.6, 0.45, -tah), y: Math.max(nad.y - 0.4, s(z, 2.2, 0.45, -tah).y) }, plna: 1 },
      { t: 0.62, poza: nad, plna: 1 }, { t: 0.73, poza: sype, plna: 0 }, { t: 0.79, poza: { ...sype, n: -1.3 } }, { t: 1, poza: s(d, 1.3, -0.75, 0.5) }];
    this.k.set(i, v); if (this.k.size > 4) this.k.delete([...this.k.keys()].find((q) => q !== i)!); return v;
  }
  krok(t: number, dt: number, prach: Prach, gx: number) {
    this.i = Math.floor(t / this.T); this.f = (t / this.T) % 1; const p = vzorka(this.kluce(this.i), this.f), b = this.b, f = this.f;
    b.nastav(p); b.napln(p.plna); b.blikaj(t); b.updateMatrixWorld(true); b.spicka.getWorldPosition(V);
    if (f > 0.13 && f < 0.32) prach.zo({ x: V.x, y: V.y + 0.1, z: V.z, sila: 0.35, rozptyl: 0.6, kamen: true }, dt);
    if (f > 0.63 && f < 0.75) { b.lyz.getWorldPosition(V); prach.zo({ x: V.x, y: V.y - 0.9, z: V.z, sila: this.kamen ? 0.9 : 0.7, rozptyl: 0.55, kamen: true }, dt); }
    V.x -= gx; return f;
  }
}

/** jazda sklápača po priamke (aj cúvanie), vráti rýchlosť */
function jazda(a: Sklapac, os: "x" | "z", smer: number, kde: number) { const d = (kde - a.position[os]) * smer; if (Math.abs(d) < 3) a.chod(d); a.position[os] = kde; return Math.abs(d); }

const bezna: Povrch = (x, z, y, s) => { const v = 0.94 + hrbole(x * 1.7 + 9, z * 1.7) * 0.45, m = 1 - clamp(s * 1.6, 0, 0.35), tr = krok(-17, -34, z + hrbole(x * 0.7, z * 0.7) * 26) * krok(0.25, 0.08, s) * krok(-1.2, -0.3, y); // vzadu tráva
  return { farba: [v * m * mix(1, 0.5, tr), v * m * mix(0.98, 0.86, tr), v * m * mix(0.95, 0.4, tr)] }; };

/** kde v bežnom teréne rastie tráva (rovnaký vzorec ako farba povrchu) */
const travnik = (x: number, z: number) => krok(-17, -34, z + hrbole(x * 0.7, z * 0.7) * 26) > 0.45;
const vzdy: Miesto = () => true;

// =============== 1. jazda dvoch bagrov ===============
function jazdaBagrov(m: Materialy): Scena {
  const g = new THREE.Group(), KO = 40, drahy = [-1.125, 1.125].map((d) => -2.6 + d).concat([-1.13, 1.13].map((d) => 2.7 + d));
  const kopy = (x: number, z: number) => { const a = (x / KO) * Math.PI * 2; return z > -13 ? 0 : krok(-13, -22, z) * (1.5 + 1.5 * Math.sin(a + z * 0.05) + 0.9 * Math.sin(a * 3 + 1.3)) * (0.6 + 0.4 * Math.cos(z * 0.13)); };
  const h: Vyska = (x, z) => { let y = hrbole(x, z) * mix(1.05, 0.5, krok(7, 4, Math.abs(z))) + kopy(x, z); for (const d of drahy) { const k = Math.abs(z - d); if (k < 0.7) y -= 0.11 * krok(0.7, 0.4, k); else if (k < 1.1) y += 0.05 * Math.sin(((k - 0.7) / 0.4) * Math.PI); } return y; };
  g.add(teren({ x0: -170, x1: 46, jadro: [-48, 22, -8, 14], h, povrch: (x, z, y, s) => { const o = bezna(x, z, y, s), k = drahy.some((d) => Math.abs(z - d) < 0.5) ? 0.66 : 1; return { farba: o.farba!.map((q) => q * k) as B3 }; }, jemne: 0.4 }, m.teren));
  const a = new Bager(m), b = new Bager(m, { kolesovy: true }); a.position.z = -2.6; b.position.z = 2.7; g.add(a, b);
  const v = 2.1; let minule = 0;
  const postav = (q: Bager, x: number, t: number, i: number) => {
    const p = h(x + 2, q.position.z + 1.3), z = h(x - 2, q.position.z - 1.3), l = h(x, q.position.z - 1.5), r = h(x, q.position.z + 1.5);
    q.position.x = x; q.position.y = (p + z) / 2 + 0.02 + Math.sin(t * 13 + i) * 0.008; q.rotation.set(0, Math.PI / 2, 0); q.rotateX(-Math.atan2(p - z, 4) * 0.8); q.rotateZ(Math.atan2(l - r, 3) * 0.5);
    q.nastav({ uhol: Math.sin(t * 0.23 + i * 2) * 0.07, r: 6.3 - i * 0.5 + Math.sin(t * 0.9 + i) * 0.05, y: 2.3 + Math.sin(t * 1.7 + i) * 0.05 + i * 0.25, n: 0.5, rot: Math.sin(t * 0.3 + i) * 0.12 }); q.napln(0); q.blikaj(t + i);
  };
  return { g, x: 0, cyklus: 1e9, t0: 0, hustota: 5, zem: h, posun: (t) => ((t * v) % KO) - KO,
    priroda: { stromy: (a, z) => z < -34, trava: travnik, kamene: (a, z) => drahy.every((d) => Math.abs(z - d) > 0.45), x: [-110, 40], kx: [-48, 24], kz: [-12, 14] },
    kam: { poz: [16.5, 2.2, 9.6], ciel: [0.4, 2.0, -0.4] }, mobil: { poz: [23, 3, 10], ciel: [0.9, 2.7, -0.6] },
    krok(t, dt, prach) {
      const x = ((t * v) % KO) - KO, d = clamp(t - minule, 0, 0.1) * v; minule = t; postav(a, x - 1.2, t, 0); postav(b, x + 1, t, 1); a.chod(d); b.chod(d);
      for (const [q, zz] of [[a, 1.5], [b, 1]] as const) for (const s of [-1, 1]) prach.zo({ x: q.position.x - 2.6, y: q.position.y + 0.15, z: q.position.z + s * zz, sila: 0.42, rozptyl: 0.5 }, dt);
    } };
}

// =============== stavba oporného múru (zábery 2 a 5) ===============
const HORE = BLOK.v * 8;
/** profil terénu za múrom: dno, svah, horná plošina */
const zaMurom = (x: number, z: number) => (z < -5.6 ? HORE : z < -2.4 ? HORE * krok(-2.4, -5.6, z) * 0.35 + HORE * 0.65 * clamp((z + 2.4) / -3.2) : -0.05) * krok(44, 27, Math.abs(x + 1));
function stavbaMuru(m: Materialy, g: THREE.Group, z0: number) {
  const w = new THREE.Group(); w.position.z = z0; g.add(w); const r = nahoda(4), { d, v, h } = BLOK;
  const poc: { p: B3; i: number }[] = [], koniec = [25, 21, 14, 9, 5.2, -3.4, -5.6, -9];
  const miesto = (rad: number, i: number): B3 => [-30 + i * d + (rad % 2) * (d / 2), (rad + 0.5) * v, -rad * 0.045];
  for (let k = 0; k < 8; k++) for (let i = 0; i < 60; i++) { const p = miesto(k, i); if (p[0] < koniec[k]) poc.push({ p, i: Math.floor(r() * 4) }); }
  const geo = [1, 2, 3, 4].map(blokGeometria), M = new THREE.Matrix4();
  geo.forEach((q, k) => { const l = poc.filter((o) => o.i === k), n = new THREE.InstancedMesh(q, m.blok, l.length); l.forEach((o, i) => n.setMatrixAt(i, M.makeTranslation(...o.p))); n.castShadow = n.receiveShadow = true; n.frustumCulled = false; w.add(n); });
  // päť blokov, ktoré bager práve ukladá do šiestej rady
  const prvy = Math.ceil((koniec[5] + 30 - d / 2) / d), ciele = [0, 1, 2, 3, 4].map((i) => miesto(5, prvy + i));
  const sklad: B3[] = [0, 1, 2, 3, 4].map((i) => [i < 3 ? 1.6 + i * 1.32 : 2.3 + (i - 3) * 1.32, v * (i < 3 ? 0.5 : 1.5), 8.7]).reverse() as B3[];
  const bloky = ciele.map((_, i) => { const q = new THREE.Mesh(geo[(i * 3 + 1) % 4], m.blok); q.castShadow = q.receiveShadow = true; w.add(q); return q; });
  // zásyp kameňom
  const uroven = (x: number) => mix(2.62, 1.45, krok(-7, 3, x)) - 0.5 * krok(6, 12, x) - 0.45 * krok(12, 16, x);
  const zasyp = new Zaplata(rad(-26, 24, 0.42), rad(-5.4, -0.42, 0.33), (x, z) => uroven(x) + hrbole(x * 3, z * 3) * 0.3 + (z + 3) * -0.05, () => ({ strk: 1 }), m.teren); w.add(zasyp.m);
  const kopa = new THREE.Mesh(hrudka(2.7, 1.75, 2.5, 21, 34), m.strk); kopa.position.set(8.6, HORE - 0.1, -11.6); kopa.castShadow = kopa.receiveShadow = true; w.add(kopa);
  const nova = new THREE.Mesh(hrudka(2.2, 1.6, 2, 33, 34), m.strk); nova.position.set(8.4, HORE - 0.08, -13.4); nova.castShadow = nova.receiveShadow = true; w.add(nova);
  // stroje
  const b1 = new Bager(m, { kolesovy: true, hak: true }); b1.position.set(-1.7, 0, 5.9); b1.rotation.y = 2.3; w.add(b1);
  const DZ = 1.15, za = zaves(DZ); w.add(za);
  const b2 = new Bager(m, { kolesovy: true }); b2.position.set(2.6, HORE, -9.2); b2.rotation.y = 0.35; w.add(b2);
  const kop = new Kopanie(b2, (i) => ({ kde: [7.6 + (i % 2) * 0.5, HORE + 0.45, -11.3], kam: [0.6 + ((i * 1.7) % 4), HORE + 2.6, -2.1], tah: 1.5 }), 12, true);
  const t2 = new Sklapac(m, m.strk); t2.position.set(8.4, HORE, -40); t2.rotation.y = Math.PI; w.add(t2);
  const T = 12, hv = (y: number) => y + v / 2 + DZ + 0.55 * 1.15, H = new THREE.Vector3();
  const kluc = ciele.map((c, i) => {
    const p = (q: B3, dy: number) => { const o = b1.zBodu(q[0], hv(q[1]) + dy, q[2], 0); return o; }, s = sklad[i], n = sklad[(i + 1) % 5];
    return [{ t: 0, poza: p(s, 1) }, { t: 0.08, poza: p(s, -0.04) }, { t: 0.15, poza: p(s, -0.04) }, { t: 0.28, poza: p(s, 2.9) }, { t: 0.5, poza: p([c[0] + 0.1, c[1], c[2] + 0.35], 0.95) }, { t: 0.63, poza: p(c, 0.02) }, { t: 0.7, poza: p(c, -0.05) }, { t: 0.78, poza: p(c, 1) }, { t: 1, poza: p(n, 1) }] as Kluc[];
  });
  return {
    cyklus: 60, reset: () => zasyp.reset(),
    krok(t: number, dt: number, prach: Prach, gx: number) {
      const i = Math.min(4, Math.floor(t / T)), f = (t / T) % 1; b1.nastav(vzorka(kluc[i], f)); b1.blikaj(t); b1.updateMatrixWorld(true);
      b1.hak.getWorldPosition(H); w.worldToLocal(H); const drzi = f > 0.13 && f < 0.665, kyv = drzi ? Math.sin(t * 2.1) * 0.035 * krok(0.18, 0.3, f) * (1 - krok(0.5, 0.62, f)) : 0;
      za.position.copy(H); za.rotation.set(kyv, 0, kyv * 0.7);
      const oto = krok(0.2, 0.35, f) * (1 - krok(0.4, 0.58, f)) * 0.5; za.rotation.y = oto;
      bloky.forEach((q, k) => { q.rotation.set(0, 0, 0); if (k < i || (k === i && f >= 0.665)) q.position.set(...ciele[k]); else if (k === i && drzi) { q.position.set(H.x + Math.sin(kyv * 0.7) * 1.3, H.y - DZ - v / 2, H.z - Math.sin(kyv) * 1.3); q.rotation.set(kyv, oto, kyv * 0.7); } else q.position.set(...sklad[k]); });
      if (f > 0.62 && f < 0.665) prach.zo({ x: gx + ciele[i][0], y: ciele[i][1] - 0.2, z: z0 + 0.3, sila: 0.4, rozptyl: 0.5 }, dt);
      const s = kop.krok(t, dt, prach, gx); if (s > 0.64 && s < 0.76) { b2.lyz.getWorldPosition(V); w.worldToLocal(V); zasyp.prisyp(V.x, V.z - 0.3, 1.7, dt * 0.55, 2.7); } zasyp.krok();
      // Tatra prídu, vysype kameň a odíde
      const zz = t < 11 ? mix(-52, -18.6, hladko(t / 11)) : t < 29 ? -18.6 - krok(19, 28, t) * 1.6 : mix(-20.2, -70, clamp((t - 29) / 16) ** 1.8), jd = jazda(t2, "z", -1, zz);
      const vy = krok(13, 21, t) * (1 - krok(29, 35, t)), sy = krok(15.5, 24, t); t2.vyklop(vy); t2.naplnene(1 - sy); nova.scale.setScalar(Math.max(0.01, sy)); nova.visible = sy > 0.01;
      if (jd > 0.005) prach.zo({ x: gx + 8.4, y: HORE + 0.2, z: z0 + zz + 3, sila: 0.7, rozptyl: 1.3 }, dt);
      if (t > 15.5 && t < 24) prach.zo({ x: gx + 8.4, y: HORE + 1.3, z: z0 - 14.6, sila: 1.3, rozptyl: 0.8, kamen: true }, dt);
    },
  };
}

// =============== 2. oporný múr ===============
function murik(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), s = stavbaMuru(m, g, 0);
  const h: Vyska = (a, z) => zaMurom(a, z) + hrbole(a + x, z) * mix(1, 0.3, krok(26, 12, Math.hypot(a, z + 3))) * (z < 0.6 && z > -2.5 ? 0 : 1);
  g.add(teren({ x0: -51, x1: 46, jadro: [-15, 15, -20, 15], h, povrch: (a, z, y, q) => (z > -2.6 && z < 1.4 ? { strk: 0.85 } : bezna(a + x, z, y, q)), hranyZ: [-2.4, -5.6] }, m.teren));
  return { g, x, cyklus: s.cyklus, t0: 13, hustota: 4, zem: (a, z) => (z < 0.4 && z > -5 ? 2.2 : h(a, z)), reset: s.reset, krok: (t, dt, p) => s.krok(t, dt, p, x),
    priroda: { stromy: (a, z) => z < -32 && Math.abs(a - 8.4) > 7, trava: (a, z) => travnik(a + x, z) && Math.abs(a - 8.4) > 2.5, kamene: (a, z) => z > 1 || z < -5.8 },
    kam: { poz: [10.2, 5.4, 16.4], ciel: [0.6, 1.9, -1.5] }, mobil: { poz: [9, 7, 24.5], ciel: [0.1, 2.3, -2] } };
}

// =============== 3. zrovnávanie rotátorom ===============
function zrovnavanie(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), R = [-8, 8, -7, 9], hr = (a: number, z: number) => 0.24 + hrbole(a * 2.3, z * 2.3) * 0.8 + Math.max(0, Math.sin(a * 1.9 + z * 0.7) * Math.sin(z * 1.6 - a * 0.4)) * 0.2;
  const okraj = (a: number, z: number) => krok(0, 1.4, Math.min(a - R[0], R[1] - a, z - R[2], R[3] - z));
  const rovne = (a: number) => krok(-3.4, -4.4, a); // vľavo už je zrovnané
  const base: Vyska = (a, z) => hrbole(a + x, z) * mix(1, 0.12, krok(24, 11, Math.hypot(a, z)));
  const h: Vyska = (a, z) => (vBoxe(a, z, R, 0.08) ? -3 : base(a, z)) + 3.2 * krok(-13, -20, z) * krok(24, 12, Math.abs(a + 6 + z * 0.3)) * (0.85 + hrbole(a * 2, z * 2) * 0.4);
  g.add(teren({ x0: -46, x1: 46, jadro: [-12, 12, -12, 13], h, povrch: (a, z, y, q) => bezna(a + x, z, y, q), hranyX: [R[0], R[1]], hranyZ: [R[2], R[3]] }, m.teren));
  const p = new Zaplata(rad(R[0], R[1], 0.17), rad(R[2], R[3], 0.17), (a, z) => { const o = okraj(a, z); return base(a, z) + o * hr(a, z) * (1 - rovne(a)); }, (a, z, y) => { const f = mix(1, 0.86, rovne(a) * okraj(a, z)) * (0.92 + hrbole(a * 3, z * 3) * 0.5); return { farba: [f, f, f] }; }, m.teren); g.add(p.m);
  const b = new Bager(m, { rotator: true }); b.position.set(0, 0.02, -5.6); g.add(b);
  const T = 9; let minZ = 0;
  // ťahy vedľa seba; lyžica sa pri tom krúti v rotátore, aby bola stále rovnobežne s povrchom
  const drahy = [-2.7, -1.2, 0.3, 1.8, 3.2], kl = drahy.map((a, i) => { const n = drahy[(i + 1) % 5], q = (ax: number, y: number, z: number, nn: number) => { const o = b.zoSpicky(ax, y, z, nn); o.rot = o.uhol + (z > 1 ? 0.3 : -0.12); return o; };
    return [{ t: 0, poza: q(a, 0.9, 3.6, -0.9) }, { t: 0.1, poza: q(a, 0.06, 3.4, -0.85) }, { t: 0.34, poza: q(a, 0.05, 1.3, -0.65), plna: 0.35 }, { t: 0.56, poza: q(a, 0.06, -0.7, -0.42), plna: 0.6 }, { t: 0.66, poza: { ...q(a, 1.2, -0.4, 0.3), rot: 0.9 }, plna: 0.6 }, { t: 0.8, poza: { ...q((a + n) / 2, 1.5, 2.4, -0.5), rot: 1.7 }, plna: 0.1 }, { t: 1, poza: q(n, 0.9, 3.6, -0.9) }] as Kluc[]; });
  return { g, x, cyklus: 45, t0: 1.2, hustota: 5, zem: (a, z) => base(a, z), reset: () => p.reset(),
    priroda: { stromy: (a, z) => z < -30, trava: (a, z) => travnik(a + x, z), kamene: (a, z) => !vBoxe(a, z, R, -0.2), kz: [-13, 15] },
    kam: { poz: [8.6, 2.7, 9.6], ciel: [0.3, 1.9, -1.5] }, mobil: { poz: [5.4, 4.2, 17.5], ciel: [0, 2.1, -1.5] },
    krok(t, dt, prach) {
      const i = Math.min(4, Math.floor(t / T)), f = (t / T) % 1, s = vzorka(kl[i], f); b.nastav(s); b.napln(s.plna); b.blikaj(t); b.updateMatrixWorld(true); b.spicka.getWorldPosition(V); V.x -= x;
      if (f > 0.07 && f < 0.58) { const k = Math.max(1, Math.ceil(Math.abs(V.z - minZ) / 0.3)), z0 = V.z; for (let j = 0; j < k && k < 8; j++) p.odrez(V.x, 0.05, mix(z0, minZ, j / k), b.poza.uhol - b.poza.rot, 1.15, 0.4, 0.84); prach.zo({ x: V.x + x, y: 0.15, z: V.z, sila: 0.55, rozptyl: 0.9, kamen: f > 0.15 }, dt); }
      minZ = V.z; p.krok();
    } };
}

// =============== 4. nakladanie z etáže ===============
function etaz(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), E = 2.7;
  const h: Vyska = (a, z) => {
    const n = hrbole(a + x, z), okr = 1.1 * Math.sin(a * 0.45) + n * 1.5, tvar = krok(17, 9, Math.abs(a + 1.5) + n * 3);
    const e = clamp((z - (-2.9 + okr * 0.25)) / -1.5) * E, hor = krok(-9.2 + okr * 0.5, -13.5 + okr * 0.5, z) * 3.6 + krok(-4.2, -8.4, a - okr * 0.5) * krok(-4.2, -6.5, z) * 2.6;
    const zad = 1 - krok(-20, -31, z); return Math.max(0, (e + Math.min(3.9, hor)) * tvar * zad) + n * mix(1, 0.35, krok(20, 10, Math.hypot(a, z))) * (z > -3 && z < 3 ? 0.4 : 1);
  };
  g.add(teren({ x0: -46, x1: 46, jadro: [-14, 13, -18, 8], h, povrch: (a, z, y, s) => { const o = bezna(a + x, z, y, s).farba!, k = y > 0.6 ? 0.86 : 1; return { farba: [o[0] * k, o[1] * k * 0.96, o[2] * k * 0.92] }; }, jemne: 0.36 }, m.teren));
  const b = new Bager(m); b.position.set(0.6, h(0.6, -6.6) + 0.05, -6.6); b.rotation.y = 0.35; g.add(b);
  const t = new Sklapac(m, m.zemina); t.position.set(1.2, 0, 0.2); t.rotation.y = Math.PI / 2; g.add(t);
  const kop = new Kopanie(b, (i) => ({ kde: [-5.4 - (i % 2) * 0.5, E + 0.75, -7.6 + (i % 3) * 0.7], kam: [-0.7 + ((i * 1.3) % 2.2), E + 2.35, 0.1] }), 11);
  return { g, x, cyklus: 55, t0: 3.2, hustota: 4, zem: h,
    priroda: { stromy: (a, z) => z < -34, trava: (a, z) => travnik(a + x, z), kamene: vzdy, kz: [-16, 14] },
    kam: { poz: [11.5, 3.2, 13.5], ciel: [0, 2.5, -4] }, mobil: { poz: [12.2, 4.6, 19], ciel: [0.2, 4, -4] },
    krok(c, dt, prach) { const f = kop.krok(c, dt, prach, x); const n = clamp((kop.i + krok(0.64, 0.75, f)) / 5); t.naplnene(0.12 + n * 0.88); const kyv = f > 0.66 && f < 0.95 ? Math.sin((f - 0.66) * 60) * Math.exp(-(f - 0.66) * 14) * 0.03 : 0; t.position.y = kyv; t.rotation.z = kyv * 0.3; } };
}

// =============== 5. jazero a svah z blokov ===============
function jazero(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), Z0 = -14, s = stavbaMuru(m, g, Z0), hlad = -0.75;
  const br = (a: number, z: number) => Math.hypot((a - 3) / 13, (z - 5.5) / 7.2) + hrbole(a * 0.8 + 50, z * 0.8) * 0.16;
  const h: Vyska = (a, z) => { const n = hrbole(a + x, z), b = br(a, z), zz = z - Z0; return zaMurom(a, zz) + n * mix(1, 0.3, krok(32, 20, Math.hypot(a, z))) * (zz < 0.6 && zz > -2.5 ? 0 : 1) - 3 * krok(1, 0.55, b) + 0.22 * krok(1.25, 1.08, b) * krok(0.98, 1.08, b); };
  g.add(teren({ x0: -46, x1: 46, jadro: [-15, 18, -34, 15], h, povrch: (a, z, y, q) => { const zz = z - Z0; if (zz > -2.6 && zz < 1.4) return { strk: 0.85 }; const o = bezna(a + x, z, y, q).farba!, mok = krok(0.05, -0.75, y); return { farba: o.map((c) => c * mix(1, 0.42, mok)) as B3 }; }, hranyZ: [Z0 - 2.4, Z0 - 5.6] }, m.teren));
  const v = new THREE.Mesh(new THREE.PlaneGeometry(34, 22).rotateX(-Math.PI / 2), m.voda); v.position.set(3, hlad, 5.5); v.receiveShadow = true; g.add(v);
  const b = new Bager(m); b.position.set(-6.6, h(-7.6, 9) + 0.02, 9.2); b.rotation.y = 1.75; g.add(b);
  const kopa = new THREE.Mesh(hrudka(3.2, 1.9, 2.6, 8, 34), m.zemina); kopa.position.set(-11.6, -0.05, 4.2); kopa.castShadow = kopa.receiveShadow = true; g.add(kopa);
  const kop = new Kopanie(b, (i) => ({ kde: [1 + (i % 2) * 0.4, -1.75, 7 + (i % 3) * 0.9], kam: [-10.6, 4.1, 4.6], tah: 2.2 }), 12);
  return { g, x, cyklus: s.cyklus, t0: 14, hustota: 4, zem: (a, z) => (z - Z0 < 0.4 && z - Z0 > -5 ? 2.2 : Math.max(hlad, h(a, z))), reset: s.reset,
    priroda: { stromy: (a, z) => z < -42 && Math.abs(a - 8.4) > 7, trava: (a, z) => travnik(a + x, z + 12) && z < -28 && Math.abs(a - 8.4) > 2.5, kamene: (a, z, y) => (z > Z0 + 1 || z < Z0 - 5.8) && y > -0.5, kx: [-18, 18], kz: [-26, 18] },
    kam: { poz: [10.5, 5.4, 21], ciel: [-0.6, 1.7, -3] }, mobil: { poz: [7.5, 8.2, 30], ciel: [-1.6, 1.8, -2] },
    krok(t, dt, prach) { s.krok(t, dt, prach, x); kop.krok(t, dt, prach, x); } };
}

// =============== 6. ryha pre kanalizáciu ===============
function ryha(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), S = 0.72, HL = -2.5, Zc = -5.4, box = [-1.6, 1.6, -3.2, 26];
  const base: Vyska = (a, z) => hrbole(a + x, z) * mix(1, 0.22, krok(26, 12, Math.hypot(a, z - 4)));
  const kopa = (a: number, z: number) => { const d = Math.abs(a + 4.1 + hrbole(3, z) * 1.6), k = krok(-1.6, 1, z) * krok(27, 21, z); return Math.max(0, 1 - d / 2.1) * 1.75 * k * (0.9 + hrbole(a * 3, z * 2) * 0.7); };
  const h: Vyska = (a, z) => (vBoxe(a, z, box, 0.06) ? -5 : base(a, z) + kopa(a, z));
  g.add(teren({ x0: -46, x1: 46, jadro: [-9, 9, -9, 20], h, povrch: (a, z, y, q) => { const o = bezna(a + x, z, y, q).farba!, k = kopa(a, z) > 0.1 ? 0.82 : 1; return { farba: o.map((c) => c * k) as B3 }; }, hranyX: [box[0], box[1]], hranyZ: [box[2], box[3]], jemne: 0.38 }, m.teren));
  const cel = (z: number) => HL * krok(-1.3, 0.9, z), X = [-1.6, -1.35, -1.1, -0.9, -S - 0.05, -S + 0.03, -0.45, -0.2, 0, 0.2, 0.45, S - 0.03, S + 0.05, 0.9, 1.1, 1.35, 1.6];
  const p = new Zaplata(X, rad(box[2], box[3], 0.24), (a, z) => { const v = Math.abs(a) < S; return v ? cel(z) + hrbole(a * 4, z * 4) * 0.18 * krok(-1.3, 0, z) + (z > 4.2 ? 0.12 : 0) : base(a, z) + (Math.abs(a) < 1.55 ? hrbole(a * 5, z * 5) * 0.12 : 0); }, (a, z) => ({ farba: Math.abs(a) < S && z > -1 ? [0.72, 0.66, 0.6] : [0.96, 0.95, 0.93], strk: Math.abs(a) < S && z > 4.2 ? 0.9 : 0 }), m.teren); g.add(p.m);
  // položené potrubie a šachta
  const rur = new THREE.MeshStandardMaterial({ color: "#c4511c", roughness: 0.42 }), bet = new THREE.MeshStandardMaterial({ color: "#a39c92", roughness: 0.9 });
  for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.96, 24, 1, true).rotateX(Math.PI / 2), rur); q.position.set(0, HL + 0.36, 5.9 + i * 3); (q.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; const k = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.2, 24, 1, true).rotateX(Math.PI / 2), rur); k.position.z = -1.42; q.add(k); q.castShadow = q.receiveShadow = k.castShadow = true; g.add(q); }
  for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 26), rur); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3, 24, 1, true).rotateZ(Math.PI / 2), rur); k.position.set(4.4, 0.24 + (i === 2 ? 0.36 : 0), 6 + (i === 2 ? 0.22 : i * 0.44)); q.rotation.y = Math.PI / 2; q.position.x = 1.45; k.add(q); k.castShadow = k.receiveShadow = true; g.add(k); }
  const sk = new THREE.Mesh(new THREE.LatheGeometry([[0.5, 0], [0.62, 0], [0.62, 0.9], [0.5, 0.9], [0.5, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 32), bet); sk.position.set(4.3, 0.03, 2.4); sk.castShadow = sk.receiveShadow = true; g.add(sk);
  const b = new Bager(m); b.position.set(0, base(0, Zc) + 0.03, Zc); g.add(b);
  const kop = new Kopanie(b, (i) => ({ kde: [0.3, -1.75 - (i % 3) * 0.33, 1.5 - (i % 3) * 0.35], kam: [-4.3, 3.6, 0.2 + (i % 2) * 0.9], tah: 2.1 }), 10.5);
  return { g, x, cyklus: 52.5, t0: 1, hustota: 4, zem: (a, z) => (Math.abs(a) < S && z > 0 ? HL : base(a, z) + kopa(a, z)), reset: () => p.reset(),
    priroda: { stromy: (a, z) => z < -30, trava: (a, z) => travnik(a + x, z), kamene: (a, z) => !vBoxe(a, z, box, -0.1), kx: [-11, 11], kz: [-12, 16] },
    kam: { poz: [3.2, 5.4, 13.2], ciel: [-0.3, 0.2, -0.4] }, mobil: { poz: [2.4, 6.6, 15.6], ciel: [-0.2, 0, 0] },
    krok(t, dt, prach) { const f = kop.krok(t, dt, prach, x); if (f > 0.1 && f < 0.32) { b.spicka.getWorldPosition(V); if (V.y < 0) p.odrez(0, Math.max(HL, V.y), V.z, 0, S - 0.02, 0.35, 0.68); } p.krok(); } };
}

// =============== 7. jama pre mrakodrap 50 × 50 × 6 m ===============
function jama(m: Materialy, x: number): Scena {
  const g = new THREE.Group(), D = -6, J = [-25, 25, -43, 7];
  const base: Vyska = (a, z) => hrbole(a + x, z);
  const h: Vyska = (a, z) => {
    const n = hrbole(a * 1.3, z * 1.3), k = Math.min(a - J[0], J[1] - a, z - J[2], J[3] - z) + n * 0.25;
    let y = mix(base(a, z) * 0.6, D + n * 0.35, clamp(k / 0.95));
    if (k > 0.3) { const l = Math.min(-a - 3.5 + n * 1.8, -z - 15 + n * 1.5 + Math.sin(a * 0.5) * 0.6); y = Math.max(y, D + 3.1 * clamp(l / 0.9) + n * 0.3); if (a > 19.2) y = Math.max(y, mix(0, D, clamp((z + 38) / 34)) * clamp((a - 19.2) / 0.5) + D * (1 - clamp((a - 19.2) / 0.5))); }
    if (k < -2.5 && k > -9 && z < J[2]) y += 2 * Math.sin(((k + 2.5) / -6.5) * Math.PI) * (0.7 + n); return y;
  };
  g.add(teren({ x0: -56, x1: 190, jadro: [-27, 27, -45, 9], h, povrch: (a, z, y, s) => { const o = bezna(a + x, z, y, s).farba!, vr = y < -0.4 ? 0.8 + 0.12 * Math.sin(y * 4.2 + hrbole(a, z) * 3) : 1; return { farba: [o[0] * vr, o[1] * vr * 0.97, o[2] * vr * 0.93] }; }, hranyX: [-24.5, 24.5], hranyZ: [-42.5, 6.5], jemne: 0.5 }, m.teren));
  // výstuž a debnenie základovej dosky vzadu
  const zel = new THREE.MeshStandardMaterial({ color: "#7a4a30", metalness: 0.5, roughness: 0.6 }), pru: THREE.Matrix4[] = [], M = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) pru.push(M.clone().makeScale(13, 0.035, 0.035).setPosition(10, D + 0.5, -38 + i * 0.5)); for (let i = 0; i < 26; i++) pru.push(M.clone().makeScale(0.035, 0.035, 12.6).setPosition(3.6 + i * 0.5, D + 0.54, -31.7));
  const st = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), zel, pru.length); pru.forEach((q, i) => st.setMatrixAt(i, q)); st.castShadow = true; g.add(st);
  const dos = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 13.6), new THREE.MeshStandardMaterial({ color: "#8f8a83", roughness: 0.95 })); dos.position.set(10, D + 0.2, -31.7); dos.receiveShadow = true; g.add(dos);
  const b = new Bager(m); b.position.set(0.8, D + 0.05, -13.2); b.rotation.y = -1.9; g.add(b);
  const t = new Sklapac(m, m.zemina); t.position.set(5.6, D, -8.2); t.rotation.y = 0.75; g.add(t);
  const kop = new Kopanie(b, (i) => ({ kde: [-5.4 - (i % 2) * 0.4, D + 1, -16.8 - (i % 3) * 0.6], kam: [4.7 + ((i % 3) - 1) * 0.6, D + 4.9, -9.3 + ((i % 3) - 1) * 0.6] }), 11);
  // druhá dvojica v pozadí
  const b2 = new Bager(m); b2.position.set(-9, D + 3.15, -27); b2.rotation.y = 2; g.add(b2);
  const kop2 = new Kopanie(b2, (i) => ({ kde: [-15, D + 3, -29 + (i % 2)], kam: [-4.4, D + 5.6, -22.5] }), 12.5);
  return { g, x, cyklus: 55, t0: 3, hustota: 6, zem: h,
    priroda: { stromy: (a, z) => z < -56, trava: (a, z) => z < -54 || (z > J[3] + 1.5 && hrbole(a * 0.6, z * 0.6) > 0.02), kamene: vzdy, x: [-55, 80], kx: [-26, 26], kz: [-44, 12] },
    kam: { poz: [15, 3.4, 8], ciel: [0, -5, -13] }, mobil: { poz: [14, 5.6, 14.5], ciel: [1.3, -3.8, -12.5] },
    krok(c, dt, prach) { const f = kop.krok(c, dt, prach, x); kop2.krok(c + 4, dt, prach, x); t.naplnene(0.12 + 0.88 * clamp((kop.i + krok(0.64, 0.75, f)) / 5)); } };
}

export const STREDY = [0, 96, 188, 280, 372, 464, 566];
export const vyrobSceny = (m: Materialy): (() => Scena)[] => [() => jazdaBagrov(m), () => murik(m, STREDY[1]), () => zrovnavanie(m, STREDY[2]), () => etaz(m, STREDY[3]), () => jazero(m, STREDY[4]), () => ryha(m, STREDY[5]), () => jama(m, STREDY[6])];
