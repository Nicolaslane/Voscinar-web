// node render/export.mjs priecinok_hq priecinok_von  – vyexportuje zábery pre render/film.py
import fs from "fs"; import http from "http"; import path from "path"; import { createRequire } from "module";
const [HQ, VON, ...len] = process.argv.slice(2), req = createRequire(process.env.NASTROJE + "/"), es = req("esbuild"), { chromium } = createRequire("/usr/local/lib/node_modules/")("playwright");
fs.mkdirSync(VON, { recursive: true }); const FPS = +(process.env.FPS ?? 24), N = +(process.env.N ?? 193);
const js = (await es.build({ entryPoints: ["render/export.ts"], bundle: true, write: false, format: "iife" })).outputFiles[0].text;
const T = [
  { t0: 6, jadro: [-34, 14, -9, 12], krok: 0.03 },
  { t0: 12, jadro: [-11, 12, 0.8, 14], krok: 0.03, hrany: { z: [-2.4, -5.6] } },
  { t0: 1.2, jadro: [-9, 10, -8, 10], krok: 0.028, hrany: { x: [-8, 8], z: [-7, 9] } },
  { t0: 3.2, jadro: [-12, 13, -13, 14], krok: 0.034 },
  { t0: 12, jadro: [-15, 17, -13, 20], krok: 0.036, hrany: { z: [-16.4, -19.6] } },
  { t0: 1, jadro: [-9, 8, -7, 14], krok: 0.028, hrany: { x: [-1.6, 1.6], z: [-3.2, 26] } },
  { t0: 3, jadro: [-16, 20, -30, 9], krok: 0.045, hrany: { x: [-25, 25], z: [-43, 7] } },
];
const srv = http.createServer((q, w) => { if (q.url === "/") return w.end("<script>" + js.replaceAll("</script", "<\\/script") + "</script>"); if (q.url.startsWith("/hq/")) return fs.createReadStream(path.join(HQ, path.basename(q.url))).pipe(w); if (q.url.startsWith("/uloz/")) return q.pipe(fs.createWriteStream(path.join(VON, path.basename(q.url)))).on("finish", () => w.end()); w.statusCode = 404; w.end(); }).listen(0);
const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", (e) => { console.log(e.stack); process.exit(1); }); await p.goto("http://localhost:" + srv.address().port); await p.evaluate(() => window.priprav());
// jeden celý pracovný cyklus + 13 snímok na prelnutie slučky
const DLZKA = [145, 301, 229, 277, 301, 265, 277];
for (const i of len.length ? len.map(Number) : [0, 1, 2, 3, 4, 5, 6]) console.log(i, await p.evaluate((o) => window.rob(o), { scena: i, n: DLZKA[i], fps: FPS, dosah: 150, ...T[i] }));
await b.close(); srv.close();
