import * as THREE from "three";
import { clamp, hladko, mix, nahoda } from "./stroje";

/** smer k slnku – nízko nad obzorom */
export const SLNKO = new THREE.Vector3(-0.52, 0.235, -0.82).normalize();
export const HMLA = new THREE.Color("#a0694a");

// ---------- obloha ----------
export function obloha() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { s: { value: SLNKO }, t: { value: 0 } },
    vertexShader: `varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 v; uniform vec3 s; uniform float t;
      float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,r=0.; for(int i=0;i<5;i++){ r+=a*n(p); p=p*2.03+17.1; a*=.5; } return r; }
      void main(){ vec3 d=normalize(v); float y=max(d.y,0.), c=max(dot(d,s),0.);
        vec3 obzor=mix(vec3(.40,.17,.13),vec3(1.0,.34,.075),pow(c,2.)), stred=mix(vec3(.15,.10,.17),vec3(.46,.15,.09),pow(c,2.5)), vrch=vec3(.02,.035,.085);
        vec3 f=mix(obzor,stred,smoothstep(0.,.26,y)); f=mix(f,vrch,smoothstep(.12,.62,y));
        vec2 q=d.xz/(y+.16); float o=fbm(q*vec2(.55,1.5)+vec2(t*.004,0.)); float o2=fbm(q*vec2(1.6,3.8)+9.); float m=smoothstep(.40,.66,o*.72+o2*.33)*smoothstep(.02,.16,y)*(1.-smoothstep(.55,1.,y)*.6);
        vec3 mrak=mix(vec3(.13,.075,.11),vec3(1.5,.40,.10),pow(c,2.2)*.8+.10+.25*(o2-.4)); f=mix(f,mrak,m*.8);
        f+=vec3(1.,.52,.20)*(pow(c,14.)*.30+pow(c,90.)*.75+pow(c,700.)*3.); f+=vec3(22.,13.,5.)*smoothstep(.99965,.99988,dot(d,s));
        if(d.y<0.) f=mix(f,vec3(.20,.125,.085),smoothstep(0.,-.12,d.y));
        gl_FragColor=vec4(f,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10;
  return o;
}

/** kopce, stromy, žeriavy a domy v opare na obzore – idú s kamerou */
export function obzor() {
  const g = new THREE.Group(), r = nahoda(3);
  const pas = (R: number, vys: number, farba: string, zub: number, seed: number) => {
    const n = 420, p: number[] = [], ix: number[] = [], q = nahoda(seed), f = Array.from({ length: 7 }, (_, k) => [Math.round(2 + k * 3 + q() * 4), q() * 6.28, 1 / (k + 1.5)]);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2; let y = 0.55; f.forEach(([w, c, s]) => (y += Math.sin(a * w + c) * s * 0.32));
      const h = Math.max(0.1, y) * vys + (zub ? Math.abs(Math.sin(i * 2.1 + Math.sin(i * 0.7) * 3)) * zub * (0.5 + q()) : 0);
      p.push(Math.sin(a) * R, -30, Math.cos(a) * R, Math.sin(a) * R, h, Math.cos(a) * R);
      if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix);
    const m = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: farba, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; return m;
  };
  g.add(pas(900, 62, "#8d5a49", 0, 5), pas(640, 34, "#5f4534", 2.2, 8), pas(420, 9, "#363323", 4, 12));
  // vežové žeriavy
  const mat = new THREE.MeshBasicMaterial({ color: "#3d2620", fog: false });
  const tyc = (a: number[], b: number[], h: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.BoxGeometry(h, A.distanceTo(B), h), mat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; };
  for (const [a, R, s, o] of [[2.55, 330, 1, 0.5], [3.35, 360, 1.15, 2.4], [4.25, 380, 0.95, 1.2], [1.95, 350, 0.9, 0.2]]) {
    const z = new THREE.Group(), v = 62;
    for (const x of [-1.1, 1.1]) z.add(tyc([x, 0, 0], [x, v + 7, 0], 0.55));
    for (let i = 0; i < 16; i++) z.add(tyc([i % 2 ? -1.1 : 1.1, i * 4, 0], [i % 2 ? 1.1 : -1.1, i * 4 + 4, 0], 0.3));
    z.add(tyc([-15, v, 0], [46, v, 0], 0.9), tyc([0, v + 7, 0], [30, v + 0.6, 0], 0.25), tyc([0, v + 7, 0], [-13, v + 0.6, 0], 0.25), tyc([-14, v - 3, 0], [-10, v - 3, 0], 4), tyc([26, v, 0], [26, v - 22, 0], 0.2));
    z.position.set(Math.sin(a) * R, -4, Math.cos(a) * R); z.rotation.y = o; z.scale.setScalar(s); g.add(z);
  }
  // obrysy budov
  for (let i = 0; i < 0; i++) { const a = r() * 6.28, R = 400 + r() * 20, h = 8 + r() * 14, m = new THREE.Mesh(new THREE.BoxGeometry(12 + r() * 22, h, 8), mat); m.position.set(Math.sin(a) * R, h / 2 - 2, Math.cos(a) * R); m.lookAt(0, h / 2, 0); g.add(m); }
  return g;
}

// ---------- materiály ----------
/** Textúra nanášaná z troch strán podľa svetovej polohy (funguje aj na zvislých stenách) + nerovnosti. aStrk: 0 hlina, 1 štrk. */
export function zemny(hlina: THREE.Texture, strk: THREE.Texture, volba: { strk?: number; miestne?: boolean; svetlost?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.75 });
  const pevne = volba.strk;
  m.onBeforeCompile = (s) => {
    s.uniforms.tH = { value: hlina }; s.uniforms.tS = { value: strk };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vS; varying vec3 vF; ${pevne === undefined ? "attribute float aStrk; attribute vec3 aFarba;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n vec4 wp = modelMatrix * vec4(position,1.); vW = ${volba.miestne ? "position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))" : "wp.xyz"}; vWN = ${volba.miestne ? "normal" : "normalize(mat3(modelMatrix)*normal)"}; vS = ${pevne === undefined ? "aStrk" : pevne.toFixed(2)}; vF = ${pevne === undefined ? "aFarba" : "vec3(1.)"};`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vS; varying vec3 vF; uniform sampler2D tH; uniform sampler2D tS; float gV;
        vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t,p.zy).rgb*w.x + texture2D(t,p.xz).rgb*w.y + texture2D(t,p.xy).rgb*w.z; }`)
      .replace("#include <map_fragment>", `vec3 w3=pow(abs(vWN),vec3(4.)); w3/=(w3.x+w3.y+w3.z);
        vec3 h1=tri(tH,vW*.25,w3), h2=tri(tH,vW.zyx*.05+.3,w3); vec3 hl=h1*(.55+h2.g*1.5); vec3 st=tri(tS,vW*.5,w3);
        hl=mix(vec3(dot(hl,vec3(.4,.4,.2))),hl,.72); float hr=clamp((vS-.5)*2.4+.5+(st.g-h1.g)*.9,0.,1.); vec3 zf=mix(hl,st*.95,hr)*vF*${(volba.svetlost ?? 1).toFixed(2)}; gV=dot(zf,vec3(.33)); diffuseColor.rgb=zf;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); float bx=dFdx(gV), by=dFdy(gV); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1); float sila=.09*(1.-smoothstep(10.,60.,length(vViewPosition)));
          vec3 gr=sign(dt)*(bx*r1+by*r2); normal=normalize(abs(dt)*normal-sila*gr); }`);
  };
  m.customProgramCacheKey = () => `zem${pevne}${volba.miestne}${volba.svetlost}`;
  return m;
}

// ---------- terén ----------
/** hladký šum s periódou 40 m v osi x (kvôli nekonečnej jazde v prvom zábere) */
const MR = (() => { const r = nahoda(77); return Float32Array.from({ length: 80 * 256 }, r); })();
function sum(x: number, z: number, m: number) {
  const P = 40 * m, X = x * m, Z = z * m, i = Math.floor(X), j = Math.floor(Z), f = hladko(X - i), g = hladko(Z - j);
  const v = (a: number, b: number) => MR[((((a % P) + P) % P) % 80) + (((b % 256) + 256) % 256) * 80];
  return mix(mix(v(i, j), v(i + 1, j), f), mix(v(i, j + 1), v(i + 1, j + 1), f), g) - 0.5;
}
export const hrbole = (x: number, z: number) => sum(x, z, 0.1) * 0.55 + sum(x, z, 0.4) * 0.2 + sum(x, z, 1) * 0.09 + sum(x, z, 2) * 0.045;

export type Vyska = (x: number, z: number) => number;
export type Povrch = (x: number, z: number, y: number, strmo: number) => { strk?: number; farba?: [number, number, number] };

/** mriežka: hustá v strede záberu, riedka ďalej, s ostrými hranami na zadaných súradniciach */
function os(od: number, po: number, a: number, b: number, jemne: number, hrany: number[]) {
  const v = new Set<number>(); let x = a;
  while (x <= b) { v.add(+x.toFixed(3)); x += jemne; }
  for (let s = jemne, y = a; y > od; ) { s = Math.min(6, s * 1.18); y -= s; v.add(+Math.max(od, y).toFixed(3)); }
  for (let s = jemne, y = b; y < po; ) { s = Math.min(6, s * 1.18); y += s; v.add(+Math.min(po, y).toFixed(3)); }
  let p = [...v]; hrany.forEach((h) => { p = p.filter((q) => Math.abs(q - h) > 0.13); p.push(h - 0.05, h + 0.05); });
  return p.sort((m, n) => m - n);
}
export function teren(o: { x0: number; x1: number; jadro: [number, number, number, number]; h: Vyska; povrch: Povrch; hranyX?: number[]; hranyZ?: number[]; jemne?: number; zZad?: number }, mat: THREE.Material) {
  const X = os(o.x0, o.x1, o.jadro[0], o.jadro[1], o.jemne ?? 0.45, o.hranyX ?? []), Z = os(o.zZad ?? -190, 70, o.jadro[2], o.jadro[3], o.jemne ?? 0.45, o.hranyZ ?? []);
  const n = X.length, m = Z.length, p = new Float32Array(n * m * 3), st = new Float32Array(n * m), fa = new Float32Array(n * m * 3), ix: number[] = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) p.set([X[i], o.h(X[i], Z[j]), Z[j]], (j * n + i) * 3);
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let k = 0; k < n * m; k++) { const s = o.povrch(p[k * 3], p[k * 3 + 2], p[k * 3 + 1], 1 - N.getY(k)); st[k] = s.strk ?? 0; fa.set(s.farba ?? [1, 1, 1], k * 3); }
  g.setAttribute("aStrk", new THREE.BufferAttribute(st, 1)); g.setAttribute("aFarba", new THREE.BufferAttribute(fa, 3));
  const me = new THREE.Mesh(g, mat); me.receiveShadow = true; me.castShadow = true; return me;
}

// ---------- prach ----------
export type Zdroj = { x: number; y: number; z: number; sila: number; rozptyl?: number; kamen?: boolean };
export class Prach {
  body: THREE.Points; hrudky: THREE.InstancedMesh;
  private N: number; private poz: Float32Array; private dat: Float32Array; private v: Float32Array; private ziv: Float32Array; private i = 0; private zvysok = 0;
  private hv: Float32Array; private hz: Float32Array; private hi = 0; private hzv = 0; private m4 = new THREE.Matrix4(); private M = 260;
  constructor(dym: THREE.Texture, pocet: number) {
    this.N = pocet; this.poz = new Float32Array(pocet * 3); this.dat = new Float32Array(pocet * 3); this.v = new Float32Array(pocet * 3); this.ziv = new Float32Array(pocet * 2);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.poz, 3)); g.setAttribute("d", new THREE.BufferAttribute(this.dat, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: dym }, k: { value: 800 }, s: { value: SLNKO } },
      vertexShader: `attribute vec3 d; varying float a; varying float r; varying float c; uniform float k; uniform vec3 s; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float z=-p.z; a=d.y*smoothstep(1.5,6.,z); r=d.z; c=pow(max(dot(normalize(p.xyz),normalize((viewMatrix*vec4(s,0.)).xyz)),0.),3.); gl_PointSize=min(d.x*k/max(z,.1),900.); gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform sampler2D t; varying float a; varying float r; varying float c; void main(){ vec2 q=gl_PointCoord-.5; float x=cos(r),y=sin(r); float d=texture2D(t,vec2(q.x*x-q.y*y,q.x*y+q.y*x)*.95+.5).r; vec3 f=mix(vec3(.42,.25,.155),vec3(1.35,.60,.24),c); gl_FragColor=vec4(f,d*a); if(gl_FragColor.a<.004) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.body = new THREE.Points(g, m); this.body.frustumCulled = false; this.body.renderOrder = 5;
    this.hrudky = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: "#6b4c33", roughness: 1 }), this.M);
    this.hrudky.frustumCulled = false; this.hrudky.castShadow = true; this.hv = new Float32Array(this.M * 6); this.hz = new Float32Array(this.M * 2);
    for (let i = 0; i < this.M; i++) this.hrudky.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
  }
  private novy(x: number, y: number, z: number, vel: number, sila: number, zivot: number, vy: number) {
    const i = this.i = (this.i + 1) % this.N, R = Math.random;
    this.poz.set([x, y, z], i * 3); this.v.set([(R() - 0.35) * 0.9, vy * (0.5 + R()), (R() - 0.3) * 0.7], i * 3); this.ziv.set([0, zivot * (0.7 + R() * 0.6)], i * 2); this.dat.set([vel * (0.7 + R() * 0.6), 0, R() * 6.28], i * 3); this.sila[i] = sila;
  }
  private sila: Record<number, number> = {};
  /** oblaky pri zemi okolo stredu záberu */
  okolie(cx: number, cz: number, sirka: number, y: Vyska, dt: number, hustota: number) {
    this.zvysok += dt * hustota; while (this.zvysok > 1) { this.zvysok--; const x = cx + (Math.random() - 0.5) * sirka, z = cz + (Math.random() - 0.7) * sirka * 0.9; this.novy(x, y(x, z) + 0.4 + Math.random() * 1.4, z, 6 + Math.random() * 5, 0.17, 9, 0.12); }
  }
  zo(z: Zdroj, dt: number, dy = 0, dx = 0) {
    const r = z.rozptyl ?? 0.6, q = () => (Math.random() - 0.5) * 2 * r;
    let n = z.sila * dt * 16; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (let i = 0; i < n; i++) this.novy(z.x + dx + q(), z.y + dy + Math.random() * 0.3, z.z + q(), 1.5 + r * 1.2, 0.34, 3.8, 0.45);
    if (z.kamen) { let k = z.sila * dt * 90; k = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0); for (let i = 0; i < k; i++) { const h = this.hi = (this.hi + 1) % this.M; this.hv.set([z.x + dx + q(), z.y + dy + q() * 0.3, z.z + q(), (Math.random() - 0.5) * 0.9, -0.4, (Math.random() - 0.5) * 0.9], h * 6); this.hz.set([1.1, 0.03 + Math.random() ** 2 * 0.13], h * 2); } }
  }
  krok(dt: number, zem: Vyska) {
    for (let i = 0; i < this.N; i++) {
      if (this.ziv[i * 2 + 1] === 0) continue; const z = (this.ziv[i * 2] += dt), T = this.ziv[i * 2 + 1], f = z / T;
      if (f >= 1) { this.ziv[i * 2 + 1] = 0; this.dat[i * 3 + 1] = 0; continue; }
      for (let k = 0; k < 3; k++) this.poz[i * 3 + k] += this.v[i * 3 + k] * dt;
      this.v[i * 3 + 1] *= 1 - dt * 0.5; this.v[i * 3] += dt * 0.12; this.dat[i * 3] += dt * 0.7; this.dat[i * 3 + 1] = this.sila[i] * Math.min(1, f * 6) * (1 - f) ** 1.2; this.dat[i * 3 + 2] += dt * 0.05;
    }
    this.body.geometry.attributes.position.needsUpdate = true; this.body.geometry.attributes.d.needsUpdate = true;
    for (let i = 0; i < this.M; i++) {
      if (this.hz[i * 2] <= 0) continue; const o = i * 6, s = this.hz[i * 2 + 1]; this.hz[i * 2] -= dt; this.hv[o + 4] -= 9.8 * dt;
      for (let k = 0; k < 3; k++) this.hv[o + k] += this.hv[o + 3 + k] * dt;
      const y = zem(this.hv[o], this.hv[o + 2]); if (this.hv[o + 1] < y + s * 0.4 && this.hv[o + 4] < 0) { this.hv[o + 1] = y + s * 0.4; this.hv[o + 3] = this.hv[o + 4] = this.hv[o + 5] = 0; }
      const kon = this.hz[i * 2] <= 0 ? 0 : s * clamp(this.hz[i * 2] * 5); this.hrudky.setMatrixAt(i, this.m4.makeRotationY(i).scale(new THREE.Vector3(kon, kon * 0.8, kon)).setPosition(this.hv[o], this.hv[o + 1], this.hv[o + 2]));
    }
    this.hrudky.instanceMatrix.needsUpdate = true;
  }
}
