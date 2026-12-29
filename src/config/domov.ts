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

// Krátky text „o nás“ cez video na hlavnej stránke.
export const oNas = {
  nadpis: "Od prvého výkopu po hotový múr.",
  text: "Sme Voščinár Group. Staviame oporné múry, kopeme základy, upravujeme terén a staráme sa o jarky, nádrže a brehy. Materiál dovezieme a zeminu odvezieme, takže všetko vybavíš na jednom mieste.",
};
