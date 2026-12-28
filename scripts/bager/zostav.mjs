// Prestavia zdrojové kódy vlastných bagrov (index.html) na vzhľad skutočných strojov a vyrobí z nich GLB.
// Použitie: node scripts/bager/zostav.mjs priecinok_3d-modely vystupny_priecinok   (potrebuje playwright s Chromiom)
import fs from "fs"; import path from "path"; import http from "http"; import { createRequire } from "module";
const { chromium } = createRequire("/usr/local/lib/node_modules/")("playwright"), [Z, V] = process.argv.slice(2), T = path.resolve("node_modules/three");
const [telo, kabina, dvere] = fs.readFileSync("scripts/bager/nadstavba.js", "utf8").split("//@@REZ\n");
const rez = (s, od, po, n) => { const i = s.indexOf(od), j = po.map((p) => s.indexOf(p, i + 5)).filter((q) => q > 0).sort((a, b) => a - b)[0]; if (i < 0 || !j) throw Error("nenašiel som: " + od); return s.slice(0, i) + n + s.slice(j); };
const STROJE = { pasovy: ["pasovy-bager-20t", "{d1:[-.4,-1.24],d2:[-1.24,-2.36]}"], kolesovy: ["kolesovy-bager", "{d2:[-.4,-1.24]}"] };
async function rob(meno, [dir, O]) {
  let s = fs.readFileSync(`${Z}/${dir}/index.html`, "utf8");
  s = rez(s, "// counterweight", ["// boom foot"], `const O=${O};\n${telo}`); s = rez(s, "// cab\n", ["// protective cage"], kabina); s = rez(s, "// full-glass door", ["/* ---------- boom, stick"], dvere);
  s = s.replace(/for\(const s of\[-1,1\]\)\{U\(box\([\d.]+,\.13,\.05,\.024\).*\n/, "\n").replace("dark:phys('Lak_grafit',{color:'#26272a'", "dark:phys('Lak_grafit',{color:'#45484c'").replace("tool:phys('Naradie_grafit',{color:'#34363a'", "tool:phys('Naradie_grafit',{color:'#4a4d52'");
  s = s.replaceAll("r*.16,r*.5,8),M.steel", "r*.16,r*.5,8),M.worn").replaceAll(".012,.2,8),M.steel", ".014,.2,8),M.worn").replaceAll(".013,.25,8),M.steel", ".014,.25,8),M.worn");
  const srv = http.createServer((q, w) => { if (q.url === "/") return w.setHeader("content-type", "text/html; charset=utf-8"), w.end(s); w.statusCode = 404; w.end(); }).listen(0);
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 200, height: 150 } });
  p.on("pageerror", (e) => { console.log(meno, e.message, e.stack?.slice(0, 400)); process.exit(1); });
  await p.route("**/npm/three@*/**", (r) => { const f = r.request().url().replace(/.*three@[^/]+\//, ""); r.fulfill({ path: path.join(T, f.replace(/\?.*/, "")), contentType: "text/javascript" }); });
  await p.addInitScript(() => { window.__hold = 1; }); await p.goto("http://localhost:" + srv.address().port); await p.waitForFunction(() => window.__b?.S, null, { timeout: 60000 });
  const d = await p.evaluate(async () => { const g = new Uint8Array(await window.__b.glb()); let o = ""; for (let i = 0; i < g.length; i += 32768) o += String.fromCharCode(...g.subarray(i, i + 32768)); return btoa(o); });
  fs.mkdirSync(V, { recursive: true }); fs.writeFileSync(`${V}/${meno}.glb`, Buffer.from(d, "base64")); console.log(meno, fs.statSync(`${V}/${meno}.glb`).size); await b.close(); srv.close();
}
await Promise.all(Object.entries(STROJE).map(([m, o]) => rob(m, o)));
