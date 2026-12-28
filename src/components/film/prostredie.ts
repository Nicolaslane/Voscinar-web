import * as THREE from "three";
import { clamp, hladko, mix, nahoda } from "./stroje";

/** smer k slnku – nízko nad obzorom */
export const SLNKO = new THREE.Vector3(-0.52, 0.235, -0.82).normalize();
export const HMLA = new THREE.Color("#b08a6c");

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
      // kopovité oblaky: hustota z pokriveného šumu, osvetlenie z rozdielu hustoty smerom k slnku
      float hu(vec2 q){ vec2 w=vec2(fbm(q*.7+3.1),fbm(q*.7+8.7)); float k=fbm(q*1.05+w*1.3); return k+.16*fbm(q*4.3+w)-.08; }
      void main(){ vec3 d=normalize(v); float y=max(d.y,0.), c=max(dot(d,s),0.);
        vec3 obzor=mix(vec3(.56,.40,.32),vec3(1.25,.50,.15),pow(c,3.)), stred=mix(vec3(.20,.31,.49),vec3(.72,.38,.22),pow(c,4.)), vrch=vec3(.04,.115,.29);
        vec3 f=mix(obzor,stred,smoothstep(0.,.22,y)); f=mix(f,vrch,smoothstep(.10,.70,y));
        if(d.y>0.){ vec2 q=d.xz/(d.y+.13)*.62+vec2(t*.006,t*.002); vec2 l=normalize(s.xz)*.17; float a=hu(q), b=hu(q+l), b2=hu(q+l*2.4);
          float m=smoothstep(.47,.59,a), tien=clamp((b-.42)*3.4+(b2-.44)*2.2,0.,1.); float tenke=1.-smoothstep(.46,.72,a);
          vec3 sv=mix(vec3(1.10,.80,.60),vec3(1.9,1.05,.52),pow(c,4.)), tm=mix(vec3(.115,.125,.175),vec3(.27,.17,.15),pow(c,2.));
          vec3 mr=mix(sv,tm,tien*.92)+sv*tenke*pow(c,6.)*.8; mr=mix(mr,obzor,smoothstep(.16,.02,y)*.65); f=mix(f,mr,m*smoothstep(.015,.10,y)*.96);
          float cir=smoothstep(.45,.8,fbm(q*vec2(.8,3.2)+20.)); f+=vec3(.30,.19,.13)*cir*(1.-m)*smoothstep(.1,.4,y)*(.35+c); f+=vec3(1.,.55,.22)*(pow(c,16.)*.38+pow(c,110.)*.9)*(1.-m*.45); f+=vec3(22.,14.,6.)*smoothstep(.99972,.9999,dot(d,s))*(1.-m*.85); }
        if(d.y<0.) f=mix(f*.7,vec3(.17,.115,.075),smoothstep(0.,-.05,d.y));
        gl_FragColor=vec4(f,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10;
  return o;
}

/** kopce, stromy, žeriavy a domy v opare na obzore – idú s kamerou */
export function obzor(les: THREE.Texture) {
  const g = new THREE.Group();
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
  g.add(pas(900, 66, "#8f7f78", 0, 5), pas(680, 40, "#6d6a50", 1.2, 8), pas(520, 20, "#515632", 1.4, 12));
  // pás lesa: dve vrstvy skutočných korún, zadná v opare
  for (const [R, v, o, farba] of [[400, 27, 0, "#b9a48c"], [300, 21, 1.7, "#a8a07c"]] as const) {
    const t = les.clone(); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(Math.round((R * 6.28) / (v * 10.7)), 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, v, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, color: farba, side: THREE.BackSide, alphaTest: 0.35, alphaToCoverage: true, fog: false })); m.position.y = v / 2 - 2.5; m.rotation.y = o; m.frustumCulled = false; g.add(m);
    const z = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, 30, 48, 1, true), new THREE.MeshBasicMaterial({ color: "#4a4d2c", side: THREE.BackSide, fog: false })); z.position.y = -14; z.frustumCulled = false; g.add(z);
  }
  // vežové žeriavy
  const mat = new THREE.MeshBasicMaterial({ color: "#4a3f38", fog: false });
  const tyc = (a: number[], b: number[], h: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.BoxGeometry(h, A.distanceTo(B), h), mat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; };
  for (const [a, R, s, o] of [[2.55, 330, 1, 0.5], [3.35, 360, 1.15, 2.4], [4.25, 380, 0.95, 1.2], [1.95, 350, 0.9, 0.2]]) {
    const z = new THREE.Group(), v = 62;
    for (const x of [-1.1, 1.1]) z.add(tyc([x, 0, 0], [x, v + 7, 0], 0.55));
    for (let i = 0; i < 16; i++) z.add(tyc([i % 2 ? -1.1 : 1.1, i * 4, 0], [i % 2 ? 1.1 : -1.1, i * 4 + 4, 0], 0.3));
    z.add(tyc([-15, v, 0], [46, v, 0], 0.9), tyc([0, v + 7, 0], [30, v + 0.6, 0], 0.25), tyc([0, v + 7, 0], [-13, v + 0.6, 0], 0.25), tyc([-14, v - 3, 0], [-10, v - 3, 0], 4), tyc([26, v, 0], [26, v - 22, 0], 0.2));
    z.position.set(Math.sin(a) * R, -4, Math.cos(a) * R); z.rotation.y = o; z.scale.setScalar(s); g.add(z);
  }
  return g;
}

// ---------- materiály ----------
export type Zem = { hlina: THREE.Texture; strk: THREE.Texture; hlinaN: THREE.Texture; strkN: THREE.Texture };
/** Zem nanášaná z troch strán podľa svetovej polohy. Dve pootočené vrstvy v rôznej mierke sa striedajú podľa nepravidelných škvŕn, takže sa vzor nikde neopakuje.
 *  aStrk: 0 hlina, 1 štrk; zelená prevaha vo farbe vrcholu = tráva. */
export function zemny(z: Zem, volba: { strk?: number; miestne?: boolean; svetlost?: number } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  const pevne = volba.strk;
  m.onBeforeCompile = (s) => {
    s.uniforms.tH = { value: z.hlina }; s.uniforms.tS = { value: z.strk }; s.uniforms.nH = { value: z.hlinaN }; s.uniforms.nS = { value: z.strkN };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vS; varying vec3 vF; ${pevne === undefined ? "attribute float aStrk; attribute vec3 aFarba;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n vec4 wp = modelMatrix * vec4(position,1.); vW = ${volba.miestne ? "position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))" : "wp.xyz"}; vWN = ${volba.miestne ? "normal" : "normalize(mat3(modelMatrix)*normal)"}; vS = ${pevne === undefined ? "aStrk" : pevne.toFixed(2)}; vF = ${pevne === undefined ? "aFarba" : "vec3(1.)"};`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vS; varying vec3 vF; uniform sampler2D tH; uniform sampler2D tS; uniform sampler2D nH; uniform sampler2D nS; vec3 gN; float gM;
        vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t,p.zy).rgb*w.x + texture2D(t,p.xz).rgb*w.y + texture2D(t,p.xy).rgb*w.z; }
        // sklon povrchu vo svete z normálovej mapy; b = výška
        vec4 trn(sampler2D t, vec3 p, vec3 w){ vec3 a=texture2D(t,p.zy).rgb, b=texture2D(t,p.xz).rgb, c=texture2D(t,p.xy).rgb; a.xy=a.xy*2.-1.; b.xy=b.xy*2.-1.; c.xy=c.xy*2.-1.; return vec4(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z, a.z*w.x+b.z*w.y+c.z*w.z); }
        float hsh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
        float shu(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y); }`)
      .replace("#include <map_fragment>", `vec3 w3=pow(abs(vWN),vec3(5.)); w3/=(w3.x+w3.y+w3.z); vec2 mp=vW.xz+vW.y*.7;
        float s1=shu(mp*.31)*.6+shu(mp*.83+7.)*.4, s2=shu(mp*.075+3.)*.65+shu(mp*.21+11.)*.35, s3=shu(mp*1.9+5.);
        const mat3 R=mat3(.80,.0,.60, .0,1.,.0, -.60,.0,.80); vec3 pA=vW*.36, pB=(R*vW)*.235+.37; vec3 wB=w3; float dl=length(vViewPosition);
        vec4 nA=trn(nH,pA,w3), nB=trn(nH,pB,w3); nB.xyz=nB.xyz*R; float ab=smoothstep(.36,.64,s1+(nB.w-nA.w)*.35); vec3 hA=tri(tH,pA,w3), hB=tri(tH,pB,w3); vec3 hl=mix(hA,hB,ab); vec4 nh=mix(nA,nB,ab);
        hl*=mix(vec3(.60,.57,.56),vec3(1.28,1.20,1.08),smoothstep(.22,.78,s2)); hl=mix(hl,hl*vec3(.62,.60,.62),smoothstep(.62,.80,s2*.6+s3*.18+s1*.3)); hl=mix(vec3(dot(hl,vec3(.35,.45,.2))),hl,.86)*vec3(1.08,1.02,.86);
        vec3 st=tri(tS,vW*.62,w3); vec4 ns=trn(nS,vW*.62,w3); st=mix(st,vec3(.50,.43,.35),.28)*vec3(1.05,1.,.90); st*=.82+.36*s2;
        float hr=smoothstep(.40,.60,vS+(s1-.5)*.35*step(.02,vS)+(s3>.0?(ns.w-nh.w)*.35:0.)+smoothstep(.72,.84,s1*.55+s2*.5)*.5*smoothstep(.75,.95,w3.y)${pevne === 0 ? "*0." : ""}); vec3 zf=mix(hl*${(volba.svetlost ?? 1).toFixed(2)},st,hr)*vF; gN=mix(nh.xyz,ns.xyz,hr);
        float tr=smoothstep(.13,.32,vF.g-vF.b+(s1-.5)*.35+(s3-.5)*.12); vec3 tf=mix(vec3(.045,.075,.016),vec3(.20,.215,.055),clamp(shu(mp*3.3)*.45+shu(mp*.33)*.6+(shu(mp*14.)-.5)*.5,0.,1.)); zf=mix(zf,tf,tr*step(.09,vF.g-vF.b)); gN*=mix(1.,.45,tr); gM=smoothstep(.62,.80,s2*.6+s3*.18+s1*.3)*(1.-hr)*(1.-tr); diffuseColor.rgb=zf;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(1.,.72,gM);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float sila=.85*(1.-smoothstep(25.,110.,length(vViewPosition))*.8); ${volba.miestne ? "normal=normalize(normal+normalMatrix*gN*sila);" : "normal=normalize(normal+(viewMatrix*vec4(gN*sila,0.)).xyz);"} }`);
    if (volba.miestne) s.fragmentShader = s.fragmentShader.replace("#include <common>", "uniform mat3 normalMatrix;\n#include <common>");
  };
  m.customProgramCacheKey = () => `zem2${pevne}${volba.miestne}${volba.svetlost}`;
  return m;
}

// ---------- stromy, kríky, tráva a kamene ----------
/** ktoré políčko textúry zelen.webp: stromy 0–3 hore, kríky 4–5 a trávy 6–7 dole */
function karta(i: number) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), u = g.attributes.uv, dole = i > 3, s = i % 4;
  for (let k = 0; k < u.count; k++) u.setXY(k, (s + 0.01 + u.getX(k) * 0.98) / 4, dole ? u.getY(k) * 0.328 : 1 / 3 + 0.004 + u.getY(k) * 0.66);
  return g;
}
export type Miesto = (x: number, z: number, y: number) => boolean;
export function zelen(t: THREE.Texture, zem: Vyska, o: { seed: number; stromy: Miesto; trava: Miesto; x: [number, number]; hustota: number }) {
  const r = nahoda(o.seed), g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, color: "#d8c49a" }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Color();
  const L: { m: THREE.Matrix4; f: THREE.Color }[][] = Array.from({ length: 8 }, () => []);
  const daj = (i: number, x: number, z: number, s: number, v: number, sv: number) => { E.set(0, (r() - 0.5) * 0.7, 0); L[i].push({ m: M.compose(P.set(x, zem(x, z) - s * v * 0.03, z), Q.setFromEuler(E), S.set(s * (r() < 0.5 ? -1 : 1), s * v, 1)).clone(), f: F.setScalar(sv).clone() }); };
  const kde = (n: number, z0: number, z1: number, f: Miesto, c: (x: number, z: number) => void) => { for (let k = 0; k < n; k++) { const x = mix(o.x[0], o.x[1], r()), z = mix(z0, z1, r()); if (f(x, z, zem(x, z))) c(x, z); } };
  kde(90 * o.hustota, -120, -30, o.stromy, (x, z) => { const i = Math.floor(r() * 4), s = 8 + r() * 7; daj(i, x, z, s, i === 3 ? 1.35 : 1, 0.75 + r() * 0.3); });
  kde(120 * o.hustota, -100, -24, o.stromy, (x, z) => daj(4 + (r() < 0.5 ? 0 : 1), x, z, 2.5 + r() * 3.5, 0.5, 0.7 + r() * 0.35));
  kde(5200 * o.hustota, -58, 12, o.trava, (x, z) => { const s = 0.45 + r() * 0.75; daj(6 + (r() < 0.5 ? 0 : 1), x, z, s * 1.5, 0.5, 0.7 + r() * 0.4); });
  L.forEach((l, i) => { if (!l.length) return; const q = new THREE.InstancedMesh(karta(i), mat, l.length); l.forEach((e, k) => { q.setMatrixAt(k, e.m); q.setColorAt(k, e.f); }); q.frustumCulled = false; g.add(q); });
  return g;
}
/** voľné kamene a hrudy rozhádzané po zemi */
export function kamene(zem: Vyska, o: { seed: number; pocet: number; x: [number, number]; z: [number, number]; smie: Miesto }) {
  const r = nahoda(o.seed), G = [1, 2].map((k) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), f = 0.8 + 0.22 * Math.sin(a * 5.1 + k * 2 + b * 3.3) * Math.cos(c * 4.3 + k) + 0.12 * Math.sin(b * 7 + a * 6); p.setXYZ(i, a * f, b * f * 0.72, c * f); } g.computeVertexNormals(); return g; });
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), g = new THREE.Group(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), F = new THREE.Color();
  G.forEach((q) => {
    const n = new THREE.InstancedMesh(q, mat, o.pocet); let k = 0;
    for (let i = 0; i < o.pocet; i++) { const x = mix(o.x[0], o.x[1], r()), z = mix(o.z[0], o.z[1], r()), y = zem(x, z); if (!o.smie(x, z, y)) continue; const s = 0.018 + r() ** 7 * 0.15, h = r() < 0.86; E.set(r() * 0.8, r() * 6.28, r() * 0.8); n.setMatrixAt(k, M.compose(new THREE.Vector3(x, y + s * 0.2, z), Q.setFromEuler(E), new THREE.Vector3(s, s, s * (0.7 + r() * 0.5)))); const v = 0.7 + r() * 0.5; n.setColorAt(k++, h ? F.setRGB(0.19 * v, 0.115 * v, 0.066 * v) : F.setRGB(0.22 * v, 0.19 * v, 0.155 * v)); }
    n.count = k; n.castShadow = n.receiveShadow = true; n.frustumCulled = false; g.add(n);
  });
  return g;
}

// ---------- terén ----------
/** hladký šum s periódou 40 m v osi x (kvôli nekonečnej jazde v prvom zábere) */
const MR = (() => { const r = nahoda(77); return Float32Array.from({ length: 80 * 256 }, r); })();
function sum(x: number, z: number, m: number) {
  const P = 40 * m, X = x * m, Z = z * m, i = Math.floor(X), j = Math.floor(Z), f = hladko(X - i), g = hladko(Z - j);
  const v = (a: number, b: number) => MR[((((a % P) + P) % P) % 80) + (((b % 256) + 256) % 256) * 80];
  return mix(mix(v(i, j), v(i + 1, j), f), mix(v(i, j + 1), v(i + 1, j + 1), f), g) - 0.5;
}
export const hrbole = (x: number, z: number) => sum(x, z, 0.1) * 0.55 + sum(x, z, 0.4) * 0.2 + sum(x + 3 * sum(x, z, 0.2), z, 1) * 0.13 + sum(x, z, 2) * 0.075;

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

/** lúka okolo záberu až po obzor – zakryje koniec terénu, keď susedné zábery nie sú vidno */
export function luka(mat: THREE.Material) {
  const g = new THREE.RingGeometry(53, 420, 48, 6).rotateX(-Math.PI / 2), n = g.attributes.position.count, f = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) f.set([0.47, 0.82, 0.38], i * 3);
  g.setAttribute("aStrk", new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute("aFarba", new THREE.BufferAttribute(f, 3));
  const m = new THREE.Mesh(g, mat); m.position.y = -1.1; m.frustumCulled = false; return m;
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
