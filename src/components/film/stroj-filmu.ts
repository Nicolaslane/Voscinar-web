import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { HMLA, kamene, luka, obloha, obzor, Prach, SLNKO, zelen, zemny } from "./prostredie";
import { clamp, hladko, lak, mix, nalakuj } from "./stroje";
import { vyrobSceny, type Scena } from "./sceny";

const MODELY = ["pasovy", "kolesovy", "rotator", "sklapac"];

export type Film = { nastavPostup: (p: number) => void; bez: (ano: boolean) => void; zrus: () => void };

export async function spustiFilm(platno: HTMLCanvasElement, volba: { pokojne: boolean; strih: (v: number) => void; pripravene: () => void; priebeh: (v: number) => void }): Promise<Film> {
  const mobil = window.matchMedia("(pointer: coarse)").matches;
  const r = new THREE.WebGLRenderer({ canvas: platno, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  r.shadowMap.enabled = true; r.shadowMap.type = mobil ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  let dpr = Math.min(window.devicePixelRatio, mobil ? 1.75 : 1.6), zrusene = false;

  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder); const tl = new THREE.TextureLoader();
  let hotove = 0; const ide = <T,>(p: Promise<T>) => p.then((v) => { volba.priebeh(++hotove / 19); return v; });
  const tex = async (n: string, farba = true) => { const t = await ide(tl.loadAsync(`/film/${n}.webp`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (farba) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mobil ? 4 : 8; return t; };
  const [modely, hlina, strk, kamen, dym, hlinaN, strkN, zel, les] = await Promise.all([Promise.all(MODELY.map((n) => ide(gl.loadAsync(`/models/film-${n}.glb`)))), tex("hlina"), tex("strk"), tex("kamen"), tex("dym", false), tex("hlina-n", false), tex("strk-n", false), tex("zelen"), tex("les")]);
  const cisty = lak(hlina, 0.12), spinavy = lak(hlina, 0.6); modely.forEach((q, i) => nalakuj(q.scene, cisty, spinavy, i === 3));

  const sc = new THREE.Scene(); sc.fog = new THREE.FogExp2(HMLA, 0.0052);
  const kam = new THREE.PerspectiveCamera(38, 1, 0.3, 1600), neb = obloha(), obz = obzor(les), zem = { hlina, strk, hlinaN, strkN }; sc.add(neb, obz);
  // odrazy z tej istej oblohy
  const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(), en = obloha(); en.scale.setScalar(50); (en.material as THREE.ShaderMaterial).toneMapped = false; es.add(en); sc.environment = pm.fromScene(es, 0.02).texture; sc.environmentIntensity = 1.25;
  const slnko = new THREE.DirectionalLight("#ffc083", 6.4); slnko.castShadow = true; slnko.shadow.mapSize.setScalar(mobil ? 1536 : 2048); slnko.shadow.bias = -0.0006; slnko.shadow.normalBias = 0.05;
  const vyp = new THREE.DirectionalLight("#c4d2ee", 1.25), hem = new THREE.HemisphereLight("#c4c8d0", "#6b513c", 1.2); vyp.position.set(0.5, 0.75, 0.9);
  sc.add(slnko, slnko.target, vyp, hem);

  const voda = new THREE.MeshStandardMaterial({ color: "#24302c", roughness: 0.07, metalness: 0.35, envMapIntensity: 1.5, transparent: true, opacity: 0.93 }), cas = { value: 0 };
  voda.onBeforeCompile = (s) => { s.uniforms.cas = cas; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vV;").replace("#include <begin_vertex>", "#include <begin_vertex>\n vV=position.xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vV; uniform float cas;").replace("#include <normal_fragment_maps>", `vec2 q=vec2(0.); for(int i=0;i<6;i++){ float a=float(i)*2.4+sin(vV.x*.21+vV.y*.17)*.7, k=2.4+float(i)*2.3; vec2 d=vec2(cos(a),sin(a)); q+=d*cos(dot(vV,d)*k*1.7+cas*(1.+k*.35))*.011; } normal=normalize(normal+(viewMatrix*vec4(q.x,0.,q.y,0.)).xyz);`); };
  const mat = { pasovy: modely[0].scene, kolesovy: modely[1].scene, rotator: modely[2].scene, sklapac: modely[3].scene, zemina: zemny(zem, { strk: 0, miestne: true, svetlost: 0.85 }), strk: zemny(zem, { strk: 1, miestne: true }), teren: zemny(zem), blok: new THREE.MeshStandardMaterial({ map: kamen, vertexColors: true, roughness: 0.95, color: "#d9d2c8" }), voda };

  const luky = luka(mat.teren); sc.add(luky);
  const sceny: Scena[] = [];
  for (const f of vyrobSceny(mat)) { if (zrusene) break; const s = f(); s.g.position.x = s.x; const pr = s.priroda, hu = mobil ? 0.6 : 1; s.g.add(zelen(zel, s.zem, { seed: sceny.length + 3, stromy: pr.stromy, trava: pr.trava, x: pr.x ?? [-45, 45], hustota: hu }), kamene(s.zem, { seed: sceny.length + 5, pocet: Math.round(1500 * hu), x: pr.kx ?? [-16, 16], z: pr.kz ?? [-16, 15], smie: pr.kamene })); sc.add(s.g); sceny.push(s); volba.priebeh(++hotove / 19); await new Promise((q) => setTimeout(q)); }
  const prach = new Prach(dym, mobil ? 420 : 700); sc.add(prach.body, prach.hrudky);
  const stav = sceny.map((s) => ({ t: s.t0, vidno: false }));

  // ---------- kamera ----------
  let ciel = 0, postup = 0, uzky = 0, siroky = true, bezi = true, zije = 0;
  const A = { p: new THREE.Vector3(), c: new THREE.Vector3() }, B = { p: new THREE.Vector3(), c: new THREE.Vector3() }, C = new THREE.Vector3();
  const zaber = (i: number, o: typeof A) => {
    const s = sceny[i], z = siroky ? s.kam : s.mobil, x = s.x + (s.posun?.(stav[i].t) ?? 0), a = Math.sin(zije * 0.11 + i) * 0.055, b = Math.sin(zije * 0.083 + i * 2);
    o.c.set(...z.ciel); o.p.set(...z.poz).sub(o.c).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).multiplyScalar(1 + b * 0.025).add(o.c); o.p.y += b * 0.18; o.p.x += x; o.c.x += x;
  };
  const zemVo = (x: number, z: number) => { let k = 0, d = 1e9; sceny.forEach((s, i) => { const q = Math.abs(s.x - x); if (q < d) { d = q; k = i; } }); return sceny[k].zem(x - sceny[k].x, z); };
  const rozmer = () => { const w = platno.clientWidth, h = platno.clientHeight; if (!w || !h) return; siroky = w / h > 1; uzky = siroky ? 0 : 1; r.setPixelRatio(dpr); r.setSize(w, h, false); kam.aspect = w / h; prach && ((prach.body.material as THREE.ShaderMaterial).uniforms.k.value = (h * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(kam.fov / 2)))); };
  const ro = new ResizeObserver(rozmer); ro.observe(platno); rozmer();

  let minule = performance.now(), snimok = 0, sucet = 0, prvy = true;
  const krok = () => {
    if (zrusene) return; id = requestAnimationFrame(krok); if (!bezi || document.hidden) { minule = performance.now(); return; }
    const teraz = performance.now(), ms = teraz - minule, dt = Math.min(0.05, ms / 1000); minule = teraz; const dv = volba.pokojne ? 0 : dt; zije += dv; cas.value = zije;
    // prispôsobenie kvality výkonu telefónu
    if (!prvy && ms < 200) { sucet += ms; if (++snimok === 60) { const p = sucet / 60; if (p > 24 && dpr > 0.9) { dpr = Math.max(0.9, dpr * 0.85); rozmer(); } snimok = 0; sucet = 0; } }
    postup = prvy || volba.pokojne ? ciel : postup + (ciel - postup) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(ciel - postup) < 0.0004) postup = ciel;
    const i = Math.min(sceny.length - 1, Math.floor(postup)), j = Math.min(sceny.length - 1, i + 1), f = postup - i, e = hladko(hladko(f) * 0.6 + f * 0.4), hl = f > 0.5 ? j : i;
    let tma = 0; luky.visible = f <= 0.03 || f >= 0.97; luky.position.x = sceny[hl].x;
    sceny.forEach((s, k) => {
      const v = (k === i && f < 0.97) || (k === j && f > 0.03), q = stav[k]; s.g.children.forEach((c) => { if (!(c as THREE.Mesh).isMesh || c.userData.stroj) c.visible = v; }); if (!v) { if (q.vidno) { q.t = s.t0; s.reset?.(); } q.vidno = false; return; } q.vidno = true;
      q.t += dv; if (q.t >= s.cyklus) { q.t = 0; s.reset?.(); }
      if (k === hl && s.cyklus < 1e6) tma = Math.max(tma, 1 - clamp(Math.min(q.t, s.cyklus - q.t) / 0.7));
      s.krok(q.t, dv, prach);
    });
    volba.strih(tma);
    zaber(i, A); zaber(j, B); const let_ = Math.sin(Math.PI * e);
    kam.position.lerpVectors(A.p, B.p, e); kam.position.y += let_ * 7; kam.position.z += let_ * 9; C.lerpVectors(A.c, B.c, e); C.y -= let_ * 0.5;
    kam.position.y = Math.max(kam.position.y, zemVo(kam.position.x, kam.position.z) + 1.1);
    kam.fov = mix(siroky ? 38 : 50, siroky ? 50 : 60, let_); kam.lookAt(C); kam.updateProjectionMatrix();
    neb.position.copy(kam.position); (neb.material as THREE.ShaderMaterial).uniforms.t.value = zije; obz.position.set(kam.position.x, 0, kam.position.z);
    // tieň sleduje záber
    const pol = hl === 6 ? 30 : hl === 4 ? 27 : 21, sh = slnko.shadow.camera; C.z -= hl === 4 ? 2 : 0; const kr = 0.5; C.set(Math.round(C.x / kr) * kr, Math.round(C.y / kr) * kr, Math.round(C.z / kr) * kr);
    slnko.target.position.copy(C); slnko.position.copy(C).addScaledVector(SLNKO, 60); if (sh.right !== pol) { sh.left = -pol; sh.right = pol; sh.top = pol * 0.62; sh.bottom = -pol * 0.62; sh.near = 5; sh.far = 125; sh.updateProjectionMatrix(); }
    prach.okolie(C.x, C.z, 34, zemVo, dv, sceny[hl].hustota); prach.krok(dv, zemVo);
    r.render(sc, kam); if (prvy) { prvy = false; volba.pripravene(); }
  };
  let id = requestAnimationFrame(krok);
  (platno as unknown as { film: unknown }).film = { stav, sceny }; void uzky;
  return { nastavPostup: (p) => (ciel = clamp(p, 0, sceny.length - 1)), bez: (a) => (bezi = a), zrus: () => { zrusene = true; cancelAnimationFrame(id); ro.disconnect(); pm.dispose(); sc.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); }); r.dispose(); } };
}
