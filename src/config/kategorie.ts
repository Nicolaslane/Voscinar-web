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
        nazov: "Výkopy pre bazény, podpivničenie a bunkre",
        kratko: "Stavebné jamy presne podľa projektu",
        popis: [
          "Vykopeme stavebnú jamu pre bazén, pivnicu pod domom alebo bunker presne podľa rozmerov a výšok z projektu – so zvislými alebo šikmými stenami a zarovnaným dnom.",
          "Pracujeme aj v stiesnených priestoroch pri hotových domoch. Zeminu necháme na pozemku na spätný zásyp alebo ju naložíme a odvezieme.",
        ],
        fotky: ["/foto/bazeny-uvod.webp", "/foto/bazeny-1.webp", "/foto/bazeny-4.webp", "/foto/bazeny-6.webp", "/foto/bazeny-5.webp", "/foto/bazeny-2.webp", "/foto/bazeny-7.webp", "/foto/bazeny-8.webp"],
        konfig: { sluzba: "vykop-jamy" },
      },
      {
        slug: "vykop-zakladov",
        nazov: "Výkopy základov a rýh",
        kratko: "Základové pásy, ryhy pre siete a prípojky",
        popis: [
          "Vykopeme základové pásy pre dom, garáž alebo plot presne podľa projektu – výšky kontrolujeme rotačným laserom, dno je rovné a pripravené na betonáž.",
          "Kopeme aj ryhy pre vodu, kanalizáciu, elektrinu a plyn, na pozemku aj v uliciach. Zeminu uložíme vedľa na spätný zásyp alebo ju odvezieme.",
        ],
        fotky: ["/foto/zaklady-uvod.webp", "/foto/zaklady-7.webp", "/foto/zaklady-2.webp", "/foto/zaklady-3.webp", "/foto/zaklady-4.webp", "/foto/zaklady-6.webp", "/foto/zaklady-8.webp", "/foto/zaklady-9.webp", "/foto/zaklady-10.webp", "/foto/zaklady-5.webp"],
        konfig: { sluzba: "vykop-zakladov" },
      },
      {
        slug: "drenaze-obkopavanie",
        nazov: "Drenáže a obkopávanie domov pre hydroizolácie",
        kratko: "Odkopanie základov, drenáž, štrkový obsyp",
        popis: [
          "Obkopeme dom okolo základov, aby sa dala urobiť alebo opraviť hydroizolácia a zateplenie sokla. Pracujeme aj minibagrom tesne pri stene, bez poškodenia fasády a izolácie.",
          "Uložíme drenážne potrubie do štrkového lôžka, obalíme ho geotextíliou, zasypeme štrkom a napojíme na odvod vody. Nakoniec ryhu zasypeme a terén upravíme.",
        ],
        fotky: ["/foto/drenaze-uvod.webp", "/foto/drenaze-8.webp", "/foto/drenaze-9.webp", "/foto/drenaze-11.webp", "/foto/drenaze-7.webp", "/foto/drenaze-10.webp", "/foto/drenaze-1.webp", "/foto/drenaze-3.webp", "/foto/drenaze-2.webp", "/foto/drenaze-4.webp", "/foto/drenaze-5.webp"],
        konfig: { sluzba: "vykop-ryhy", hodnoty: { L: 30, b: 0.8, D: 1.2 } },
      },
      {
        slug: "uprava-terenu",
        nazov: "Modelácia a zrovnávanie terénu",
        kratko: "Planírovanie, svahovanie, hutnenie",
        popis: [
          "Zrovnáme pozemok pod dom, trávnik, dlažbu alebo parkovisko a vymodelujeme svahy, terasy a spády pre odtok vody. Výšky kontrolujeme laserom.",
          "Pracujeme veľkým pásovým bagrom aj šmykom v stiesnených priestoroch. Na požiadanie dovezieme štrk, plochu zhutníme a pripravíme na ďalšie práce.",
        ],
        fotky: ["/foto/teren-5.webp", "/foto/teren-1.webp", "/foto/teren-4.webp", "/foto/teren-2.webp", "/foto/teren-3.webp", "/foto/teren-6.webp", "/foto/teren-9.webp", "/foto/teren-10.webp", "/foto/teren-11.webp", "/foto/teren-7.webp", "/foto/teren-8.webp"],
        konfig: { sluzba: "uprava-terenu" },
      },
      {
        slug: "spevnene-plochy",
        nazov: "Spevnené plochy",
        kratko: "Podklady pre cesty, parkoviská, dvory a príjazdy",
        popis: [
          "Pripravíme podklad pre cestu, parkovisko, dvor alebo príjazd k domu – odstránime ornicu, vymeníme nevhodnú zeminu a navezieme štrkové vrstvy.",
          "Každú vrstvu zrovnáme do spádu a zhutníme, aby plocha uniesla autá aj ťažkú techniku a nesadala. Osadíme aj obrubníky a pripravíme plochu pod dlažbu alebo asfalt.",
        ],
        fotky: ["/foto/plochy-uvod.webp", "/foto/teren-5.webp", "/foto/plochy-3.webp", "/foto/teren-9.webp"],
        konfig: { sluzba: "uprava-terenu", hodnoty: { hutnenie: true } },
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
    kratko: "Zádržné nádrže, čistenie jarkov a spevnenie brehov.",
    foto: "/foto/praca-3.webp",
    sluzby: [
      {
        slug: "zadrzne-nadrze",
        nazov: "Zádržné nádrže a jazerá",
        kratko: "Retenčné nádrže, poldre, jazierka",
        popis: [
          "Vykopeme a vymodelujeme zádržnú (retenčnú) nádrž, polder alebo jazero – so svahmi, nátokom a bezpečnostným prelivom.",
          "Nádrž zadrží dažďovú vodu z pozemku či areálu a postupne ju pustí ďalej, takže chráni pred zaplavením.",
        ],
        fotky: ["/foto/nadrze-3.webp", "/foto/nadrze-6.webp", "/foto/nadrze-5.webp", "/foto/nadrze-4.webp", "/foto/nadrze-1.webp", "/foto/nadrze-2.webp"],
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
        fotky: ["/foto/jarky-vlastne-1.webp", "/foto/jarky-vlastne-3.webp", "/foto/jarky-vlastne-2.webp", "/foto/jarky-vlastne-4.webp"],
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
