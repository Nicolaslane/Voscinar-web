import { cennik } from "@/config/cennik";

// ---------- polia formulára ----------
export type Pole =
  | { key: string; typ: "cislo"; label: string; jednotka: string; min: number; max: number; krok: number; predvolene: number; zobrazAk?: string }
  | { key: string; typ: "vyber"; label: string; moznosti: { value: string; label: string }[]; predvolene: string }
  | { key: string; typ: "prepinac"; label: string; popis?: string; predvolene: boolean };

export type Hodnoty = Record<string, number | string | boolean>;

// ---------- čo sa nakreslí ----------
export type Scena = {
  jama?: { tvar: "obdlznik"; L: number; W: number; D: number; svah: number } // svah = o koľko m je horná hrana širšia na každej strane
    | { tvar: "pasy"; L: number; W: number; b: number; D: number }
    | { tvar: "ryha"; L: number; b: number; D: number };
  plocha?: { L: number; W: number; hutnenie: boolean };
  kopa?: number; // m³ zeminy, ktorá ostáva na pozemku
  tatra?: { jazdy: number; rezim: "odvoz" | "dovoz"; farbaNakladu: string };
  bager?: boolean;
  mur?: { L: number; H: number; typ: "bloky" | "gabiony" | "lprvky" | "monolit" };
  potrubie?: { farba: string; r: number; sachty: number; sachtaR: number };
};

export type Riadok = { nazov: string; detail?: string; suma: number };
export type Vysledok = {
  scena: Scena;
  udaje: { label: string; hodnota: string; zvyraznit?: boolean }[];
  riadky: Riadok[];
};

export type Sluzba = {
  slug: string;
  nazov: string;
  kratko: string;
  pouzitie: string;
  polia: Pole[];
  vypocet: (h: Hodnoty) => Vysledok;
};

const num = (h: Hodnoty, k: string) => Number(h[k]) || 0;
export const fmt = (n: number, d = 1) => n.toLocaleString("sk-SK", { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const eur = (n: number) => n.toLocaleString("sk-SK", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const zeminy = Object.entries(cennik.vykop).map(([value, z]) => ({ value, label: `${z.nazov} – ${z.cena} €/m³` }));
const zeminaPole: Pole = { key: "zemina", typ: "vyber", label: "Druh zeminy", moznosti: zeminy, predvolene: "stredna" };
const odvozPolia: Pole[] = [
  { key: "odvoz", typ: "prepinac", label: "Odvoz zeminy", popis: "Pristavíme Tatru a zeminu odvezieme", predvolene: false },
  { key: "km", typ: "cislo", label: "Vzdialenosť na skládku", jednotka: "km", min: 1, max: 80, krok: 1, predvolene: 10, zobrazAk: "odvoz" },
];

// odvoz: koľko jázd a za koľko
function odvoz(objem: number, km: number) {
  const naKorbe = objem * cennik.nakyprenie;
  const jazdy = Math.max(1, Math.ceil(naKorbe / cennik.tatraM3));
  const doprava = jazdy * (cennik.jazda + km * 2 * cennik.jazdaKm);
  const skladka = naKorbe * cennik.skladkaM3;
  return { naKorbe, jazdy, doprava, skladka };
}

function vykopSOdvozom(h: Hodnoty, objem: number, priplatok: number, nazovPrace: string, scena: Scena): Vysledok {
  const z = cennik.vykop[(h.zemina as keyof typeof cennik.vykop) ?? "stredna"] ?? cennik.vykop.stredna;
  const riadky: Riadok[] = [
    { nazov: nazovPrace, detail: `${fmt(objem)} m³ × ${fmt(z.cena * priplatok, 2)} €`, suma: objem * z.cena * priplatok },
    { nazov: "Presun techniky", suma: cennik.presunTechniky },
  ];
  const udaje: Vysledok["udaje"] = [{ label: "Vykopaná zemina", hodnota: `${fmt(objem)} m³`, zvyraznit: true }];
  if (h.odvoz) {
    const o = odvoz(objem, num(h, "km"));
    riadky.push(
      { nazov: "Odvoz Tatrou", detail: `${o.jazdy} × jazda, ${num(h, "km")} km`, suma: o.doprava },
      { nazov: "Uloženie na skládke", detail: `${fmt(o.naKorbe)} m³ nakyprenej zeminy`, suma: o.skladka },
    );
    udaje.push({ label: "Na korbe (nakyprená)", hodnota: `${fmt(o.naKorbe)} m³` }, { label: "Jazdy Tatrou", hodnota: `${o.jazdy}×`, zvyraznit: true });
    scena.tatra = { jazdy: o.jazdy, rezim: "odvoz", farbaNakladu: "#7a5232" };
  } else {
    scena.kopa = objem * cennik.nakyprenie;
    udaje.push({ label: "Zemina ostáva na pozemku", hodnota: `${fmt(objem * cennik.nakyprenie)} m³` });
  }
  return { scena, udaje, riadky };
}

export const sluzby: Sluzba[] = [
  {
    slug: "vykop-jamy",
    nazov: "Výkop jamy",
    kratko: "Pivnica, bazén, žumpa, jazierko",
    pouzitie: "Zadaj rozmery jamy – hneď uvidíš, ako bude vyzerať, koľko zeminy sa vykope a koľko to bude stáť.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka", jednotka: "m", min: 1, max: 40, krok: 0.5, predvolene: 8 },
      { key: "W", typ: "cislo", label: "Šírka", jednotka: "m", min: 1, max: 30, krok: 0.5, predvolene: 4 },
      { key: "D", typ: "cislo", label: "Hĺbka", jednotka: "m", min: 0.3, max: 6, krok: 0.1, predvolene: 1.8 },
      { key: "svah", typ: "prepinac", label: "Šikmé steny (svah)", popis: "Bezpečnejšie pri hlbších jamách – steny 1 : 1", predvolene: false },
      zeminaPole,
      ...odvozPolia,
    ],
    vypocet(h) {
      const L = num(h, "L"), W = num(h, "W"), D = num(h, "D");
      const s = h.svah ? D : 0;
      // objem zrezaného ihlana (prizmatoid)
      const A1 = L * W, A2 = (L + 2 * s) * (W + 2 * s), Am = (L + s) * (W + s);
      const objem = (D / 6) * (A1 + 4 * Am + A2);
      return vykopSOdvozom(h, objem, 1, "Strojný výkop jamy", { jama: { tvar: "obdlznik", L, W, D, svah: s }, bager: true });
    },
  },
  {
    slug: "vykop-zakladov",
    nazov: "Výkop základov",
    kratko: "Základové pásy pre dom, garáž, plot",
    pouzitie: "Zadaj vonkajšie rozmery stavby a profil pásu – nakreslíme obvodové pásy a spočítame objem.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka stavby", jednotka: "m", min: 3, max: 40, krok: 0.5, predvolene: 12 },
      { key: "W", typ: "cislo", label: "Šírka stavby", jednotka: "m", min: 3, max: 30, krok: 0.5, predvolene: 9 },
      { key: "b", typ: "cislo", label: "Šírka pásu", jednotka: "m", min: 0.3, max: 1.2, krok: 0.05, predvolene: 0.6 },
      { key: "D", typ: "cislo", label: "Hĺbka pásu", jednotka: "m", min: 0.4, max: 2, krok: 0.05, predvolene: 1.2 },
      zeminaPole,
      ...odvozPolia,
    ],
    vypocet(h) {
      const L = num(h, "L"), W = num(h, "W"), b = Math.min(num(h, "b"), Math.min(L, W) / 3), D = num(h, "D");
      const objem = (L * W - (L - 2 * b) * (W - 2 * b)) * D;
      const v = vykopSOdvozom(h, objem, cennik.zakladyPriplatok, "Výkop základových pásov", { jama: { tvar: "pasy", L, W, b, D }, bager: true });
      v.udaje.splice(1, 0, { label: "Dĺžka pásov (os)", hodnota: `${fmt(2 * (L + W) - 4 * b)} m` });
      return v;
    },
  },
  {
    slug: "vykop-ryhy",
    nazov: "Výkop ryhy",
    kratko: "Prípojky vody, kanalizácie, elektriky",
    pouzitie: "Dĺžka, šírka a hĺbka ryhy – uvidíš ju na pozemku aj s cenou.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka ryhy", jednotka: "m", min: 1, max: 150, krok: 1, predvolene: 25 },
      { key: "b", typ: "cislo", label: "Šírka", jednotka: "m", min: 0.2, max: 1.5, krok: 0.05, predvolene: 0.5 },
      { key: "D", typ: "cislo", label: "Hĺbka", jednotka: "m", min: 0.3, max: 3, krok: 0.05, predvolene: 1.2 },
      zeminaPole,
      { key: "zasyp", typ: "prepinac", label: "Zasypanie ryhy", popis: "Po uložení potrubia ryhu zasypeme a zhutníme", predvolene: true },
      ...odvozPolia,
    ],
    vypocet(h) {
      const L = num(h, "L"), b = num(h, "b"), D = num(h, "D");
      const objem = L * b * D;
      const v = vykopSOdvozom(h, objem, cennik.ryhaPriplatok, "Výkop ryhy", { jama: { tvar: "ryha", L, b, D }, bager: true });
      if (h.zasyp) v.riadky.splice(1, 0, { nazov: "Zásyp a zhutnenie", detail: `${fmt(objem)} m³`, suma: objem * 6 });
      return v;
    },
  },
  {
    slug: "odvoz-zeminy",
    nazov: "Odvoz zeminy",
    kratko: "Odvezieme zeminu, sutinu, výkopok",
    pouzitie: "Koľko zeminy treba odviezť a ako ďaleko – spočítame, koľkokrát sa Tatra otočí.",
    polia: [
      { key: "V", typ: "cislo", label: "Objem zeminy (v zemi)", jednotka: "m³", min: 1, max: 1000, krok: 1, predvolene: 45 },
      { key: "km", typ: "cislo", label: "Vzdialenosť na skládku", jednotka: "km", min: 1, max: 80, krok: 1, predvolene: 10 },
      { key: "nakladka", typ: "prepinac", label: "Naloženie bagrom", popis: "Zeminu na kope naložíme naším bagrom", predvolene: true },
    ],
    vypocet(h) {
      const V = num(h, "V"), km = num(h, "km");
      const o = odvoz(V, km);
      const riadky: Riadok[] = [
        { nazov: "Odvoz Tatrou", detail: `${o.jazdy} × jazda, ${km} km`, suma: o.doprava },
        { nazov: "Uloženie na skládke", detail: `${fmt(o.naKorbe)} m³`, suma: o.skladka },
      ];
      if (h.nakladka) riadky.push({ nazov: "Naloženie bagrom", detail: `${fmt(V)} m³ × 3 €`, suma: V * 3 }, { nazov: "Presun techniky", suma: cennik.presunTechniky });
      return {
        scena: { kopa: o.naKorbe, tatra: { jazdy: o.jazdy, rezim: "odvoz", farbaNakladu: "#7a5232" }, bager: Boolean(h.nakladka) },
        udaje: [
          { label: "Na korbe (nakyprená)", hodnota: `${fmt(o.naKorbe)} m³` },
          { label: "Jazdy Tatrou", hodnota: `${o.jazdy}×`, zvyraznit: true },
          { label: "Najazdené km", hodnota: `${fmt(o.jazdy * km * 2, 0)} km` },
        ],
        riadky,
      };
    },
  },
  {
    slug: "dovoz-materialu",
    nazov: "Dovoz materiálu",
    kratko: "Štrk, piesok, kamenivo, ornica",
    pouzitie: "Vyber materiál a množstvo – privezieme ho Tatrou a vysypeme, kam potrebuješ.",
    polia: [
      { key: "mat", typ: "vyber", label: "Materiál", moznosti: Object.entries(cennik.material).map(([value, m]) => ({ value, label: `${m.nazov} – ${m.cena} €/t` })), predvolene: "strk" },
      { key: "V", typ: "cislo", label: "Množstvo", jednotka: "m³", min: 1, max: 300, krok: 1, predvolene: 12 },
      { key: "km", typ: "cislo", label: "Vzdialenosť k vám", jednotka: "km", min: 1, max: 80, krok: 1, predvolene: 15 },
      { key: "rozhrnutie", typ: "prepinac", label: "Rozhrnutie bagrom", popis: "Materiál po vysypaní rozhrnieme", predvolene: false },
    ],
    vypocet(h) {
      const m = cennik.material[(h.mat as keyof typeof cennik.material) ?? "strk"] ?? cennik.material.strk;
      const V = num(h, "V"), km = num(h, "km");
      const t = V * m.hustota;
      const jazdy = Math.max(1, Math.ceil(t / cennik.tatraT));
      const riadky: Riadok[] = [
        { nazov: m.nazov, detail: `${fmt(t)} t × ${m.cena} €`, suma: t * m.cena },
        { nazov: "Doprava Tatrou", detail: `${jazdy} × jazda, ${km} km`, suma: jazdy * (cennik.jazda + km * 2 * cennik.jazdaKm) },
      ];
      if (h.rozhrnutie) riadky.push({ nazov: "Rozhrnutie bagrom", detail: `${fmt(V)} m³ × 4 €`, suma: V * 4 }, { nazov: "Presun techniky", suma: cennik.presunTechniky });
      const farba = { strk: "#a8a29e", piesok: "#e8c98a", kamenivo: "#8b8680", ornica: "#4a3424" }[h.mat as string] ?? "#a8a29e";
      return {
        scena: { kopa: V, tatra: { jazdy, rezim: "dovoz", farbaNakladu: farba }, bager: Boolean(h.rozhrnutie) },
        udaje: [
          { label: "Hmotnosť", hodnota: `${fmt(t)} t` },
          { label: "Jazdy Tatrou", hodnota: `${jazdy}×`, zvyraznit: true },
        ],
        riadky,
      };
    },
  },
  {
    slug: "uprava-terenu",
    nazov: "Úprava terénu",
    kratko: "Planírovanie, zarovnanie, hutnenie",
    pouzitie: "Zadaj rozmery plochy – zarovnáme ju pod trávnik, dlažbu alebo základovú dosku.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka plochy", jednotka: "m", min: 2, max: 100, krok: 1, predvolene: 20 },
      { key: "W", typ: "cislo", label: "Šírka plochy", jednotka: "m", min: 2, max: 100, krok: 1, predvolene: 15 },
      { key: "hutnenie", typ: "prepinac", label: "Hutnenie", popis: "Zhutnenie vibračnou doskou / valcom", predvolene: false },
    ],
    vypocet(h) {
      const L = num(h, "L"), W = num(h, "W");
      const A = L * W;
      const riadky: Riadok[] = [
        { nazov: "Planírovanie bagrom", detail: `${fmt(A, 0)} m² × ${cennik.planirovanie} €`, suma: A * cennik.planirovanie },
        { nazov: "Presun techniky", suma: cennik.presunTechniky },
      ];
      if (h.hutnenie) riadky.splice(1, 0, { nazov: "Hutnenie", detail: `${fmt(A, 0)} m² × ${cennik.hutnenie} €`, suma: A * cennik.hutnenie });
      return { scena: { plocha: { L, W, hutnenie: Boolean(h.hutnenie) }, bager: true }, udaje: [{ label: "Plocha", hodnota: `${fmt(A, 0)} m²`, zvyraznit: true }], riadky };
    },
  },
];

// ---------- oporný múr a prípojky (nový konfigurátor) ----------
const murTypy = Object.entries(cennik.mur).map(([value, m]) => ({ value, label: m.nazov }));
sluzby.push(
  {
    slug: "oporny-mur",
    nazov: "Oporný múr",
    kratko: "Bloky, gabióny, L-prvky",
    pouzitie: "Zadaj dĺžku a výšku múru a vyber typ – uvidíš ho v 3D aj s odhadom ceny.",
    polia: [
      { key: "typ", typ: "vyber", label: "Typ múru", moznosti: murTypy, predvolene: "bloky" },
      { key: "L", typ: "cislo", label: "Dĺžka múru", jednotka: "m", min: 2, max: 80, krok: 1, predvolene: 12 },
      { key: "H", typ: "cislo", label: "Výška múru", jednotka: "m", min: 0.6, max: 3.6, krok: 0.1, predvolene: 1.8 },
      { key: "drenaz", typ: "prepinac", label: "Drenáž za múrom", popis: "Odvedie vodu, aby múr netlačila", predvolene: true },
    ],
    vypocet(h) {
      const typ = (h.typ as keyof typeof cennik.mur) in cennik.mur ? (h.typ as keyof typeof cennik.mur) : "bloky";
      const m = cennik.mur[typ];
      const L = num(h, "L"), H = num(h, "H"), A = L * H;
      const riadky: Riadok[] = [
        { nazov: `Múr – ${m.nazov.toLowerCase()}`, detail: `${fmt(A)} m² × ${m.cena} €`, suma: A * m.cena },
        { nazov: "Základ a štrkové lôžko", detail: `${fmt(L, 0)} bm`, suma: L * cennik.murZaklad },
        { nazov: "Zásyp za múrom", detail: `${fmt(A)} m²`, suma: A * cennik.murZasyp },
        { nazov: "Presun techniky", suma: cennik.presunTechniky },
      ];
      if (h.drenaz) riadky.splice(3, 0, { nazov: "Drenáž", detail: `${fmt(L, 0)} bm`, suma: L * cennik.murDrenaz });
      return {
        scena: { mur: { L, H, typ }, bager: true },
        udaje: [
          { label: "Plocha múru", hodnota: `${fmt(A)} m²`, zvyraznit: true },
          { label: "Dĺžka × výška", hodnota: `${fmt(L)} × ${fmt(H)} m` },
        ],
        riadky,
      };
    },
  },
  {
    slug: "kanalizacna-pripojka",
    nazov: "Kanalizačná prípojka",
    kratko: "Ryha, potrubie, revízne šachty",
    pouzitie: "Dĺžka a hĺbka prípojky, priemer potrubia a počet šácht.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka prípojky", jednotka: "m", min: 2, max: 120, krok: 1, predvolene: 15 },
      { key: "D", typ: "cislo", label: "Hĺbka", jednotka: "m", min: 0.8, max: 3.5, krok: 0.1, predvolene: 1.4 },
      { key: "dn", typ: "vyber", label: "Potrubie", moznosti: Object.keys(cennik.kanal).map((k) => ({ value: k, label: k })), predvolene: "DN160" },
      { key: "sachty", typ: "cislo", label: "Revízne šachty", jednotka: "ks", min: 0, max: 6, krok: 1, predvolene: 1 },
      zeminaPole,
    ],
    vypocet(h) {
      const dn = (h.dn as keyof typeof cennik.kanal) in cennik.kanal ? (h.dn as keyof typeof cennik.kanal) : "DN160";
      return pripojka(h, cennik.kanal[dn], dn, "#c8562a", Number(dn.slice(2)) / 1000, num(h, "sachty"), cennik.sachta, "Revízne šachty", 0.3);
    },
  },
  {
    slug: "vodovodna-pripojka",
    nazov: "Vodovodná prípojka",
    kratko: "Ryha, PE potrubie, vodomerná šachta",
    pouzitie: "Dĺžka a hĺbka prípojky (v nezamŕzajúcej hĺbke), priemer a vodomerná šachta.",
    polia: [
      { key: "L", typ: "cislo", label: "Dĺžka prípojky", jednotka: "m", min: 2, max: 120, krok: 1, predvolene: 20 },
      { key: "D", typ: "cislo", label: "Hĺbka", jednotka: "m", min: 1.2, max: 2.5, krok: 0.1, predvolene: 1.4 },
      { key: "d", typ: "vyber", label: "Potrubie PE", moznosti: Object.keys(cennik.vodovod).map((k) => ({ value: k, label: k })), predvolene: "d32" },
      { key: "vodomer", typ: "prepinac", label: "Vodomerná šachta", popis: "Osadenie plastovej vodomernej šachty", predvolene: true },
      zeminaPole,
    ],
    vypocet(h) {
      const d = (h.d as keyof typeof cennik.vodovod) in cennik.vodovod ? (h.d as keyof typeof cennik.vodovod) : "d32";
      return pripojka(h, cennik.vodovod[d], `PE ${d}`, "#2f6fd6", Number(d.slice(1)) / 1000, h.vodomer ? 1 : 0, cennik.vodomernaSachta, "Vodomerná šachta", 0.5);
    },
  },
);

function pripojka(h: Hodnoty, cenaM: number, potrubie: string, farba: string, priemer: number, ks: number, cenaKs: number, nazovKs: string, sachtaR: number): Vysledok {
  const z = cennik.vykop[(h.zemina as keyof typeof cennik.vykop) ?? "stredna"] ?? cennik.vykop.stredna;
  const L = num(h, "L"), D = num(h, "D"), b = 0.6;
  const objem = L * b * D;
  const riadky: Riadok[] = [
    { nazov: "Výkop ryhy", detail: `${fmt(objem)} m³`, suma: objem * z.cena * cennik.ryhaPriplatok },
    { nazov: `Potrubie ${potrubie} vrátane uloženia`, detail: `${fmt(L, 0)} bm × ${cenaM} €`, suma: L * cenaM },
    { nazov: "Pieskové lôžko a obsyp", detail: `${fmt(L, 0)} bm`, suma: L * cennik.obsyp },
    { nazov: "Zásyp a zhutnenie", detail: `${fmt(objem)} m³`, suma: objem * cennik.zasypM3 },
    { nazov: "Presun techniky", suma: cennik.presunTechniky },
  ];
  if (ks) riadky.splice(2, 0, { nazov: nazovKs, detail: `${ks} ks`, suma: ks * cenaKs });
  return {
    scena: { jama: { tvar: "ryha", L, b, D }, potrubie: { farba, r: Math.max(0.09, priemer / 2), sachty: ks, sachtaR }, bager: true },
    udaje: [
      { label: "Dĺžka potrubia", hodnota: `${fmt(L, 0)} m`, zvyraznit: true },
      { label: "Vykopaná zemina", hodnota: `${fmt(objem)} m³` },
    ],
    riadky,
  };
}

/** Odhad ceny od–do (bez DPH). */
export function odhad(v: Vysledok) {
  const spolu = Math.max(cennik.minimalnaZakazka, v.riadky.reduce((s, r) => s + r.suma, 0));
  const zaokr = (n: number) => Math.round(n / 10) * 10;
  return { od: zaokr(spolu * cennik.rozpatie.od), do: zaokr(spolu * cennik.rozpatie.do) };
}

export const najdiSluzbu = (slug: string) => sluzby.find((s) => s.slug === slug);
export const predvolene = (s: Sluzba): Hodnoty => Object.fromEntries(s.polia.map((p) => [p.key, p.predvolene]));
