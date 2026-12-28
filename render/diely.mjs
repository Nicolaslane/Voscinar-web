// node render/diely.mjs pasovy.glb priecinok_hq von – vytiahne nálepky z modelov a článok pásu
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import fs from "fs"; import sharp from "sharp";
const [B, HQ, V] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS); fs.mkdirSync(V, { recursive: true });
for (const f of fs.readdirSync(HQ)) { const d = await io.read(`${HQ}/${f}`); for (const m of d.getRoot().listMaterials()) { const t = m.getBaseColorTexture(); if (t) { await sharp(Buffer.from(t.getImage())).png().toFile(`${V}/${m.getName()}.png`); console.log(f, m.getName(), t.getSize()); } } }
const d = await io.read(B), o = {}; for (const [k, r] of [["clanok", /^Clanky_\w+_1$/], ["retaz", /^Retaz_\w+_1$/]]) { const n = d.getRoot().listNodes().find((q) => r.test(q.getName())), p = n.getMesh().listPrimitives()[0]; o[k] = { pos: [...p.getAttribute("POSITION").getArray()], nor: [...p.getAttribute("NORMAL").getArray()], ix: [...p.getIndices().getArray()] }; console.log(k, n.getName(), p.getIndices().getCount() / 3, n.getMatrix()); }
fs.writeFileSync(`${V}/pas.json`, JSON.stringify(o));
