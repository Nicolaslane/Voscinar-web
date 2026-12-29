// Obsah hlavnej stránky. Fotky daj do public/foto, video do public/video
// a sem napíš cestu, napr. foto: "/foto/vykop.jpg", video: "/video/ukazka.mp4".
export const karty: { nadpis: string; text: string; foto?: string; href?: string }[] = [
  { nadpis: "Oporné múry", text: "Ukladanie betónových blokov, štrkové lôžka a geomreže.", foto: "/foto/praca-1.webp", href: "/oporne-mury" }, // DOPLNIŤ text
  { nadpis: "Výkopy a terénne úpravy", text: "Jamy, základy a úprava terénu – aj v stiesnených priestoroch.", foto: "/foto/praca-2.webp", href: "/vykopy" }, // DOPLNIŤ text
  { nadpis: "Kanalizácie a vodohospodárstvo", text: "Zádržné nádrže, čistenie jarkov a spevnenie brehov.", foto: "/foto/praca-3.webp", href: "/kanalizacie" }, // DOPLNIŤ text
];

export const video: { src?: string; poster?: string; nadpis?: string } = {
  src: "/video/ukazka.mp4",
  poster: "/video/ukazka.jpg",
};

// Krátky text „o nás“ cez video na hlavnej stránke (údaje z pôvodného webu firmy).
export const oNas = {
  nadpis: "Kvalitne, včas a\u00a0bez kompromisov.",
  text: "Sme Voščinár Group. Robíme výkopy, terénne úpravy a oporné múry pre rodinné domy, firmy aj developerov. Obhliadka a nacenenie sú zadarmo.",
  cisla: [
    { hodnota: "5+", popis: "rokov skúseností" },
    { hodnota: "100+", popis: "dokončených zákaziek" },
  ],
  oblast: "Trnava · Bratislava · Senec a okolie",
};

// „Prečo my“ a ukážky prác – z pôvodného webu firmy.
export const preco = [
  { nadpis: "Rýchle nacenenie", text: "Ponuku ti pripravíme do 24 hodín, s bezplatnou obhliadkou a presnou kalkuláciou.", ikona: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" },
  { nadpis: "Spoľahlivosť", text: "Dodržiavame termíny aj kvalitu. Na naše slovo sa môžeš spoľahnúť.", ikona: "M12 3 5 6v5.5c0 4.4 2.9 7.8 7 9.5 4.1-1.7 7-5.1 7-9.5V6zM9 12l2.2 2.2L15.2 10" },
  { nadpis: "Férový prístup", text: "Transparentné ceny bez skrytých poplatkov. Dohodneme sa aj na subdodávke.", ikona: "M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z" },
  { nadpis: "Flexibilita", text: "Prispôsobíme sa tvojim potrebám a termínom. Pracujeme aj cez víkendy.", ikona: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8M9 15.2l2.2 2.1 3.8-3.8" },
];

export const ukazky = [
  { foto: "/foto/ukazka-1.webp", popis: "Traktorbáger s kanalizačnou rúrou" },
  { foto: "/foto/ukazka-2.webp", popis: "Minibáger pri výkope jamy" },
  { foto: "/foto/ukazka-3.webp", popis: "Výkop jamy pri novostavbe" },
  { foto: "/foto/ukazka-4.webp", popis: "Traktorbáger so štrkom" },
  { foto: "/foto/ukazka-5.webp", popis: "Výkop ryhy pri rodinnom dome" },
  { foto: "/foto/ukazka-6.webp", popis: "Hlboká ryha s rovnými stenami" },
  { foto: "/foto/ukazka-7.webp", popis: "Báger na stavbe v zime" },
  { foto: "/foto/ukazka-8.webp", popis: "Pásový báger pri východe slnka" },
];
