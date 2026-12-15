// Kategórie (3 bubliny na hlavnej stránke) a služby v nich.
// Texty a fotky si uprav podľa seba – fotky daj do public/foto.
// `konfig` = ktorý výpočet z konfigurátora sa použije (+ prednastavené hodnoty).

export type PolozkaSluzby = {
  slug: string;
  nazov: string;
  kratko: string;
  popis: string[];
  fotky: string[];
  konfig?: { sluzba: string; hodnoty?: Record<string, string | number | boolean> };
};

export type Kategoria = {
  slug: string;
  nazov: string;
  kratko: string;
  foto: string;
  sluzby: PolozkaSluzby[];
};

export const kategorie: Kategoria[] = [
  {
    slug: "oporne-mury",
    nazov: "Oporné múry",
    kratko: "Ukladanie betónových blokov, štrkové lôžka a geomreže.",
    foto: "/foto/praca-1.webp",
    sluzby: [
      {
        slug: "betonove-bloky",
        nazov: "Múry z betónových blokov",
        kratko: "Masívne bloky ukladané bagrom",
        popis: [
          "Veľké betónové bloky ukladáme bagrom s drapákom – rýchlo, presne a bez debnenia. Múr je hneď nosný.",
          "Pod múr pripravíme štrkové lôžko, za múr drenáž a zásyp hutníme po vrstvách. Pri vyšších múroch vkladáme geomreže.",
        ],
        fotky: ["/foto/praca-1.webp"],
        konfig: { sluzba: "oporny-mur", hodnoty: { typ: "bloky" } },
      },
      {
        slug: "gabiony",
        nazov: "Gabiónové múry",
        kratko: "Drôtené koše plnené kameňom",
        popis: [
          "Gabióny sú pevné, priepustné pre vodu a dobre zapadnú do prírody. Hodia sa na svahy, záhrady aj spevnenie brehov.",
          "Koše osadíme na zhutnený podklad, vyplníme kameňom a zviažeme do jedného celku.",
        ],
        fotky: ["/foto/praca-1.webp"],
        konfig: { sluzba: "oporny-mur", hodnoty: { typ: "gabiony" } },
      },
      {
        slug: "l-prvky",
        nazov: "Oporné L-prvky",
        kratko: "Prefabrikované betónové dielce",
        popis: [
          "L-prvky sú tenké a vysoké prefabrikáty – ideálne tam, kde je málo miesta, napríklad pri príjazdovej ceste alebo hranici pozemku.",
          "Osadíme ich na betónový základ, vyrovnáme do línie a zasypeme.",
        ],
        fotky: ["/foto/praca-1.webp"],
        konfig: { sluzba: "oporny-mur", hodnoty: { typ: "lprvky" } },
      },
    ],
  },
  {
    slug: "vykopy",
    nazov: "Výkopy a terénne úpravy",
    kratko: "Jamy, základy a úprava terénu – aj v stiesnených priestoroch.",
    foto: "/foto/praca-2.webp",
    sluzby: [
      {
        slug: "vykop-jamy",
        nazov: "Výkop jamy",
        kratko: "Pivnica, bazén, žumpa, jazierko",
        popis: [
          "Vykopeme jamu presne podľa rozmerov – so zvislými alebo šikmými stenami. Zeminu necháme na pozemku alebo ju odvezieme.",
        ],
        fotky: ["/foto/praca-2.webp"],
        konfig: { sluzba: "vykop-jamy" },
      },
      {
        slug: "vykop-zakladov",
        nazov: "Výkop základov",
        kratko: "Základové pásy pre dom, garáž, plot",
        popis: ["Výkop základových pásov podľa projektu, s presnou hĺbkou a rovným dnom pripraveným na betonáž."],
        fotky: ["/foto/praca-2.webp"],
        konfig: { sluzba: "vykop-zakladov" },
      },
      {
        slug: "uprava-terenu",
        nazov: "Úprava terénu",
        kratko: "Planírovanie, zarovnanie, hutnenie",
        popis: ["Zarovnáme pozemok pod trávnik, dlažbu alebo základovú dosku. Na požiadanie plochu zhutníme."],
        fotky: ["/foto/praca-2.webp"],
        konfig: { sluzba: "uprava-terenu" },
      },
      {
        slug: "odvoz-zeminy",
        nazov: "Odvoz zeminy",
        kratko: "Zemina, sutina, výkopok",
        popis: ["Naložíme a odvezieme zeminu aj sutinu. Vopred vieš, koľkokrát sa auto otočí."],
        fotky: ["/foto/praca-2.webp"],
        konfig: { sluzba: "odvoz-zeminy" },
      },
      {
        slug: "dovoz-materialu",
        nazov: "Dovoz materiálu",
        kratko: "Štrk, piesok, kamenivo, ornica",
        popis: ["Privezieme sypký materiál a vysypeme ho tam, kde ho potrebuješ – prípadne ho rovno rozhrnieme."],
        fotky: ["/foto/praca-2.webp"],
        konfig: { sluzba: "dovoz-materialu" },
      },
    ],
  },
  {
    slug: "kanalizacie",
    nazov: "Kanalizácie a vodohospodárstvo",
    kratko: "Ryhy pre prípojky, kanalizáciu, vodovod a revízne šachty.",
    foto: "/foto/praca-3.webp",
    sluzby: [
      {
        slug: "kanalizacna-pripojka",
        nazov: "Kanalizačná prípojka",
        kratko: "Ryha, potrubie, revízne šachty",
        popis: [
          "Kompletná kanalizačná prípojka od domu po verejnú sieť: výkop ryhy, pieskové lôžko, uloženie potrubia v spáde, revízne šachty a zásyp.",
        ],
        fotky: ["/foto/praca-3.webp"],
        konfig: { sluzba: "kanalizacna-pripojka" },
      },
      {
        slug: "vodovodna-pripojka",
        nazov: "Vodovodná prípojka",
        kratko: "PE potrubie, vodomerná šachta",
        popis: ["Vodovodnú prípojku uložíme do nezamŕzajúcej hĺbky, osadíme vodomernú šachtu a ryhu zasypeme."],
        fotky: ["/foto/praca-3.webp"],
        konfig: { sluzba: "vodovodna-pripojka" },
      },
      {
        slug: "vykop-ryhy",
        nazov: "Výkop ryhy",
        kratko: "Pre vodu, kanalizáciu, elektriku",
        popis: ["Úzke aj hlboké ryhy pre všetky druhy prípojok a káblov. Po uložení ryhu zasypeme a zhutníme."],
        fotky: ["/foto/praca-3.webp"],
        konfig: { sluzba: "vykop-ryhy" },
      },
      {
        slug: "zumpy-a-vsaky",
        nazov: "Žumpy a vsakovacie systémy",
        kratko: "Výkop, osadenie, napojenie",
        popis: ["Vykopeme jamu, osadíme žumpu, ČOV alebo vsakovacie bloky a napojíme ich na prípojku."],
        fotky: ["/foto/praca-3.webp"],
        konfig: { sluzba: "vykop-jamy", hodnoty: { L: 4, W: 3, D: 2.5 } },
      },
    ],
  },
];

export const najdiKategoriu = (slug: string) => kategorie.find((k) => k.slug === slug);
