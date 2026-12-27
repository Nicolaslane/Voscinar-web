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
        nazov: "Skladané múry z betónových blokov",
        kratko: "Masívne bloky ukladané bagrom",
        popis: [
          "Veľké betónové bloky ukladáme bagrom s drapákom – rýchlo, presne a bez debnenia. Múr je hneď nosný.",
          "Pod múr pripravíme štrkové lôžko, za múr drenáž a zásyp hutníme po vrstvách. Pri vyšších múroch vkladáme geomreže.",
        ],
        fotky: ["/foto/skladane-vlastne-1.webp", "/foto/skladane-vlastne-2.webp", "/foto/skladane-vlastne-3.webp", "/foto/skladane-vlastne-4.webp", "/foto/skladane-vlastne-5.webp", "/foto/skladane-vlastne-6.webp"],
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
        fotky: ["/foto/gabiony-1.webp", "/foto/gabiony-2.webp"],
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
        fotky: ["/foto/lprvky-1.webp", "/foto/lprvky-2.webp"],
        konfig: { sluzba: "oporny-mur", hodnoty: { typ: "lprvky" } },
      },
      {
        slug: "monoliticke-mury",
        nazov: "Monolitické betónové múry",
        kratko: "Betón liaty do debnenia",
        popis: [
          "Monolitický múr sa betónuje priamo na mieste do debnenia s oceľovou výstužou. Je najpevnejší a dá sa urobiť v akomkoľvek tvare a výške podľa statika.",
          "Pripravíme výkop a základ, osadíme debnenie, vybetónujeme a za múr dáme drenáž a zásyp.",
        ],
        fotky: ["/foto/monolit-uvod.webp", "/foto/monolit-vlastne-6.webp", "/foto/monolit-vlastne-5.webp", "/foto/monolit-vlastne-2.webp", "/foto/monolit-vlastne-3.webp", "/foto/monolit-vlastne-4.webp", "/foto/monolit-vlastne-1.webp"],
        konfig: { sluzba: "oporny-mur", hodnoty: { typ: "monolit" } },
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
        fotky: ["/foto/vykopy-1.webp", "/foto/praca-2.webp", "/foto/vykopy-3.webp"],
        konfig: { sluzba: "vykop-jamy" },
      },
      {
        slug: "vykop-zakladov",
        nazov: "Výkop základov",
        kratko: "Základové pásy pre dom, garáž, plot",
        popis: ["Výkop základových pásov podľa projektu, s presnou hĺbkou a rovným dnom pripraveným na betonáž."],
        fotky: ["/foto/vykopy-2.webp", "/foto/praca-2.webp"],
        konfig: { sluzba: "vykop-zakladov" },
      },
      {
        slug: "uprava-terenu",
        nazov: "Úprava a modelácia terénu",
        kratko: "Planírovanie, svahovanie, hutnenie",
        popis: [
          "Zarovnáme pozemok pod trávnik, dlažbu alebo základovú dosku, vymodelujeme svahy, terasy a spády pre odtok vody.",
          "Na požiadanie plochu zhutníme a pripravíme na ďalšie práce.",
        ],
        fotky: ["/foto/modelacia-1.webp", "/foto/modelacia-2.webp", "/foto/modelacia-3.webp"],
        konfig: { sluzba: "uprava-terenu" },
      },
      {
        slug: "odvoz-zeminy",
        nazov: "Odvoz zeminy",
        kratko: "Zemina, sutina, výkopok",
        popis: ["Naložíme a odvezieme zeminu aj sutinu. Vopred vieš, koľkokrát sa auto otočí."],
        fotky: ["/foto/praca-2.webp", "/foto/vykopy-3.webp"],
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
        fotky: ["/foto/kanal-1.webp", "/foto/kanal-2.webp", "/foto/kanal-3.webp", "/foto/sachta-1.webp"],
        konfig: { sluzba: "kanalizacna-pripojka" },
      },
      {
        slug: "vodovodna-pripojka",
        nazov: "Vodovodná prípojka",
        kratko: "PE potrubie, vodomerná šachta",
        popis: ["Vodovodnú prípojku uložíme do nezamŕzajúcej hĺbky, osadíme vodomernú šachtu a ryhu zasypeme."],
        fotky: ["/foto/vodovod-1.webp", "/foto/vodovod-2.webp", "/foto/vodovod-3.webp"],
        konfig: { sluzba: "vodovodna-pripojka" },
      },
      {
        slug: "vykop-ryhy",
        nazov: "Výkop ryhy",
        kratko: "Pre vodu, kanalizáciu, elektriku",
        popis: ["Úzke aj hlboké ryhy pre všetky druhy prípojok a káblov. Po uložení ryhu zasypeme a zhutníme."],
        fotky: ["/foto/ryha-1.webp", "/foto/ryha-2.webp", "/foto/ryha-3.webp", "/foto/praca-3.webp"],
        konfig: { sluzba: "vykop-ryhy" },
      },
      {
        slug: "zumpy-a-vsaky",
        nazov: "Žumpy a vsakovacie systémy",
        kratko: "Výkop, osadenie, napojenie",
        popis: ["Vykopeme jamu, osadíme žumpu, ČOV alebo vsakovacie bloky a napojíme ich na prípojku."],
        fotky: ["/foto/zumpa-1.webp", "/foto/sachta-1.webp", "/foto/praca-3.webp"],
        konfig: { sluzba: "vykop-jamy", hodnoty: { L: 4, W: 3, D: 2.5 } },
      },
      {
        slug: "zadrzne-nadrze",
        nazov: "Zádržné nádrže a jazerá",
        kratko: "Retenčné nádrže, poldre, jazierka",
        popis: [
          "Vykopeme a vymodelujeme zádržnú (retenčnú) nádrž, polder alebo jazero – so svahmi, nátokom a bezpečnostným prelivom.",
          "Nádrž zadrží dažďovú vodu z pozemku či areálu a postupne ju pustí ďalej, takže chráni pred zaplavením.",
        ],
        fotky: ["/foto/jazera-1.webp", "/foto/jazera-2.webp"],
        konfig: { sluzba: "vykop-jamy", hodnoty: { L: 20, W: 12, D: 2, svah: true } },
      },
      {
        slug: "cistenie-jarkov",
        nazov: "Čistenie jarkov a priekop",
        kratko: "Odstránenie nánosov, obnova spádu",
        popis: [
          "Vyčistíme zanesené jarky, priekopy a rigoly od bahna, nánosov a náletových drevín, aby voda znova odtekala.",
          "Obnovíme pôvodný profil a spád, nánosy naložíme a odvezieme.",
        ],
        fotky: ["/foto/jarky-1.webp", "/foto/jarky-2.webp"],
      },
      {
        slug: "vodohospodarske-prace",
        nazov: "Spevnenie brehov a vodohospodárske práce",
        kratko: "Brehy, toky, protipovodňové úpravy",
        popis: [
          "Spevňujeme brehy potokov a kanálov lomovým kameňom, upravujeme koryta a robíme protipovodňové valy a priepusty.",
          "Práce pri vode robíme šetrne a podľa podmienok správcu toku.",
        ],
        fotky: ["/foto/vodohosp-1.webp", "/foto/vodohosp-2.webp"],
      },
    ],
  },
];

export const najdiKategoriu = (slug: string) => kategorie.find((k) => k.slug === slug);
